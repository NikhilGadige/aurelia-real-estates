import { Elysia, t } from 'elysia';
import { cors } from '@elysiajs/cors';
import nodemailer from 'nodemailer';

const env = process.env;
const port = Number(env.SMTP_PORT || 465);
const transport = nodemailer.createTransport({
  host: env.SMTP_HOST || 'smtp.gmail.com',
  port,
  secure: port === 465,
  auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  connectionTimeout: 10_000,
  socketTimeout: 15_000,
});
/** @type {Map<string, { count: number, until: number }>} */
const attempts = new Map();
const origins = (env.FRONTEND_ORIGIN || 'http://localhost:3000').split(',').map((origin) => origin.trim());

const app = new Elysia()
  .use(cors({ origin: origins, methods: ['GET', 'POST', 'OPTIONS'] }))
  .get('/health', () => ({ ok: true }))
  .post('/booking', async ({ body, set, server, request }) => {
    const ip = (env.VERCEL === '1' ? request.headers.get('x-forwarded-for') : server?.requestIP(request)?.address) || 'unknown';
    const now = Date.now();
    for (const [key, entry] of attempts) {
      if (entry.until < now) attempts.delete(key);
    }
    const entry = attempts.get(ip) || { count: 0, until: now + 600_000 };
    if (entry.count >= 5) {
      set.status = 429;
      return { message: 'Too many requests. Try again later.' };
    }
    entry.count++;
    attempts.set(ip, entry);

    if (!env.SMTP_USER || !env.SMTP_PASS || !env.BOOKING_TO) {
      set.status = 503;
      return { message: 'Booking service is not configured.' };
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.date) || Number.isNaN(Date.parse(body.date)) || body.date < new Date().toISOString().slice(0, 10)) {
      set.status = 400;
      return { message: 'Choose a valid future date.' };
    }

    try {
      await transport.sendMail({
        from: env.SMTP_USER,
        to: env.BOOKING_TO,
        replyTo: body.email,
        subject: 'Aurelia — New viewing request',
        text: Object.entries(body).map(([key, value]) => `${key}: ${value}`).join('\n'),
      });
    } catch (error) {
      const code = error?.code;
      console.error('Booking SMTP delivery failed', typeof code === 'string' && /^[A-Z0-9]+$/.test(code) ? code : 'UNKNOWN');
      set.status = 502;
      return { message: 'Unable to send email. Please try again later.' };
    }

    if (env.SEND_CONFIRMATION === 'true') {
      try {
        await transport.sendMail({
          from: env.SMTP_USER,
          to: body.email,
          subject: 'Aurelia — Viewing request received',
          text: 'Thank you for your interest in Aurelia. Our team will contact you to confirm your appointment.',
        });
      } catch {
        console.error('Confirmation SMTP delivery failed');
      }
    }
    return { ok: true };
  }, {
    body: t.Object({
      name: t.String({ minLength: 1, maxLength: 100 }),
      email: t.String({ format: 'email', maxLength: 254 }),
      phone: t.String({ minLength: 5, maxLength: 30 }),
      date: t.String({ maxLength: 10 }),
      message: t.String({ maxLength: 2000 }),
      residence: t.String({ maxLength: 100 }),
    }),
  });

export default app;
