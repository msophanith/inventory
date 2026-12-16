import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DISPLAY_TIMEZONE,
  escapeTelegramHtml,
  formatLoginSecurityMessage,
} from '../api/_lib/telegram-login-formatter.js';
import { parseUserAgentHeader } from '../api/_lib/user-agent.js';

const USER_AGENTS = {
  desktopChromeMac:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  desktopFirefoxWin:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
  desktopSafariMac:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  androidChrome:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.135 Mobile Safari/537.36',
  iphoneSafari:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  ipadSafari:
    'Mozilla/5.0 (iPad; CPU OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Mobile/15E148 Safari/604.1',
};

test('parseUserAgentHeader detects desktop Chrome, Firefox, Safari, Android, iPhone, iPad, and missing UA', () => {
  const chrome = parseUserAgentHeader(USER_AGENTS.desktopChromeMac);
  assert.equal(chrome.deviceType, 'Desktop');
  assert.match(chrome.os, /^macOS/);
  assert.match(chrome.browser, /^Chrome/);

  const firefox = parseUserAgentHeader(USER_AGENTS.desktopFirefoxWin);
  assert.equal(firefox.deviceType, 'Desktop');
  assert.match(firefox.os, /^Windows/);
  assert.match(firefox.browser, /^Firefox/);

  const safari = parseUserAgentHeader(USER_AGENTS.desktopSafariMac);
  assert.equal(safari.deviceType, 'Desktop');
  assert.match(safari.os, /^macOS/);
  assert.match(safari.browser, /^Safari/);

  const android = parseUserAgentHeader(USER_AGENTS.androidChrome);
  assert.equal(android.deviceType, 'Mobile');
  assert.match(android.os, /^Android/);
  assert.match(android.browser, /^Chrome/);

  const iphone = parseUserAgentHeader(USER_AGENTS.iphoneSafari);
  assert.equal(iphone.deviceType, 'Mobile');
  assert.match(iphone.os, /^iOS/);
  assert.match(iphone.browser, /^Safari/);

  const ipad = parseUserAgentHeader(USER_AGENTS.ipadSafari);
  assert.equal(ipad.deviceType, 'Tablet');

  const missing = parseUserAgentHeader(null);
  assert.deepEqual(missing, {
    deviceType: 'Unknown',
    os: 'Unknown',
    browser: 'Unknown',
    userAgent: 'Unavailable',
  });
});

test('formatLoginSecurityMessage escapes HTML, formats Asia/Phnom_Penh time, and enforces length cap', () => {
  assert.equal(escapeTelegramHtml('<script>&"\'</script>'), '&lt;script&gt;&amp;&quot;&#39;&lt;/script&gt;');

  const message = formatLoginSecurityMessage({
    user: {
      id: 'user-1234-5678',
      email: 'admin+test@example.com',
      fullName: '<b>Injected & Admin</b>',
      role: 'admin',
      authMethod: 'Email / Password',
    },
    ip: '203.189.130.42',
    geo: {
      country: 'Cambodia',
      region: 'Phnom Penh',
      city: 'Phnom Penh',
      isp: 'Example <ISP> & Co',
    },
    device: parseUserAgentHeader(USER_AGENTS.desktopChromeMac),
    timestampUtc: new Date('2026-12-16T15:30:00.000Z'),
    correlationId: 'req-abc-123',
  });

  assert.match(message, /NEW LOGIN DETECTED/);
  assert.match(message, /Name: &lt;b&gt;Injected &amp; Admin&lt;\/b&gt;/);
  assert.match(message, /ISP: Example &lt;ISP&gt; &amp; Co/);
  assert.match(message, /Role: Admin/);
  assert.match(message, /Date: 16 December 2026/);
  assert.match(message, /Time: 10:30 PM/);
  assert.match(message, new RegExp(`Timezone: ${DISPLAY_TIMEZONE}`));
  assert.match(message, /LOGIN STATUS: SUCCESS/);
  assert.ok(message.length <= 4096);
});

test('formatLoginSecurityMessage displays Unavailable for missing optional metadata', () => {
  const message = formatLoginSecurityMessage({
    user: {
      id: 'uid-99',
      email: 'cashier@example.com',
      fullName: null,
      role: 'cashier',
      authMethod: 'Email / Password',
    },
    ip: null,
    geo: { country: null, region: null, city: null, isp: null },
    device: parseUserAgentHeader(''),
    timestampUtc: new Date('2026-12-16T15:30:00.000Z'),
    correlationId: 'req-empty',
  });

  assert.match(message, /Name: Unavailable/);
  assert.match(message, /IP Address: <code>Unavailable<\/code>/);
  assert.match(message, /Country: Unavailable/);
  assert.match(message, /Device: Unknown/);
  assert.match(message, /User-Agent: <code>Unavailable<\/code>/);
});
