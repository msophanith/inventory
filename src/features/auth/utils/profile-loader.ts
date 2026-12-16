import type { User } from '@supabase/supabase-js';
import { supabase } from '@/utils/supabase';
import type { AuthUser, UserRole } from '@/types/auth';

export async function fetchAuthUserWithRole(sessionUser: User): Promise<AuthUser> {
  try {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, full_name')
      .eq('id', sessionUser.id)
      .maybeSingle();

    const rawRole = (
      profile?.role ||
      sessionUser.user_metadata?.role ||
      sessionUser.app_metadata?.role
    )
      ?.toString()
      .toLowerCase();

    const role: UserRole = rawRole === 'admin' ? 'admin' : 'cashier';

    return {
      ...sessionUser,
      role,
      fullName: profile?.full_name ?? sessionUser.user_metadata?.full_name ?? null,
    };
  } catch (err) {
    console.error('[AuthProvider] Error loading user profile:', err);
    return {
      ...sessionUser,
      role: 'cashier',
      fullName: null,
    };
  }
}
