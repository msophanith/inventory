import type { GeoLocationInfo } from './ip-geolocation.js';
import type { VerifiedLoginUser } from './supabase-user.js';
import type { ParsedDeviceInfo } from './user-agent.js';

export interface LoginNotificationPayload {
  user: VerifiedLoginUser;
  ip: string | null;
  geo: GeoLocationInfo;
  device: ParsedDeviceInfo;
  timestampUtc: Date;
  correlationId: string;
}

export const DISPLAY_TIMEZONE = 'Asia/Phnom_Penh';
const SECTION_DIVIDER = '━━━━━━━━━━━━━━━━━━';
const TELEGRAM_MAX_MESSAGE_LENGTH = 4_096;

export function escapeTelegramHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDatePhnomPenh(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: DISPLAY_TIMEZONE,
  }).format(date);
}

function formatTimePhnomPenh(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: DISPLAY_TIMEZONE,
  }).format(date);
}

function formatRoleLabel(role: string): string {
  const cleaned = role.trim();
  if (!cleaned) return 'Unknown';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
}

function displayValue(value: string | null | undefined, fallback = 'Unavailable'): string {
  const trimmed = value?.trim();
  return trimmed ? escapeTelegramHtml(trimmed) : fallback;
}

function buildMessage(payload: LoginNotificationPayload, userAgentDisplay: string): string {
  const { user, ip, geo, device, timestampUtc, correlationId } = payload;

  return [
    '🔐 <b>NEW LOGIN DETECTED</b>',
    SECTION_DIVIDER,
    '👤 <b>USER INFORMATION</b>',
    `Email: ${displayValue(user.email)}`,
    `Name: ${displayValue(user.fullName)}`,
    `Role: ${escapeTelegramHtml(formatRoleLabel(user.role))}`,
    `User ID: <code>${displayValue(user.id)}</code>`,
    SECTION_DIVIDER,
    '🌐 <b>NETWORK INFORMATION</b>',
    `IP Address: <code>${displayValue(ip)}</code>`,
    `Country: ${displayValue(geo.country)}`,
    `Region: ${displayValue(geo.region)}`,
    `City: ${displayValue(geo.city)}`,
    `ISP: ${displayValue(geo.isp)}`,
    SECTION_DIVIDER,
    '💻 <b>DEVICE INFORMATION</b>',
    `Device: ${displayValue(device.deviceType, 'Unknown')}`,
    `Operating System: ${displayValue(device.os, 'Unknown')}`,
    `Browser: ${displayValue(device.browser, 'Unknown')}`,
    `User-Agent: <code>${escapeTelegramHtml(userAgentDisplay)}</code>`,
    SECTION_DIVIDER,
    '🕒 <b>LOGIN INFORMATION</b>',
    `Date: ${escapeTelegramHtml(formatDatePhnomPenh(timestampUtc))}`,
    `Time: ${escapeTelegramHtml(formatTimePhnomPenh(timestampUtc))}`,
    `Timezone: ${DISPLAY_TIMEZONE}`,
    `Authentication: ${displayValue(user.authMethod, 'Unknown')}`,
    `Request ID: <code>${displayValue(correlationId)}</code>`,
    SECTION_DIVIDER,
    '✅ <b>LOGIN STATUS: SUCCESS</b>',
  ].join('\n');
}

export function formatLoginSecurityMessage(payload: LoginNotificationPayload): string {
  const rawUa = payload.device.userAgent?.trim() || 'Unavailable';
  const fullMessage = buildMessage(payload, rawUa);

  if (fullMessage.length <= TELEGRAM_MAX_MESSAGE_LENGTH) {
    return fullMessage;
  }

  const baseMessage = buildMessage(payload, '');
  const availableForUa = Math.max(0, TELEGRAM_MAX_MESSAGE_LENGTH - baseMessage.length - 16);
  const trimmedUa =
    availableForUa > 3 ? `${rawUa.slice(0, availableForUa - 3)}...` : 'Unavailable';

  const compact = buildMessage(payload, trimmedUa);
  if (compact.length <= TELEGRAM_MAX_MESSAGE_LENGTH) {
    return compact;
  }

  return buildMessage(payload, 'Unavailable').slice(0, TELEGRAM_MAX_MESSAGE_LENGTH);
}
