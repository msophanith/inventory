import { createHash } from 'node:crypto';

export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimitOptions {
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  now?: () => number;
  memoryStore?: Map<string, number[]>;
  dedupeStore?: Map<string, number>;
}

const DEFAULT_MEMORY_STORE = new Map<string, number[]>();
const DEFAULT_DEDUPE_STORE = new Map<string, number>();
const MAX_MEMORY_KEYS = 10_000;
const REDIS_TIMEOUT_MS = 2_000;

export const IP_LOGIN_EVENT_LIMIT: RateLimitConfig = { maxRequests: 20, windowMs: 5 * 60 * 1000 };
export const USER_LOGIN_EVENT_LIMIT: RateLimitConfig = { maxRequests: 10, windowMs: 5 * 60 * 1000 };
export const DUPLICATE_EVENT_WINDOW_MS = 15_000;

export function hashIdentifier(value: string): string {
  return createHash('sha256').update(value.trim().toLowerCase()).digest('hex').slice(0, 24);
}

interface UpstashEntry {
  result?: number | string | null;
}

async function runUpstash(
  commands: string[][],
  env: Record<string, string | undefined>,
  fetchImpl: typeof fetch,
): Promise<UpstashEntry[] | null> {
  const restUrl = env.UPSTASH_REDIS_REST_URL?.trim();
  const restToken = env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!restUrl || !restToken) return null;

  try {
    const res = await fetchImpl(`${restUrl.replace(/\/$/, '')}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${restToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
    });
    return res.ok ? ((await res.json()) as UpstashEntry[]) : null;
  } catch {
    return null;
  }
}

function evictOldestIfFull<T>(store: Map<string, T>): void {
  if (store.size < MAX_MEMORY_KEYS) return;
  const firstKey = store.keys().next().value;
  if (firstKey !== undefined) store.delete(firstKey);
}

export async function checkRateLimit(
  key: string,
  config: RateLimitConfig,
  options: RateLimitOptions = {},
): Promise<RateLimitResult> {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? fetch;
  const nowMs = (options.now ?? Date.now)();
  const memoryStore = options.memoryStore ?? DEFAULT_MEMORY_STORE;

  const entries = await runUpstash(
    [
      ['INCR', key],
      ['PEXPIRE', key, String(config.windowMs), 'NX'],
      ['PTTL', key],
    ],
    env,
    fetchImpl,
  );
  const count = Number(entries?.[0]?.result ?? 0);
  const ttlMs = Number(entries?.[2]?.result ?? config.windowMs);
  if (Number.isFinite(count) && count > 0) {
    if (count > config.maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((ttlMs > 0 ? ttlMs : config.windowMs) / 1000));
      return { allowed: false, remaining: 0, retryAfterSeconds };
    }
    return { allowed: true, remaining: Math.max(0, config.maxRequests - count), retryAfterSeconds: 0 };
  }

  const windowStart = nowMs - config.windowMs;
  const active = (memoryStore.get(key) ?? []).filter((ts) => ts > windowStart);
  if (active.length >= config.maxRequests) {
    const oldest = active[0] ?? nowMs;
    memoryStore.set(key, active);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((oldest + config.windowMs - nowMs) / 1000)),
    };
  }

  evictOldestIfFull(memoryStore);
  active.push(nowMs);
  memoryStore.set(key, active);
  return { allowed: true, remaining: Math.max(0, config.maxRequests - active.length), retryAfterSeconds: 0 };
}

export async function claimDuplicateEventLock(
  key: string,
  windowMs: number = DUPLICATE_EVENT_WINDOW_MS,
  options: RateLimitOptions = {},
): Promise<boolean> {
  const env = options.env ?? process.env;
  const fetchImpl = options.fetchImpl ?? fetch;
  const nowMs = (options.now ?? Date.now)();
  const dedupeStore = options.dedupeStore ?? DEFAULT_DEDUPE_STORE;

  const entries = await runUpstash([['SET', key, '1', 'PX', String(windowMs), 'NX']], env, fetchImpl);
  if (entries) return entries[0]?.result === 'OK';

  const expiresAt = dedupeStore.get(key);
  if (expiresAt !== undefined && expiresAt > nowMs) return false;

  evictOldestIfFull(dedupeStore);
  dedupeStore.set(key, nowMs + windowMs);
  return true;
}
