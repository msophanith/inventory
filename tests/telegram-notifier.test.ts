import assert from 'node:assert/strict';
import test from 'node:test';
import { handleLoginEventRequest } from '../api/_lib/login-event-handler.js';
import { sendServerTelegramHtmlMessage } from '../api/_lib/telegram-notifier.js';
import { notifyServerLoginEvent } from '../src/features/auth/utils/login-event-client.js';

test('sendServerTelegramHtmlMessage ignores VITE_ secrets and never logs tokens on failure', async () => {
  const logged: string[] = [];
  const logger = {
    warn: (msg: string) => logged.push(String(msg)),
    error: (msg: string) => logged.push(String(msg)),
  };

  const viteOnlyResult = await sendServerTelegramHtmlMessage('<b>Hello</b>', {
    env: { VITE_TELEGRAM_BOT_TOKEN: 'leaked', VITE_TELEGRAM_CHAT_ID: '123' },
    logger,
  });
  assert.equal(viteOnlyResult.sent, false);
  assert.equal(viteOnlyResult.skipped, true);

  const failed = await sendServerTelegramHtmlMessage('<b>Hello</b>', {
    env: { TELEGRAM_BOT_TOKEN: 'super-secret-bot-token', TELEGRAM_CHAT_ID: '-100777888' },
    fetchImpl: async () => {
      throw new Error('Telegram unreachable');
    },
    logger,
  });
  assert.equal(failed.sent, false);
  assert.equal(logged.some((line) => line.includes('super-secret-bot-token')), false);
  assert.equal(logged.some((line) => line.includes('-100777888')), false);
});

test('Telegram API failure still returns 200 without interrupting login flow', async () => {
  const res = await handleLoginEventRequest(
    new Request('https://pos.example.com/api/auth/login-event', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer valid-jwt-token',
        'x-vercel-forwarded-for': '203.189.130.88',
      },
    }),
    {
      memoryStore: new Map(),
      dedupeStore: new Map(),
      verifyUser: async () => ({
        ok: true,
        user: {
          id: 'u-1',
          email: 'user@example.com',
          fullName: 'Demo User',
          role: 'admin',
          authMethod: 'Email / Password',
        },
      }),
      lookupGeo: async () => ({ country: null, region: null, city: null, isp: null }),
      sendTelegram: async () => ({ sent: false, reason: 'network_error' }),
    },
  );

  assert.equal(res.status, 200);
  const body = (await res.json()) as { ok: boolean; delivered: boolean };
  assert.equal(body.ok, true);
  assert.equal(body.delivered, false);
});

test('notifyServerLoginEvent sends Bearer token and fails safely when offline', async () => {
  let capturedAuth = '';
  const ok = await notifyServerLoginEvent('jwt-abc-123', async (_url, init) => {
    const headers = init?.headers as Record<string, string>;
    capturedAuth = headers.Authorization;
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  });
  assert.equal(ok, true);
  assert.equal(capturedAuth, 'Bearer jwt-abc-123');

  const offline = await notifyServerLoginEvent('jwt-abc-123', async () => {
    throw new Error('Offline');
  });
  assert.equal(offline, false);
});
