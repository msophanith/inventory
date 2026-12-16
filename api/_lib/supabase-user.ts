import { createClient, type User } from '@supabase/supabase-js';
import type { LoginEventErrorCode } from './http.js';

export type VerifiedUserRole = 'admin' | 'cashier';

export interface VerifiedLoginUser {
  id: string;
  email: string;
  fullName: string | null;
  role: VerifiedUserRole;
  authMethod: string;
}

export type VerifyUserResult =
  | { ok: true; user: VerifiedLoginUser }
  | { ok: false; code: LoginEventErrorCode; error: string; status: number };

export interface VerifyUserOptions {
  env?: Record<string, string | undefined>;
}

const PROVIDER_LABELS: Record<string, string> = {
  email: 'Email / Password',
  phone: 'Phone / SMS',
  google: 'Google OAuth',
  github: 'GitHub OAuth',
  apple: 'Apple OAuth',
  azure: 'Microsoft OAuth',
  facebook: 'Facebook OAuth',
  saml: 'SAML SSO',
};

function resolveAuthMethod(user: User): string {
  const appMeta = user.app_metadata as Record<string, unknown> | undefined;
  const rawProvider =
    (typeof appMeta?.provider === 'string' && appMeta.provider.trim()) ||
    (Array.isArray(appMeta?.providers) && typeof appMeta.providers[0] === 'string'
      ? appMeta.providers[0].trim()
      : '') ||
    (user.identities?.[0]?.provider?.trim() ?? '');

  if (!rawProvider) return 'Unknown';
  const normalized = rawProvider.toLowerCase();
  return PROVIDER_LABELS[normalized] ?? rawProvider.charAt(0).toUpperCase() + rawProvider.slice(1);
}

function resolveTrustedRole(profileRole: unknown, user: User): VerifiedUserRole {
  const raw =
    profileRole ??
    (user.app_metadata as Record<string, unknown> | undefined)?.role ??
    (user.user_metadata as Record<string, unknown> | undefined)?.role;

  return typeof raw === 'string' && raw.trim().toLowerCase() === 'admin' ? 'admin' : 'cashier';
}

function resolveFullName(profileFullName: unknown, user: User): string | null {
  if (typeof profileFullName === 'string' && profileFullName.trim()) return profileFullName.trim();
  const metaName = (user.user_metadata as Record<string, unknown> | undefined)?.full_name;
  return typeof metaName === 'string' && metaName.trim() ? metaName.trim() : null;
}

export async function verifyLoginUserFromToken(
  accessToken: string,
  options: VerifyUserOptions = {},
): Promise<VerifyUserResult> {
  const env = options.env ?? process.env;
  const supabaseUrl = (env.SUPABASE_URL || env.VITE_SUPABASE_URL)?.trim();
  const supabaseKey = (
    env.SUPABASE_PUBLISHABLE_KEY ||
    env.SUPABASE_ANON_KEY ||
    env.VITE_SUPABASE_PUBLISHABLE_KEY
  )?.trim();

  if (!supabaseUrl || !supabaseKey) {
    return {
      ok: false,
      code: 'AUTH_UNAVAILABLE',
      error: 'Authentication verification service is unavailable.',
      status: 503,
    };
  }

  const client = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });

  try {
    const { data: userData, error: userError } = await client.auth.getUser(accessToken);
    if (userError || !userData.user) {
      return { ok: false, code: 'UNAUTHORIZED', error: 'Invalid or expired authentication token.', status: 401 };
    }

    const user = userData.user;
    let profileRole: unknown = null;
    let profileFullName: unknown = null;

    try {
      const { data: profile } = await client
        .from('profiles')
        .select('role, full_name')
        .eq('id', user.id)
        .maybeSingle();

      profileRole = profile?.role ?? null;
      profileFullName = profile?.full_name ?? null;
    } catch {
      // Fall back to verified Supabase metadata without blocking login notification
    }

    return {
      ok: true,
      user: {
        id: user.id,
        email: user.email?.trim() || 'Unavailable',
        fullName: resolveFullName(profileFullName, user),
        role: resolveTrustedRole(profileRole, user),
        authMethod: resolveAuthMethod(user),
      },
    };
  } catch {
    return { ok: false, code: 'AUTH_UNAVAILABLE', error: 'Unable to verify authentication token.', status: 503 };
  }
}
