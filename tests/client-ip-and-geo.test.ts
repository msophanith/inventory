import assert from 'node:assert/strict';
import test from 'node:test';
import { extractClientIp, isPublicIp } from '../api/_lib/client-ip.js';
import { resolveIpGeolocation } from '../api/_lib/ip-geolocation.js';

function makeRequest(headers: Record<string, string>): Request {
  return new Request('https://pos.example.com/api/auth/login-event', {
    method: 'POST',
    headers,
  });
}

test('extractClientIp prefers x-vercel-forwarded-for over spoofed x-forwarded-for', () => {
  const req = makeRequest({
    'x-vercel-forwarded-for': '203.189.130.42',
    'x-forwarded-for': '1.2.3.4, 5.6.7.8',
  });
  const result = extractClientIp(req);
  assert.equal(result.ip, '203.189.130.42');
  assert.equal(result.isPublic, true);
});

test('extractClientIp picks rightmost public IP from x-forwarded-for to resist leftmost spoofing', () => {
  const spoofedReq = makeRequest({
    'x-forwarded-for': '198.51.100.9, 1.1.1.1, 203.189.130.55',
  });
  assert.equal(extractClientIp(spoofedReq).ip, '203.189.130.55');

  const behindInternalProxy = makeRequest({
    'x-forwarded-for': '203.189.130.55, 10.0.0.12',
  });
  assert.equal(extractClientIp(behindInternalProxy).ip, '203.189.130.55');
});

test('extractClientIp hides private, loopback, and unavailable IP addresses', () => {
  for (const ip of ['127.0.0.1', '10.0.0.8', '172.16.0.4', '192.168.1.50', '::1']) {
    assert.equal(isPublicIp(ip), false);
    const req = makeRequest({ 'x-forwarded-for': ip });
    const info = extractClientIp(req);
    assert.equal(info.ip, null);
    assert.equal(info.isPublic, false);
  }

  const missingReq = makeRequest({});
  assert.deepEqual(extractClientIp(missingReq), {
    ip: null,
    rateLimitIp: 'unknown',
    isPublic: false,
  });
});

test('resolveIpGeolocation skips external requests for private or unavailable IPs', async () => {
  let called = false;
  const mockFetch: typeof fetch = async () => {
    called = true;
    return new Response('{}', { status: 200 });
  };

  const privateResult = await resolveIpGeolocation(makeRequest({}), '127.0.0.1', {
    fetchImpl: mockFetch,
  });
  assert.equal(called, false);
  assert.deepEqual(privateResult, { country: null, region: null, city: null, isp: null });

  const nullResult = await resolveIpGeolocation(makeRequest({}), null, {
    fetchImpl: mockFetch,
  });
  assert.equal(called, false);
  assert.deepEqual(nullResult, { country: null, region: null, city: null, isp: null });
});

test('resolveIpGeolocation merges Vercel geo headers with ISP enrichment and handles failures gracefully', async () => {
  const vercelReq = makeRequest({
    'x-vercel-ip-country': 'KH',
    'x-vercel-ip-country-region': '12',
    'x-vercel-ip-city': 'Phnom%20Penh',
  });

  const enriched = await resolveIpGeolocation(vercelReq, '203.189.130.42', {
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          success: true,
          country: 'Cambodia',
          region: 'Phnom Penh',
          city: 'Phnom Penh',
          connection: { isp: 'Smart Axiata', asn: 132770 },
        }),
        { status: 200 },
      ),
  });

  assert.equal(enriched.country, 'Cambodia');
  assert.equal(enriched.region, 'Phnom Penh');
  assert.equal(enriched.city, 'Phnom Penh');
  assert.equal(enriched.isp, 'Smart Axiata (AS132770)');

  const fallback = await resolveIpGeolocation(vercelReq, '203.189.130.42', {
    fetchImpl: async () => {
      throw new Error('Geo provider timeout');
    },
  });
  assert.equal(fallback.country, 'Cambodia');
  assert.equal(fallback.city, 'Phnom Penh');
  assert.equal(fallback.isp, null);
});
