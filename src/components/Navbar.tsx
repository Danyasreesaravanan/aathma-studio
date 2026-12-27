import React from 'react';
import { Sparkles, Film, Languages, LogOut, LogIn, Download } from 'lucide-react';
import type { UILanguage } from '../../shared/types';
import { getI18n } from '../../shared/i18n';
import type { HostUser } from '../api/client';

interface NavbarProps {
  uiLanguage: UILanguage;
  onLanguageChange: (lang: UILanguage) => void;
  activeTab: 'create' | 'library';
  onTabChange: (tab: 'create' | 'library') => void;
  hostUser: HostUser | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  uiLanguage,
  onLanguageChange,
  activeTab,
  onTabChange,
  hostUser,
  onOpenAuth,
  onLogout,
  canInstallPwa,
  onInstallPwa,
}) => {
  const t = getI18n(uiLanguage);

  return (
    <header className="sticky top-0 z-40 border-b border-violet-300/70 bg-gradient-to-r from-[#f7f2ff]/90 via-[#efe4fe]/90 to-[#f7f2ff]/90 shadow-sm shadow-violet-900/10 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onTabChange('create')}
          className="group flex items-center gap-3 text-left transition hover:opacity-95"
        >
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-violet-400/70 bg-[#efe7fb] shadow-lg shadow-violet-600/25 ring-2 ring-purple-300/40 transition group-hover:scale-105">
            <img
              src="/icon-192.png"
              alt={t.appName}
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <div className="bg-gradient-to-r from-[#2e1065] via-[#6d28d9] to-[#7e22ce] bg-clip-text font-display text-xl font-bold tracking-wide text-transparent sm:text-2xl">
              {t.appName}
            </div>
            <div className="text-[11px] font-medium tracking-wide text-[#5e4488]">{t.appTagline}</div>
          </div>
        </button>

        <nav className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onTabChange('create')}
            className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              activeTab === 'create'
                ? 'bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#9333ea] text-white shadow-md shadow-violet-500/30'
                : 'text-[#4c3770] hover:bg-violet-200/70 hover:text-[#24133e]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t.nav.create}</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('library')}
            className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              activeTab === 'library'
                ? 'bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#9333ea] text-white shadow-md shadow-violet-500/30'
                : 'text-[#4c3770] hover:bg-violet-200/70 hover:text-[#24133e]'
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            <span>{t.nav.library}</span>
          </button>

          <div className="flex items-center rounded-full border border-violet-300/70 bg-white/75 p-0.5">
            <Languages className="ml-2 mr-1 h-3.5 w-3.5 text-violet-600" />
            <button
              type="button"
              onClick={() => onLanguageChange('en')}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                uiLanguage === 'en' ? 'bg-violet-600 text-white' : 'text-[#543d78] hover:text-[#24133e]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange('ta')}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                uiLanguage === 'ta' ? 'bg-violet-600 text-white' : 'text-[#543d78] hover:text-[#24133e]'
              }`}
            >
              தமிழ்
            </button>
          </div>

          {canInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              className="flex items-center gap-1.5 rounded-full bg-emerald-100/90 px-3 py-1.5 text-xs font-medium text-emerald-900 ring-1 ring-emerald-400/50 transition hover:bg-emerald-200/80"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t.nav.installApp}</span>
            </button>
          )}

          {hostUser ? (
            <div className="flex items-center gap-2 rounded-full border border-violet-300/70 bg-white/75 py-1 pl-3 pr-1.5">
              <span className="max-w-[110px] truncate text-xs font-medium text-[#2c194a]">{hostUser.name}</span>
              <button
                type="button"
                onClick={onLogout}
                title={t.nav.signOut}
                className="rounded-full p-1 text-[#6b5392] transition hover:bg-rose-100 hover:text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 rounded-full border border-violet-300/80 bg-white/85 px-3.5 py-1.5 text-xs font-medium text-[#2c194a] shadow-sm transition hover:bg-white"
            >
              <LogIn className="h-3.5 w-3.5 text-violet-700" />
              <span>{t.nav.signIn}</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
};
