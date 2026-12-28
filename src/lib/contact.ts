export const limits = { name: 80, email: 254, message: 2000 };

export type Contact = { name: string; email: string; message: string };
export type FieldErrors = Partial<Record<keyof Contact, string>>;

type Result = { ok: true; data: Contact } | { ok: false; errors: FieldErrors };

// Accept common public addresses, including plus tags. Never accept a list.
function validEmail(email: string) {
  const [local, domain, extra] = email.split('@');
  if (!local || !domain || extra !== undefined || local.length > 64) return false;
  if (!/^[A-Za-z0-9_+%'-]+(?:\.[A-Za-z0-9_+%'-]+)*$/.test(local)) return false;
  const labels = domain.split('.');
  return (
    labels.length >= 2 &&
    labels.every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))
  );
}

export function validateContact(raw: Record<string, unknown>): Result {
  const errors: FieldErrors = {};
  const { name = '', email, message } = raw;

  if (typeof name !== 'string' || name.length > limits.name || /[\r\n]/.test(name)) {
    errors.name = 'Use one line of up to 80 characters.';
  }
  if (
    typeof email !== 'string' ||
    email.length > limits.email ||
    /[\r\n]/.test(email) ||
    !validEmail(email.trim())
  ) {
    errors.email = 'Enter an email like alex@example.com.';
  }
  if (typeof message !== 'string' || !message.trim() || message.length > limits.message) {
    errors.message = 'Write a message of up to 2,000 characters.';
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    data: {
      name: String(name).trim(),
      email: String(email).trim(),
      message: String(message).trim(),
    },
  };
}
