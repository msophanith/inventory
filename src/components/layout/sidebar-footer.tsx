import { Keyboard } from 'lucide-react';
import { useLanguage } from '@/i18n/language-context';
import { getAppVersion } from '@/utils/version';

interface Props {
  readonly isCollapsed: boolean;
  readonly isAdmin: boolean;
  readonly role?: string;
  readonly onOpenShortcuts: () => void;
}

export function SidebarFooter({
  isCollapsed,
  isAdmin,
  onOpenShortcuts,
}: Props) {
  const { t } = useLanguage();
  const currentYear = new Date().getFullYear();

  if (isCollapsed) {
    return (
      <div className='p-3 border-t border-white/10 flex flex-col items-center gap-2.5 shrink-0'>
        <button
          type='button'
          onClick={onOpenShortcuts}
          title={`${t('common.shortcutsGuide')} (?)`}
          className='flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white transition-all cursor-pointer active:scale-95'
        >
          <Keyboard size={18} />
        </button>
        <span
          title={`Version ${getAppVersion()} • ${isAdmin ? 'Admin' : 'Cashier'}`}
          className='flex items-center gap-1 font-mono text-[9px] font-bold text-slate-400 bg-white/5 border border-white/10 rounded-md px-1.5 py-0.5'
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isAdmin ? 'bg-amber-400' : 'bg-emerald-400'
            }`}
          />
          {getAppVersion()}
        </span>
      </div>
    );
  }

  return (
    <div className='p-3 border-t border-white/10 space-y-2 shrink-0 bg-[#0D0F18]'>
      {/* Shortcuts trigger button */}
      <button
        type='button'
        onClick={onOpenShortcuts}
        className='group flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-white/20 hover:bg-white/10 hover:text-white active:scale-[0.98] transition-all cursor-pointer'
      >
        <div className='flex items-center gap-2.5 min-w-0'>
          <div className='flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#212536] text-indigo-300 group-hover:bg-indigo-500 group-hover:text-white transition-all'>
            <Keyboard size={13} />
          </div>
          <span className='font-medium text-[12px] truncate'>
            {t('common.shortcutsGuide')}
          </span>
        </div>
        <kbd className='flex h-5 min-w-5 items-center justify-center rounded-md border border-white/15 bg-white/5 px-1.5 font-mono text-[10px] font-bold text-slate-400 group-hover:text-white transition-colors'>
          ?
        </kbd>
      </button>

      {/* Meta Card: Version, Copyright & Attribution */}
      <div className='rounded-xl border border-white/10 bg-white/[0.03] p-2.5 space-y-1.5'>
        <div className='flex items-center justify-between text-[11px] font-medium'>
          <span className='text-slate-400 font-semibold truncate'>
            © {currentYear} {t('common.appName')}
          </span>
          <span className='inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-300 shrink-0'>
            <span className='h-1.5 w-1.5 rounded-full bg-emerald-400' />
            {getAppVersion(true)}
          </span>
        </div>

        <div className='flex items-center justify-between border-t border-white/10 pt-1.5 text-[10px] text-slate-500'>
          <span>{t('common.developedBy')}</span>
          <span className='font-semibold text-slate-300 hover:text-white transition-colors'>
            Sophanith Mey
          </span>
        </div>
      </div>
    </div>
  );
}

export default SidebarFooter;
