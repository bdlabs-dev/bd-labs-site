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
type Scenario =
  'accepted' | 'limited' | 'redis-down' | 'rejected' | 'timeout' | 'missing-id' | 'claim-down';

// Simulate the Redis responses, while the real handler builds each request.
function fixture() {
  let now = 0;
  const records = new Map<string, { value: string; until: number }>();
  const attempts: Request[] = [];

  let notify!: () => void;
  const started = new Promise<void>((resolve) => {
    notify = resolve;
  });

  type Command = [string, string, ...Array<string | number>];

  function execute([op, id, ...args]: Command) {
    const record = records.get(id);
    const value = record && record.until > now ? record.value : null;
    if (op === 'GET') return value;
    if (op === 'DELEX') {
      assert.equal(args[0], 'IFEQ');
      if (value !== args[1]) return 0;
      records.delete(id);
      return 1;
    }
    assert.equal(op, 'SET');
    const [next, condition] = args;
    assert.ok(condition === 'NX' || condition === 'IFEQ');
    if (condition === 'NX' ? value !== null : value !== args[2]) return null;
    assert.equal(args.at(-2), 'EX');
    const ttl = Number(args.at(-1));
    assert.equal(ttl, String(next).startsWith('pending:') ? 75 : 60);
    records.set(id, { value: String(next), until: now + ttl });
    return 'OK';
  }

  async function submit(
    body: unknown,
    scenario: Scenario = 'accepted',
    requestId: string = crypto.randomUUID(),
    pause?: Promise<void>,
  ) {
    const calls: Request[] = [];
    const http: typeof fetch = async (url, init) => {
      const call = new Request(String(url), init);
      calls.push(call);
      if (call.url === config.redisUrl + '/multi-exec') {
        const commands: Command[] = await call.clone().json();
        if (commands[0][0] === 'INCR') {
          if (scenario === 'redis-down') throw new Error('private Redis details');
          return Response.json([{ result: scenario === 'limited' ? 4 : 1 }, { result: 1 }]);
        }
        if (scenario === 'claim-down') {
          return Response.json([{ error: 'private Redis error' }, { result: null }]);
        }
        return Response.json(commands.map((command) => ({ result: execute(command) })));
      }
      assert.equal(call.url, 'https://api.resend.com/emails');
      attempts.push(call);
      notify();
      if (pause) await pause;
      if (scenario === 'timeout') throw new Error('private network details');
      if (scenario === 'rejected')
        return Response.json({ error: 'private rejection' }, { status: 403 });
      return Response.json(scenario === 'missing-id' ? {} : { id: 'fake-email-id' });
    };

    const request = new Request('https://site.invalid/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': requestId },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    });
    return { response: await handleContact(request, config, http), calls };
  }

  return {
    submit,
    attempts,
    started,
    advance(seconds: number) {
      now += seconds;
    },
  };
}

// Original BD-8 tests get a fresh fixture per call.
const submit = (body: unknown, scenario: Scenario = 'accepted') =>
  fixture().submit(body, scenario, key);

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

