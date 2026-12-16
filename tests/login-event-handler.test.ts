import assert from 'node:assert/strict';
import test from 'node:test';
import { handleLoginEventRequest, type LoginEventHandlerDeps } from '../api/_lib/login-event-handler.js';

function createDeps(overrides: Partial<LoginEventHandlerDeps> = {}): LoginEventHandlerDeps {
  return {
    env: { TELEGRAM_BOT_TOKEN: 'server-bot-secret', TELEGRAM_CHAT_ID: '-100999' },
    memoryStore: new Map(),
    dedupeStore: new Map(),
    now: () => Date.parse('2026-12-16T15:30:00.000Z'),
    verifyUser: async (token) =>
      token === 'valid-jwt-token'
        ? {
            ok: true,
            user: {
              id: 'trusted-user-id',
              email: 'trusted@example.com',
              fullName: 'Trusted Cashier',
              role: 'cashier',
              authMethod: 'Email / Password',
            },
          }
        : { ok: false, code: 'UNAUTHORIZED', error: 'Invalid or expired authentication token.', status: 401 },
    lookupGeo: async () => ({
      country: 'Cambodia',
      region: 'Phnom Penh',
      city: 'Phnom Penh',
      isp: 'Mock ISP',
    }),
    sendTelegram: async () => ({ sent: true }),
    ...overrides,
  };
}

test('rejects non-POST, missing Authorization header, and invalid token without sending Telegram', async () => {
  let sentCount = 0;
  const deps = createDeps({
    sendTelegram: async () => {
      sentCount += 1;
      return { sent: true };
    },
  });

  const getRes = await handleLoginEventRequest(
    new Request('https://pos.example.com/api/auth/login-event', { method: 'GET' }),
    deps,
  );
  assert.equal(getRes.status, 405);

  const missingAuthRes = await handleLoginEventRequest(
    new Request('https://pos.example.com/api/auth/login-event', { method: 'POST' }),
    deps,
  );
  assert.equal(missingAuthRes.status, 401);

  const badTokenRes = await handleLoginEventRequest(
    new Request('https://pos.example.com/api/auth/login-event', {
      method: 'POST',
      headers: { Authorization: 'Bearer fake-token' },
    }),
    deps,
  );
  assert.equal(badTokenRes.status, 401);
  assert.equal(sentCount, 0);
});

test('ignores frontend-spoofed userId, role, email, and IP in request body', async () => {
  let capturedMessage = '';
  const deps = createDeps({
    sendTelegram: async (msg) => {
      capturedMessage = msg;
      return { sent: true };
    },
  });

  const req = new Request('https://pos.example.com/api/auth/login-event', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer valid-jwt-token',
      'Content-Type': 'application/json',
      'x-vercel-forwarded-for': '203.189.130.88',
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Firefox/133.0',
    },
    body: JSON.stringify({
      userId: 'spoofed-admin-id',
      role: 'admin',
      email: 'spoofed@evil.com',
      ip: '1.1.1.1',
    }),
  });

  const res = await handleLoginEventRequest(req, deps);
  assert.equal(res.status, 200);
  assert.match(capturedMessage, /trusted-user-id/);
  assert.match(capturedMessage, /trusted@example\.com/);
  assert.match(capturedMessage, /Role: Cashier/);
  assert.match(capturedMessage, /203\.189\.130\.88/);
  assert.doesNotMatch(capturedMessage, /spoofed/);
});

test('suppresses duplicate login events and enforces rate limits', async () => {
  let sentCount = 0;
  const deps = createDeps({
    ipLimit: { maxRequests: 3, windowMs: 60_000 },
    sendTelegram: async () => {
      sentCount += 1;
      return { sent: true };
    },
  });

  const makeValidReq = () =>
    new Request('https://pos.example.com/api/auth/login-event', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer valid-jwt-token',
        'x-vercel-forwarded-for': '203.189.130.88',
        'user-agent': 'Mozilla/5.0 Chrome/131.0',
      },
    });

  const first = await handleLoginEventRequest(makeValidReq(), deps);
  const second = await handleLoginEventRequest(makeValidReq(), deps);
  const secondBody = (await second.json()) as { deduplicated?: boolean; delivered?: boolean };

  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.equal(secondBody.deduplicated, true);
  assert.equal(secondBody.delivered, false);
  assert.equal(sentCount, 1);

  await handleLoginEventRequest(makeValidReq(), deps);
  const rateLimited = await handleLoginEventRequest(makeValidReq(), deps);
  assert.equal(rateLimited.status, 429);
  assert.ok(rateLimited.headers.get('Retry-After'));
});
