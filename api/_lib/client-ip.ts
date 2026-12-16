import { isIP } from 'node:net';

export interface ClientIpInfo {
  /** Public client IP safe for display and geolocation; null when unavailable or private. */
  ip: string | null;
  /** Validated IP (including private/loopback in local dev) used only for hashed rate-limit keys. */
  rateLimitIp: string;
  isPublic: boolean;
}

function normalizeIpCandidate(raw: string): string | null {
  let value = raw.trim().replace(/^"|"$/g, '');
  if (!value) return null;

  if (value.startsWith('[')) {
    const closeIdx = value.indexOf(']');
    if (closeIdx !== -1) value = value.slice(1, closeIdx);
  } else {
    const ipv4WithPort = /^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/.exec(value);
    if (ipv4WithPort?.[1]) value = ipv4WithPort[1];
  }

  if (value.toLowerCase().startsWith('::ffff:')) {
    const mapped = value.slice(7);
    if (isIP(mapped) === 4) value = mapped;
  }

  return isIP(value) !== 0 ? value : null;
}

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b, c] = parts;

  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  if (a === 169 && b === 254) return true; // Link-local
  if (a === 172 && b >= 16 && b <= 31) return true; // Private 172.16.0.0/12
  if (a === 192 && b === 168) return true; // Private 192.168.0.0/16
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true; // IETF / TEST-NET-1
  if (a === 198 && (b === 18 || b === 19)) return true; // Benchmarking
  if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // Multicast & reserved

  return false;
}

function isPrivateOrReservedIpv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === '::' || lower === '::1') return true;
  if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // ULA fc00::/7
  if (/^fe[89ab]/.test(lower)) return true; // Link-local fe80::/10
  if (lower.startsWith('ff')) return true; // Multicast ff00::/8
  if (lower.startsWith('2001:db8:')) return true; // Documentation
  return false;
}

export function isPublicIp(ip: string): boolean {
  const version = isIP(ip);
  if (version === 4) return !isPrivateOrReservedIpv4(ip);
  if (version === 6) return !isPrivateOrReservedIpv6(ip);
  return false;
}

function parseHeaderIps(headerValue: string | null): string[] {
  if (!headerValue) return [];
  return headerValue
    .split(',')
    .map(normalizeIpCandidate)
    .filter((value): value is string => value !== null);
}

export function extractClientIp(request: Request): ClientIpInfo {
  // 1. Prefer Vercel's trusted edge-injected header
  const vercelIps = parseHeaderIps(request.headers.get('x-vercel-forwarded-for'));
  if (vercelIps.length > 0) {
    const publicIp = vercelIps.find(isPublicIp);
    if (publicIp) {
      return { ip: publicIp, rateLimitIp: publicIp, isPublic: true };
    }
    return { ip: null, rateLimitIp: vercelIps[0] ?? 'unknown', isPublic: false };
  }

  // 2. Parse x-forwarded-for carefully: pick rightmost public IP to resist leftmost spoofing
  const forwardedIps = parseHeaderIps(request.headers.get('x-forwarded-for'));
  if (forwardedIps.length > 0) {
    for (let i = forwardedIps.length - 1; i >= 0; i -= 1) {
      const candidate = forwardedIps[i];
      if (candidate && isPublicIp(candidate)) {
        return { ip: candidate, rateLimitIp: candidate, isPublic: true };
      }
    }
    return {
      ip: null,
      rateLimitIp: forwardedIps[forwardedIps.length - 1] ?? 'unknown',
      isPublic: false,
    };
  }

  // 3. Fallback to x-real-ip
  const realIp = normalizeIpCandidate(request.headers.get('x-real-ip') ?? '');
  if (realIp) {
    const isPublic = isPublicIp(realIp);
    return { ip: isPublic ? realIp : null, rateLimitIp: realIp, isPublic };
  }

  return { ip: null, rateLimitIp: 'unknown', isPublic: false };
}
