import assert from 'node:assert/strict';
import test from 'node:test';
import { handleContact } from '../src/app/api/contact/handler';

const config = {
  redisUrl: 'https://redis.invalid',
  redisToken: 'test-token',
  resendKey: 'test-key',
  client: '192.0.2.1',
};
const valid = { email: 'reader@example.org', message: 'A private question' };
const key = '450b8721-2176-4d01-a1c2-b07e31c2fb84';
type Scenario = 'accepted' | 'limited' | 'redis-down' | 'rejected' | 'timeout' | 'missing-id';

async function submit(body: unknown, scenario: Scenario = 'accepted') {
  const calls: Request[] = [];
  const http: typeof fetch = async (url, init) => {
    const call = new Request(String(url), init);
    calls.push(call);
    if (call.url === config.redisUrl + '/multi-exec') {
      if (scenario === 'redis-down') throw new Error('private Redis details');
      return Response.json([{ result: scenario === 'limited' ? 4 : 1 }, { result: 1 }]);
    }
    if (scenario === 'timeout') throw new Error('private network details');
    if (scenario === 'rejected')
      return Response.json({ error: 'private rejection' }, { status: 403 });
    return Response.json(scenario === 'missing-id' ? {} : { id: 'fake-email-id' });
  };
  const request = new Request('https://site.invalid/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  const response = await handleContact(request, config, http);
  return { response, calls };
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

test('a visitor can omit their name and cannot change the recipient', async () => {
  const { response, calls } = await submit({ ...valid, to: 'other@example.org' });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.deepEqual(
    calls.map((c) => c.url),
    [config.redisUrl + '/multi-exec', 'https://api.resend.com/emails'],
  );
  const commands = await calls[0].json();
  assert.equal(commands[0][0], 'INCR');
  assert.equal(commands[1][0], 'EXPIRE');
  assert.equal(commands[0][1], commands[1][1]);
  assert.equal(commands[1][2], 600);
  const mail = calls[1];
  assert.equal(mail.method, 'POST');
  assert.ok(mail.headers.get('Idempotency-Key')?.includes(key));
  const payload: unknown = await mail.json();
  assert.ok(record(payload));
  assert.deepEqual(payload.to, ['labs@bendonaldson.dev']);
  assert.equal(payload.from, 'BD Labs <contact@notify.bendonaldson.dev>');
  assert.equal(payload.reply_to, valid.email);
  assert.ok(typeof payload.text === 'string' && payload.text.includes(valid.message));
  assert.equal(payload.html, undefined);
});

test('field errors are linked to the invalid fields before any external calls', async () => {
  for (const [field, value] of [
    ['name', 'n'.repeat(81)],
    ['email', 'missing-domain'],
    ['email', 'one@test.dev,other@test.dev'],
    ['email', 'a@test.dev\r\nBcc: b@test.dev'],
    ['email', 'x'.repeat(250) + '@test.dev'],
    ['message', '   '],
  ] as const) {
    const { response, calls } = await submit({ ...valid, [field]: value });
    assert.equal(response.status, 422);
    const data: unknown = await response.json();
    assert.ok(record(data) && record(data.errors) && data.errors[field]);
    assert.equal(calls.length, 0);
  }
});

test('malformed JSON, spam and oversized requests stop before delivery', async () => {
  for (const [body, code] of [
    ['{', 400],
    [{ ...valid, website: 'spam' }, 400],
    [{ ...valid, message: 'x'.repeat(2001) }, 422],
    [{ ...valid, message: 'x'.repeat(17000) }, 413],
  ] as const) {
    const { response, calls } = await submit(body);
    assert.equal(response.status, code);
    assert.equal(calls.length, 0);
  }
});

test('the fourth request in the window stops at the limiter', async () => {
  const { response, calls } = await submit(valid, 'limited');
  assert.equal(response.status, 429);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, config.redisUrl + '/multi-exec');
});

for (const scenario of ['redis-down', 'rejected', 'timeout', 'missing-id'] as const) {
  test(scenario + ' returns a safe error without retrying automatically', async () => {
    const { response, calls } = await submit(valid, scenario);
    assert.equal(response.status, 503);
    assert.equal(calls.length, scenario === 'redis-down' ? 1 : 2);
    assert.doesNotMatch(await response.text(), /private|test-token|test-key|reader@example/i);
  });
}

test('missing secrets and non-JSON requests make no provider calls', async () => {
  const requests: string[] = [];
  const offline: typeof fetch = async (url) => {
    requests.push(String(url));
    throw new Error('Unexpected call');
  };
  for (const [type, status] of [
    ['text/plain', 415],
    ['application/json', 503],
  ] as const) {
    const request = new Request('https://site.invalid/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': type },
      body: JSON.stringify(valid),
    });
    const response = await handleContact(request, { ...config, resendKey: '' }, offline);
    assert.equal(response.status, status);
  }
  assert.deepEqual(requests, []);
});
