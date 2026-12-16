import { extractClientIp } from './client-ip.js';
import {
  errorResponse,
  extractBearerToken,
  getRequestCorrelationId,
  jsonResponse,
  validateOptionalJsonBody,
} from './http.js';
import { resolveIpGeolocation, type GeoLocationInfo, type GeoLookupOptions } from './ip-geolocation.js';
import {
  checkRateLimit,
  claimDuplicateEventLock,
  DUPLICATE_EVENT_WINDOW_MS,
  hashIdentifier,
  IP_LOGIN_EVENT_LIMIT,
  USER_LOGIN_EVENT_LIMIT,
  type RateLimitConfig,
  type RateLimitOptions,
  type RateLimitResult,
} from './rate-limit.js';
import {
  verifyLoginUserFromToken,
  type VerifyUserOptions,
  type VerifyUserResult,
} from './supabase-user.js';
import { formatLoginSecurityMessage } from './telegram-login-formatter.js';
import {
  sendServerTelegramHtmlMessage,
  type TelegramNotifierOptions,
  type TelegramSendResult,
} from './telegram-notifier.js';
import { parseUserAgentHeader } from './user-agent.js';

export interface LoginEventHandlerDeps {
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  now?: () => number;
  memoryStore?: Map<string, number[]>;
  dedupeStore?: Map<string, number>;
  ipLimit?: RateLimitConfig;
  userLimit?: RateLimitConfig;
  duplicateWindowMs?: number;
  logger?: Pick<Console, 'warn' | 'error'>;
  verifyUser?: (token: string, options?: VerifyUserOptions) => Promise<VerifyUserResult>;
  rateLimiter?: (key: string, config: RateLimitConfig, options?: RateLimitOptions) => Promise<RateLimitResult>;
  claimDedupe?: (key: string, windowMs?: number, options?: RateLimitOptions) => Promise<boolean>;
  lookupGeo?: (request: Request, ip: string | null, options?: GeoLookupOptions) => Promise<GeoLocationInfo>;
  sendTelegram?: (htmlMessage: string, options?: TelegramNotifierOptions) => Promise<TelegramSendResult>;
}

const EMPTY_GEO: GeoLocationInfo = { country: null, region: null, city: null, isp: null };

export async function handleLoginEventRequest(
  request: Request,
  deps: LoginEventHandlerDeps = {},
): Promise<Response> {
  if (request.method.toUpperCase() !== 'POST') {
    return jsonResponse({ code: 'METHOD_NOT_ALLOWED', error: 'Method not allowed.' }, 405, { Allow: 'POST' });
  }

  const accessToken = extractBearerToken(request);
  if (!accessToken) {
    return errorResponse('UNAUTHORIZED', 'Missing or invalid Authorization header.', 401);
  }

  const bodyCheck = await validateOptionalJsonBody(request);
  if (!bodyCheck.ok) {
    return errorResponse(bodyCheck.code, bodyCheck.error, bodyCheck.status);
  }

  const rateLimitFn = deps.rateLimiter ?? checkRateLimit;
  const dedupeFn = deps.claimDedupe ?? claimDuplicateEventLock;
  const verifyUserFn = deps.verifyUser ?? verifyLoginUserFromToken;
  const lookupGeoFn = deps.lookupGeo ?? resolveIpGeolocation;
  const sendTelegramFn = deps.sendTelegram ?? sendServerTelegramHtmlMessage;

  const rateLimitOptions: RateLimitOptions = {
    env: deps.env,
    fetchImpl: deps.fetchImpl,
    now: deps.now,
    memoryStore: deps.memoryStore,
    dedupeStore: deps.dedupeStore,
  };

  const clientIp = extractClientIp(request);
  const ipRate = await rateLimitFn(
    `login-event:ip:${hashIdentifier(clientIp.rateLimitIp)}`,
    deps.ipLimit ?? IP_LOGIN_EVENT_LIMIT,
    rateLimitOptions,
  );
  if (!ipRate.allowed) {
    return errorResponse('RATE_LIMITED', 'Too many login event requests.', 429, ipRate.retryAfterSeconds);
  }

  const verified = await verifyUserFn(accessToken, { env: deps.env });
  if (!verified.ok) {
    return errorResponse(verified.code, verified.error, verified.status);
  }

  const userRate = await rateLimitFn(
    `login-event:user:${hashIdentifier(verified.user.id)}`,
    deps.userLimit ?? USER_LOGIN_EVENT_LIMIT,
    rateLimitOptions,
  );
  if (!userRate.allowed) {
    return errorResponse('RATE_LIMITED', 'Too many login event requests.', 429, userRate.retryAfterSeconds);
  }

  const rawUa = request.headers.get('user-agent') ?? '';
  const dedupeKey = `login-event:dedupe:${hashIdentifier(
    `${verified.user.id}|${clientIp.rateLimitIp}|${rawUa.slice(0, 200)}`,
  )}`;
  const claimed = await dedupeFn(dedupeKey, deps.duplicateWindowMs ?? DUPLICATE_EVENT_WINDOW_MS, rateLimitOptions);
  const correlationId = getRequestCorrelationId(request);

  if (!claimed) {
    return jsonResponse({ ok: true, delivered: false, deduplicated: true, requestId: correlationId }, 200);
  }

  const device = parseUserAgentHeader(rawUa);
  const geo = await lookupGeoFn(request, clientIp.ip, {
    env: deps.env,
    fetchImpl: deps.fetchImpl,
  }).catch(() => EMPTY_GEO);

  const htmlMessage = formatLoginSecurityMessage({
    user: verified.user,
    ip: clientIp.ip,
    geo,
    device,
    timestampUtc: new Date((deps.now ?? Date.now)()),
    correlationId,
  });

  const result = await sendTelegramFn(htmlMessage, {
    env: deps.env,
    fetchImpl: deps.fetchImpl,
    logger: deps.logger,
  });

  return jsonResponse({ ok: true, delivered: result.sent, requestId: correlationId }, 200);
}
