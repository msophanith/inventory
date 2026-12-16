import { randomUUID } from 'node:crypto';

export type LoginEventErrorCode =
  | 'METHOD_NOT_ALLOWED'
  | 'UNAUTHORIZED'
  | 'INVALID_REQUEST'
  | 'RATE_LIMITED'
  | 'AUTH_UNAVAILABLE';

export interface LoginEventErrorBody {
  code: LoginEventErrorCode;
  error: string;
  retryAfterSeconds?: number;
}

const MAX_BODY_BYTES = 4_096;
const MAX_TOKEN_LENGTH = 8_192;
const CORRELATION_ID_PATTERN = /^[A-Za-z0-9._:-]{1,64}$/;

export function jsonResponse(
  body: unknown,
  status: number,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

export function errorResponse(
  code: LoginEventErrorCode,
  error: string,
  status: number,
  retryAfterSeconds?: number,
): Response {
  const payload: LoginEventErrorBody =
    retryAfterSeconds !== undefined ? { code, error, retryAfterSeconds } : { code, error };
  const headers =
    retryAfterSeconds !== undefined ? { 'Retry-After': String(retryAfterSeconds) } : undefined;
  return jsonResponse(payload, status, headers);
}

export function extractBearerToken(request: Request): string | null {
  const authHeader = request.headers.get('authorization');
  if (!authHeader) return null;

  const match = /^Bearer\s+(\S+)$/i.exec(authHeader.trim());
  if (!match) return null;

  const token = match[1]?.trim() ?? '';
  if (!token || token.length > MAX_TOKEN_LENGTH) return null;

  return token;
}

export type BodyValidationResult =
  | { ok: true }
  | { ok: false; code: LoginEventErrorCode; error: string; status: number };

export async function validateOptionalJsonBody(request: Request): Promise<BodyValidationResult> {
  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return { ok: false, code: 'INVALID_REQUEST', error: 'Unable to read request body.', status: 400 };
  }

  if (rawText.trim().length === 0) {
    return { ok: true };
  }

  if (rawText.length > MAX_BODY_BYTES) {
    return { ok: false, code: 'INVALID_REQUEST', error: 'Request payload is too large.', status: 400 };
  }

  const contentType = request.headers.get('content-type') ?? '';
  if (contentType && !contentType.toLowerCase().includes('application/json')) {
    return {
      ok: false,
      code: 'INVALID_REQUEST',
      error: 'Content-Type must be application/json.',
      status: 415,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, code: 'INVALID_REQUEST', error: 'Malformed JSON payload.', status: 400 };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, code: 'INVALID_REQUEST', error: 'Invalid request payload.', status: 400 };
  }

  return { ok: true };
}

export function getRequestCorrelationId(request: Request): string {
  const candidate =
    request.headers.get('x-vercel-id')?.trim() ||
    request.headers.get('x-request-id')?.trim() ||
    '';

  if (candidate && CORRELATION_ID_PATTERN.test(candidate)) {
    return candidate;
  }

  return randomUUID();
}
