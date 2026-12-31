'use client';

import { useRef, useState, type FormEvent } from 'react';
import { limits, validateContact, type FieldErrors } from '@/lib/contact';
import styles from './page.module.css';

export default function ContactForm() {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  const busy = useRef(false);
  const attempt = useRef<{ body: string; key: string } | null>(null);

  function showErrors(form: HTMLFormElement, issues: FieldErrors) {
    setErrors(issues);
    setStatus('Check the highlighted fields.');
    requestAnimationFrame(() => {
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    });
  }

  function edit(event: FormEvent<HTMLFormElement>) {
    const field = event.target;
    if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return;
    setErrors((current) => ({ ...current, [field.name]: undefined }));
    setStatus('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;

    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    const result = validateContact(fields);
    if (!result.ok) {
      showErrors(form, result.errors);
      return;
    }

    busy.current = true;
    setSending(true);
    setErrors({});
    setStatus('Sending your message…');

    try {
      const body = JSON.stringify({ ...result.data, website: fields.website });
      if (attempt.current?.body !== body) {
        attempt.current = { body, key: crypto.randomUUID() };
      }

      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': attempt.current.key,
        },
        body,
        signal: AbortSignal.timeout(15000),
      });

      if (response.status === 429) {
        setStatus('Too many attempts. Try again in 10 minutes or email me directly.');
        return;
      }

      const reply = await response.json();
      if (response.status === 409 && reply.code === 'duplicate') {
        setStatus('You sent this message in the last minute. No second email was sent.');
        return;
      }
      if (response.status === 409 && reply.code === 'busy') {
        setStatus('This message is still being processed. Please wait a moment.');
        return;
      }
      if (response.status === 422 && reply.errors) {
        showErrors(form, reply.errors);
        return;
      }
      if (!response.ok || reply.ok !== true) throw new Error('Unconfirmed submission');

      form.reset();
      attempt.current = null;
      setStatus('Thanks! Your message was accepted for delivery.');
    } catch {
      setStatus('I couldn’t confirm your message. Try again or email me directly.');
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  return (
    <form
      className={styles.form}
      method="post"
      action="/api/contact"
      noValidate
      onInput={edit}
      onSubmit={submit}
    >
      <div>
        <label htmlFor="contact-name">
          Name <span>(optional)</span>
        </label>
        <input
          id="contact-name"
          name="name"
          autoComplete="name"
          maxLength={limits.name}
          readOnly={sending}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? 'name-error' : undefined}
        />
        {errors.name && (
          <p className={styles.error} id="name-error">
            {errors.name}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="contact-email">Email</label>
        <input
          id="contact-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={limits.email}
          readOnly={sending}
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? 'email-error' : undefined}
        />
        {errors.email && (
          <p className={styles.error} id="email-error">
            {errors.email}
          </p>
        )}
      </div>

      <div className={styles.full}>
        <label htmlFor="contact-message">Message</label>
        <textarea
          id="contact-message"
          name="message"
          rows={4}
          required
          maxLength={limits.message}
          readOnly={sending}
          aria-invalid={!!errors.message}
          aria-describedby={errors.message ? 'message-error' : undefined}
        />
        {errors.message && (
          <p className={styles.error} id="message-error">
            {errors.message}
          </p>
        )}
      </div>

      <div hidden>
        <label htmlFor="contact-website">Leave this field empty</label>
        <input id="contact-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className={styles.actions}>
        <button type="submit" aria-disabled={sending}>
          {sending ? 'Sending…' : 'Send message'} <span aria-hidden="true">↗</span>
        </button>
        <p role="status" aria-atomic="true">
          {status}
        </p>
      </div>
      <p className={styles.privacyNote}>
        I use your information to reply to your inquiry.{' '}
        <a href="/privacy" target="_blank" rel="noopener">
          Privacy Policy (opens in a new tab)
        </a>
      </p>
    </form>
  );
}
