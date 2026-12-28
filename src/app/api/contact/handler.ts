import { validateContact, type Contact } from '../../../lib/contact';
import { reserveMessage } from './dedup';

type Config = {
  redisUrl: string;
  redisToken: string;
  resendKey: string;
  client: string;
};

const maxBytes = 16 * 1024;
const windowSeconds = 600;

function fail(status: number) {
  return Response.json({ ok: false }, { status });
}

async function readBody(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return fail(400);

  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let text = '';
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        return fail(413);
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    const body: unknown = JSON.parse(text + decoder.decode());
    if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(400);
    return body as Record<string, unknown>;
  } catch {
    return fail(400);
  }
}

async function allowed(config: Config, http: typeof fetch) {
  const bucket = Math.floor(Date.now() / (1000 * windowSeconds));
  const key = 'bd:contact:' + config.client + ':' + bucket;
  const result = await http(config.redisUrl + '/multi-exec', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + config.redisToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([
      ['INCR', key],
      ['EXPIRE', key, windowSeconds],
    ]),
    signal: AbortSignal.timeout(3000),
    cache: 'no-store',
  });
  if (!result.ok) throw new Error('Limit unavailable');
  const rows = await result.json();
  const count = rows?.[0]?.result;
  if (!Number.isSafeInteger(count) || count < 1 || rows?.[1]?.result !== 1) {
    throw new Error('Invalid limit result');
  }
  return count <= 3;
}

async function send(data: Contact, key: string, config: Config, http: typeof fetch) {
  const response = await http('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + config.resendKey,
      'Content-Type': 'application/json',
      'Idempotency-Key': 'contact/' + key,
    },
    body: JSON.stringify({
      from: 'BD Labs <contact@notify.bendonaldson.dev>',
      to: ['labs@bendonaldson.dev'],
      reply_to: data.email,
      subject: 'New inquiry from the BD Labs website',
      text: [
        'Name: ' + (data.name || 'Not provided'),
        'Email: ' + data.email,
        '',
        data.message,
      ].join('\n'),
    }),
    signal: AbortSignal.timeout(8000),
    cache: 'no-store',
  });
  if (
    response.status >= 400 &&
    response.status < 500 &&
    response.status !== 408 &&
    response.status !== 409
  ) {
    return 'rejected' as const;
  }
  if (!response.ok) return 'uncertain' as const;
  const receipt = await response.json();
  if (typeof receipt?.id !== 'string' || !receipt.id.trim()) return 'uncertain' as const;
  return 'accepted' as const;
}

export async function handleContact(request: Request, config: Config, http: typeof fetch) {
  const type = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') return fail(415);
  if (Number(request.headers.get('content-length')) > maxBytes) return fail(413);

  const raw = await readBody(request);
  if (raw instanceof Response) return raw;
  if (raw.website !== undefined && raw.website !== '') return fail(400);

  const result = validateContact(raw);
  if (!result.ok) return Response.json(result, { status: 422 });

  const key = request.headers.get('Idempotency-Key') ?? crypto.randomUUID();
  if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(key)) return fail(400);

  if (!config.redisUrl || !config.redisToken || !config.resendKey || !config.client) {
    return fail(503);
  }

  try {
    if (!(await allowed(config, http))) {
      return Response.json(
        { ok: false },
        { status: 429, headers: { 'Retry-After': String(windowSeconds) } },
      );
    }
    const reservation = await reserveMessage(result.data, key, config, http);
    if (reservation.status === 'replay') return Response.json({ ok: true });
    if (reservation.status !== 'reserved') {
      return Response.json({ ok: false, code: reservation.status }, { status: 409 });
    }

    let outcome: 'accepted' | 'rejected' | 'uncertain' = 'uncertain';
    try {
      outcome = await send(result.data, reservation.providerKey, config, http);
    } catch {
      // A network timeout cannot tell us whether the provider accepted the email.
      outcome = 'uncertain';
    }
    try {
      await reservation.finish(outcome);
    } catch {
      // Leave the expiring reservation alone. Never repeat a send during cleanup.
      console.warn('Contact reservation could not be finalized');
    }
    return outcome === 'accepted' ? Response.json({ ok: true }) : fail(503);
  } catch {
    return fail(503);
  }
}
