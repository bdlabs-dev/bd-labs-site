import { handleContact } from './handler';

export async function POST(request: Request) {
  // Only trust the platform header when running on Vercel.
  const client =
    process.env.VERCEL === '1'
      ? request.headers.get('x-vercel-forwarded-for')?.trim() || ''
      : 'local';

  return handleContact(
    request,
    {
      client,
      redisUrl: process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, '') || '',
      redisToken: process.env.UPSTASH_REDIS_REST_TOKEN || '',
      resendKey: process.env.RESEND_API_KEY || '',
    },
    fetch,
  );
}
