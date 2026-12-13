import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/features/auth/use-auth';
import { useLanguage } from '@/i18n/language-context';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const { t } = useLanguage();

  if (loading) {
    return (
      <div className='flex min-h-screen items-center justify-center bg-slate-100'>
        <div className='flex flex-col items-center gap-4'>
          <div className='h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600' />
          <p className='text-sm text-slate-500'>{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to='/login' replace />;
  }

  return <Outlet />;
}
