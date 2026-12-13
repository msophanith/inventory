import { TableCellsSplit } from 'lucide-react';
import { Link } from 'react-router-dom';

interface LogoProps {
  readonly dark?: boolean;
}

export default function Logo({ dark = false }: LogoProps) {
  return (
    <Link
      to='/'
      className='flex items-center gap-2 sm:gap-3 transition-opacity hover:opacity-80 shrink-0'
    >
      <div
        className={`rounded-xl sm:rounded-2xl p-2 sm:p-2.5 lg:p-2.5 text-white shadow-md ${
          dark
            ? 'bg-[#212536] border border-white/10'
            : 'bg-gradient-to-r from-blue-500 to-emerald-500 shadow-emerald-500/10'
        }`}
      >
        <TableCellsSplit className='h-4 w-4 sm:h-5 sm:w-5 lg:h-5 lg:w-5' />
      </div>

      <div className='min-w-0'>
        <h1
          className={`text-xs sm:text-base lg:text-lg font-black tracking-tight truncate leading-tight ${
            dark ? 'text-white' : 'text-slate-900'
          }`}
        >
          មានលាភ
        </h1>
        <p
          className={`hidden sm:block text-[10px] sm:text-xs font-medium truncate ${
            dark ? 'text-slate-400' : 'text-slate-500'
          }`}
        >
          ប្រព័ន្ធគ្រប់គ្រងទំនិញដ៍ឆ្លាតវ័យ
        </p>
      </div>
    </Link>
  );
}
