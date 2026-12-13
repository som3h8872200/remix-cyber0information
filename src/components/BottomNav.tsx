import React from 'react';
import { NavLink } from 'react-router-dom';
import { ShieldAlert, Compass, Terminal, Cpu, Star, ListChecks } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface BottomNavProps {
  entriesCount: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({ entriesCount }) => {
  const { t } = useTranslation();

  const itemClass = ({ isActive }: { isActive: boolean }) =>
    `flex-1 min-w-[60px] min-h-[44px] flex flex-col items-center justify-center py-1 px-1 rounded-lg text-xs transition-colors ${
      isActive
        ? 'text-emerald-600 dark:text-emerald-400 font-bold bg-slate-100 dark:bg-slate-900/80'
        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
    }`;

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800/90 px-1.5 py-1 flex items-center justify-around shadow-lg overflow-x-auto"
    >
      <NavLink to="/" end className={itemClass} aria-label={t('nav.entries')}>
        <ShieldAlert className="w-4 h-4 shrink-0" />
        <span className="truncate mt-0.5 max-w-[68px]">
          {t('nav.entries')} ({entriesCount})
        </span>
      </NavLink>

      <NavLink to="/matrix" className={itemClass} aria-label={t('nav.matrix')}>
        <Compass className="w-4 h-4 shrink-0" />
        <span className="truncate mt-0.5 max-w-[68px]">{t('nav.matrix')}</span>
      </NavLink>

      <NavLink to="/shells" className={itemClass} aria-label={t('nav.shells')}>
        <Terminal className="w-4 h-4 shrink-0" />
        <span className="truncate mt-0.5 max-w-[68px]">{t('nav.shells')}</span>
      </NavLink>

      <NavLink to="/tools" className={itemClass} aria-label={t('nav.tools')}>
        <Cpu className="w-4 h-4 shrink-0" />
        <span className="truncate mt-0.5 max-w-[68px]">{t('nav.tools')}</span>
      </NavLink>

      <NavLink to="/collections" className={itemClass} aria-label={t('nav.collections')}>
        <Star className="w-4 h-4 shrink-0" />
        <span className="truncate mt-0.5 max-w-[68px]">{t('collections.favoritesTab')}</span>
      </NavLink>

      <NavLink to="/playbooks" className={itemClass} aria-label={t('nav.playbooks')}>
        <ListChecks className="w-4 h-4 shrink-0" />
        <span className="truncate mt-0.5 max-w-[68px]">{t('nav.playbooks')}</span>
      </NavLink>
    </nav>
  );
};