test('a visitor can omit their name and cannot change the recipient', async () => {
  const { response, calls } = await submit({ ...valid, to: 'other@example.org' });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.deepEqual(
    calls.map((c) => c.url),
    [
      config.redisUrl + '/multi-exec',
      config.redisUrl + '/multi-exec',
      'https://api.resend.com/emails',
      config.redisUrl + '/multi-exec',
    ],
  );
  const commands = await calls[0].json();
  assert.equal(commands[0][0], 'INCR');
  assert.equal(commands[1][0], 'EXPIRE');
  assert.equal(commands[0][1], commands[1][1]);
  assert.equal(commands[1][2], 600);
  const mail = calls[2];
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
    assert.equal(calls.length, scenario === 'redis-down' ? 1 : 4);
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

test('matching input after refresh is blocked for 60 seconds without extending expiry', async () => {
  const lab = fixture();
  const first = await lab.submit(valid);
  assert.equal(first.response.status, 200);
  lab.advance(59);
  const repeat = await lab.submit({
    name: 'New display name',
    email: ' READER@example.org ',
    message: '  A private question  ',
  });
  assert.equal(repeat.response.status, 409);
  assert.equal((await repeat.response.json()).code, 'duplicate');
  assert.equal(lab.attempts.length, 1);
  lab.advance(1);
  assert.equal((await lab.submit(valid)).response.status, 200);
  assert.equal(lab.attempts.length, 2);
});

test('another sender or different message is independent', async () => {
  const lab = fixture();
  await lab.submit(valid);
  await lab.submit({ ...valid, email: 'another@example.org' });
  await lab.submit({ ...valid, message: 'Something else' });
  assert.equal(lab.attempts.length, 3);
});

test('a replay of the same request succeeds without another provider call', async () => {
  const lab = fixture();
  await lab.submit(valid, 'accepted', key);
  const result = await lab.submit(valid, 'accepted', key);
  assert.equal(result.response.status, 200);
  assert.equal(lab.attempts.length, 1);
});

test('two simultaneous requests make one provider call', async () => {
  const lab = fixture();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const first = lab.submit(valid, 'accepted', key, gate);
  const second = lab.submit(valid, 'accepted', crypto.randomUUID(), gate);
  const blocked = await Promise.race([first, second]);
  release();
  const both = await Promise.all([first, second]);
  assert.equal(blocked.response.status, 409);
  assert.equal((await blocked.response.json()).code, 'busy');
  assert.deepEqual(both.map((item) => item.response.status).sort(), [200, 409]);
  assert.equal(lab.attempts.length, 1);
});

test('a definite rejection permits an immediate retry', async () => {
  const lab = fixture();
  assert.equal((await lab.submit(valid, 'rejected')).response.status, 503);
  assert.equal((await lab.submit(valid)).response.status, 200);
  assert.equal(lab.attempts.length, 2);
});

test('a timeout keeps the provider key for an unchanged retry after refresh', async () => {
  const lab = fixture();
  assert.equal((await lab.submit(valid, 'timeout', key)).response.status, 503);
  assert.equal((await lab.submit(valid)).response.status, 200);
  assert.equal(lab.attempts.length, 2);
  for (const mail of lab.attempts) {
    assert.equal(mail.headers.get('Idempotency-Key'), 'contact/' + key);
  }
});

test('the Redis requests contain no readable contact fields', async () => {
  const lab = fixture();
  const { calls } = await lab.submit({ ...valid, name: 'Example Visitor' });
  const commands = calls.filter((call) => call.url === config.redisUrl + '/multi-exec');
  assert.equal(commands.length, 3);
  for (const command of commands) {
    const body = await command.text();
    if (command !== commands[0]) assert.match(body, /bd:contact:dedup:v1:[a-f0-9]{64}/);
    assert.doesNotMatch(body, /Example Visitor|reader@example|A private question/);
  }
});

test('a failed reservation stops delivery', async () => {
  const lab = fixture();
  assert.equal((await lab.submit(valid, 'claim-down')).response.status, 503);
  assert.equal(lab.attempts.length, 0);
});

test('an altered payload cannot reuse the key of an uncertain send', async () => {
  const lab = fixture();
  await lab.submit(valid, 'timeout');
  const changed = await lab.submit({ ...valid, name: 'Different name' });
  assert.equal(changed.response.status, 409);
  assert.equal(lab.attempts.length, 1);
});

test('only one concurrent retry resumes an uncertain send', async () => {
  const lab = fixture();
  await lab.submit(valid, 'timeout', key);
  const replies = await Promise.all([lab.submit(valid), lab.submit(valid)]);
  assert.deepEqual(replies.map((item) => item.response.status).sort(), [200, 409]);
  assert.equal(lab.attempts.length, 2);
  assert.equal(lab.attempts[1].headers.get('Idempotency-Key'), 'contact/' + key);
});

test('a late rejection cannot delete a newer successful reservation', async (t) => {
  const warning = t.mock.method(console, 'warn', () => {});
  const lab = fixture();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const first = lab.submit(valid, 'rejected', key, gate);
  await lab.started;
  lab.advance(76);
  assert.equal((await lab.submit(valid)).response.status, 200);
  release();
  assert.equal((await first).response.status, 503);
  assert.equal(warning.mock.callCount(), 1);
  assert.equal((await lab.submit(valid)).response.status, 409);
  assert.equal(lab.attempts.length, 2);
});
