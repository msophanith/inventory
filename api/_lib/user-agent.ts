import { UAParser } from 'ua-parser-js';

export type DeviceCategory = 'Desktop' | 'Mobile' | 'Tablet' | 'Unknown';

export interface ParsedDeviceInfo {
  deviceType: DeviceCategory;
  os: string;
  browser: string;
  userAgent: string;
}

const MAX_UA_DISPLAY_LENGTH = 240;
const DESKTOP_OS_NAMES = new Set([
  'windows',
  'mac os',
  'macos',
  'linux',
  'ubuntu',
  'debian',
  'fedora',
  'arch',
  'centos',
  'redhat',
  'chrome os',
  'chromium os',
  'freebsd',
  'openbsd',
  'netbsd',
]);

function sanitizeRawUserAgent(raw: string): string {
  const singleLine = raw.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!singleLine) return 'Unavailable';
  if (singleLine.length <= MAX_UA_DISPLAY_LENGTH) return singleLine;
  return `${singleLine.slice(0, MAX_UA_DISPLAY_LENGTH - 3)}...`;
}

function normalizeOsName(name?: string): string | null {
  if (!name) return null;
  const cleaned = name.trim();
  if (!cleaned) return null;
  if (cleaned.toLowerCase() === 'mac os') return 'macOS';
  return cleaned;
}

function normalizeBrowserName(name?: string): string | null {
  if (!name) return null;
  const cleaned = name.trim();
  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();
  if (lower === 'mobile safari') return 'Safari';
  if (lower === 'mobile chrome' || lower === 'chrome webview') return 'Chrome';
  if (lower === 'mobile firefox') return 'Firefox';
  if (lower === 'edge' || lower === 'microsoft edge') return 'Edge';
  return cleaned;
}

function resolveDeviceType(
  rawType: string | undefined,
  osName: string | null,
  browserName: string | null,
): DeviceCategory {
  const lower = rawType?.toLowerCase();
  if (lower === 'mobile') return 'Mobile';
  if (lower === 'tablet') return 'Tablet';
  if (lower === 'desktop') return 'Desktop';

  const normalizedOs = osName?.toLowerCase() ?? '';
  if (normalizedOs === 'ios' || normalizedOs === 'android') {
    return 'Mobile';
  }
  if (DESKTOP_OS_NAMES.has(normalizedOs)) {
    return 'Desktop';
  }
  if (browserName && !lower) {
    return 'Desktop';
  }
  return 'Unknown';
}

export function parseUserAgentHeader(rawHeader: string | null | undefined): ParsedDeviceInfo {
  const sanitized = sanitizeRawUserAgent(rawHeader ?? '');
  if (sanitized === 'Unavailable') {
    return {
      deviceType: 'Unknown',
      os: 'Unknown',
      browser: 'Unknown',
      userAgent: 'Unavailable',
    };
  }

  try {
    const parsed = new UAParser(sanitized).getResult();
    const osName = normalizeOsName(parsed.os.name);
    const osVersion = parsed.os.version?.trim() || '';
    const browserName = normalizeBrowserName(parsed.browser.name);
    const browserVersion = parsed.browser.version?.trim() || '';

    const os = osName ? `${osName}${osVersion ? ` ${osVersion}` : ''}` : 'Unknown';
    const browser = browserName
      ? `${browserName}${browserVersion ? ` ${browserVersion}` : ''}`
      : 'Unknown';

    const deviceType = resolveDeviceType(parsed.device.type, osName, browserName);

    return {
      deviceType,
      os,
      browser,
      userAgent: sanitized,
    };
  } catch {
    return {
      deviceType: 'Unknown',
      os: 'Unknown',
      browser: 'Unknown',
      userAgent: sanitized,
    };
  }
}
