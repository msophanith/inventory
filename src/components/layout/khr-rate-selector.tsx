import { useState, useRef, useEffect } from 'react';
import { Banknote, Check, Edit3, X } from 'lucide-react';
import { useCurrency } from '@/features/currency/context/currency-context';
import { useLanguage } from '@/i18n/language-context';

interface KhrRateDropdownProps {
  khrRate: number;
  onSave: (valStr: string) => void;
  onClose: () => void;
}

function KhrRateDropdown({ khrRate, onSave, onClose }: KhrRateDropdownProps) {
  const { t } = useLanguage();
  const [inputVal, setInputVal] = useState(khrRate.toString());

  return (
    <div className='absolute -right-2 sm:right-0 top-11 z-50 w-72 max-w-[calc(100vw-1.5rem)] rounded-3xl bg-white p-4 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150 space-y-3'>
      <div className='flex items-center justify-between border-b border-slate-100 pb-2.5'>
        <div className='flex items-center gap-2'>
          <Banknote size={18} className='text-indigo-600' />
          <h4 className='font-extrabold text-slate-900 text-xs sm:text-sm'>
            {t('common.khrExchangeRate')}
          </h4>
        </div>
        <button
          type='button'
          onClick={onClose}
          className='rounded-lg p-1 text-slate-400 hover:bg-slate-100 transition cursor-pointer'
        >
          <X size={16} />
        </button>
      </div>

      <div className='space-y-2'>
        <label className='block text-[11px] font-bold text-slate-500 uppercase tracking-wider'>
          {t('common.presetsUsdToKhr')}
        </label>
        <div className='grid grid-cols-4 gap-1.5'>
          {[4000, 4100, 4120, 4150].map((rate) => (
            <button
              key={rate}
              type='button'
              onClick={() => onSave(rate.toString())}
              className={`rounded-xl py-1.5 text-xs font-black transition cursor-pointer ${
                khrRate === rate
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {rate}
            </button>
          ))}
        </div>

        <div className='pt-1 space-y-1.5'>
          <label className='block text-[11px] font-bold text-slate-500 uppercase tracking-wider'>
            {t('common.customRate')}
          </label>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSave(inputVal);
            }}
            className='flex gap-2'
          >
            <input
              type='number'
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder='4100'
              className='flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-extrabold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none'
            />
            <button
              type='submit'
              className='flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 transition cursor-pointer'
            >
              <Check size={14} /> {t('common.save')}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function KhrRateSelector() {
  const { t } = useLanguage();
  const { khrRate, setKhrRate } = useCurrency();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSave = (valStr: string) => {
    const parsed = Number.parseInt(valStr, 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      setKhrRate(parsed);
      setIsOpen(false);
    }
  };

  return (
    <div className='relative shrink-0' ref={dropdownRef}>
      <button
        type='button'
        onClick={() => setIsOpen((prev) => !prev)}
        title={t('common.adjustKhrRate')}
        className='group flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50/80 hover:bg-white hover:border-indigo-200 px-2.5 sm:px-3 py-1 text-xs font-bold text-slate-700 hover:text-indigo-600 transition-all cursor-pointer active:scale-95 shadow-2xs'
      >
        <Banknote
          size={13}
          className='text-slate-400 group-hover:text-indigo-600 transition-colors shrink-0'
        />
        <span className='whitespace-nowrap font-mono text-[11px] sm:text-xs'>
          <span className='hidden sm:inline'>$1 = </span>៛
          {new Intl.NumberFormat('en-US').format(khrRate)}
        </span>
        <Edit3
          size={10}
          className='text-slate-400 group-hover:text-indigo-500 transition-colors ml-0.5 shrink-0 hidden sm:inline-block'
        />
      </button>

      {isOpen && (
        <KhrRateDropdown
          key={khrRate}
          khrRate={khrRate}
          onSave={handleSave}
          onClose={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}
