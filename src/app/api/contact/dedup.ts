import { createHash, randomUUID } from 'node:crypto';
import type { Contact } from '../../../lib/contact';

type RedisConfig = { redisUrl: string; redisToken: string };
type Command = (string | number)[];

function digest(parts: string[]) {
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex');
}

export async function reserveMessage(
  data: Contact,
  requestId: string,
  config: RedisConfig,
  http: typeof fetch,
) {
  const fingerprint = digest([
    data.email.trim().toLowerCase(),
    data.message.trim().replace(/\r\n?/g, '\n'),
  ]);
  const key = 'bd:contact:dedup:v1:' + fingerprint;
  const pending = 'pending:' + randomUUID();
  const payload = digest([data.name, data.email, data.message]);

  async function exec(...commands: Command[]): Promise<unknown[]> {
    const response = await http(config.redisUrl + '/multi-exec', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + config.redisToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(2000),
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('Redis unavailable');
    const rows: unknown = await response.json();
    if (!Array.isArray(rows) || rows.length !== commands.length) {
      throw new Error('Invalid Redis response');
    }
    return rows.map((row) => {
      if (!row || typeof row !== 'object' || 'error' in row || !('result' in row)) {
        throw new Error('Redis command failed');
      }
      return row.result;
    });
  }

  // Read the result of our claim in the same atomic transaction.
  const [created, current] = await exec(['SET', key, pending, 'NX', 'EX', 75], ['GET', key]);

  let providerKey = requestId;
  if (created === null) {
    if (typeof current !== 'string') throw new Error('Missing reservation');
    if (current === 'sent:' + requestId) return { status: 'replay' } as const;
    if (current.startsWith('sent:')) return { status: 'duplicate' } as const;

    // A timeout may have hidden a successful send. Retry only the same payload.
    const [state, originalId, originalPayload] = current.split(':');
    if (state !== 'retry' || !originalId || originalPayload !== payload) {
      return { status: 'busy' } as const;
    }

    const [claimed] = await exec(['SET', key, pending, 'IFEQ', current, 'EX', 75]);
    if (claimed !== 'OK') return { status: 'busy' } as const;
    providerKey = originalId;
  } else if (created !== 'OK' || current !== pending) {
    throw new Error('Reservation not confirmed');
  }

  async function finish(outcome: 'accepted' | 'rejected' | 'uncertain') {
    if (outcome === 'rejected') {
      const [deleted] = await exec(['DELEX', key, 'IFEQ', pending]);
      if (deleted !== 1) throw new Error('Reservation lost');
      return;
    }
    const value =
      outcome === 'accepted' ? 'sent:' + requestId : 'retry:' + providerKey + ':' + payload;
    const [saved] = await exec(['SET', key, value, 'IFEQ', pending, 'EX', 60]);
    if (saved !== 'OK') throw new Error('Reservation lost');
  }

  return { status: 'reserved', providerKey, finish } as const;
}
