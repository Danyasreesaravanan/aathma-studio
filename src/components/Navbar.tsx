import React from 'react';
import { Sparkles, Film, ShieldAlert, Languages, LogOut, LogIn, Download } from 'lucide-react';
import type { UILanguage } from '../../shared/types';
import { getI18n } from '../../shared/i18n';
import type { HostUser } from '../api/client';

interface NavbarProps {
  uiLanguage: UILanguage;
  onLanguageChange: (lang: UILanguage) => void;
  activeTab: 'create' | 'library';
  onTabChange: (tab: 'create' | 'library') => void;
  onOpenTransparency: () => void;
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
  onOpenTransparency,
  hostUser,
  onOpenAuth,
  onLogout,
  canInstallPwa,
  onInstallPwa,
}) => {
  const t = getI18n(uiLanguage);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09080f]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onTabChange('create')}
          className="flex items-center gap-3 text-left transition hover:opacity-90"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 via-amber-500 to-rose-500 text-stone-950 shadow-lg shadow-amber-500/20">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-xl font-bold tracking-wide text-stone-50">
              {t.appName}
            </div>
            <div className="text-[11px] tracking-wide text-stone-400">{t.appTagline}</div>
          </div>
        </button>

        <nav className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onTabChange('create')}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === 'create'
                ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/40'
                : 'text-stone-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t.nav.create}</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('library')}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === 'library'
                ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/40'
                : 'text-stone-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            <span>{t.nav.library}</span>
          </button>

          <button
            type="button"
            onClick={onOpenTransparency}
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-stone-300 transition hover:border-amber-400/30 hover:text-amber-100"
          >
            <ShieldAlert className="h-3.5 w-3.5 text-amber-300" />
            <span className="hidden sm:inline">{t.nav.transparency}</span>
            <span className="sm:hidden">₹0 Info</span>
          </button>

          <div className="flex items-center rounded-full border border-white/10 bg-white/5 p-0.5">
            <Languages className="ml-2 mr-1 h-3.5 w-3.5 text-stone-400" />
            <button
              type="button"
              onClick={() => onLanguageChange('en')}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                uiLanguage === 'en' ? 'bg-amber-400 text-stone-950' : 'text-stone-300 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange('ta')}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                uiLanguage === 'ta' ? 'bg-amber-400 text-stone-950' : 'text-stone-300 hover:text-white'
              }`}
            >
              தமிழ்
            </button>
          </div>

          {canInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-200 ring-1 ring-emerald-400/30 transition hover:bg-emerald-500/25"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t.nav.installApp}</span>
            </button>
          )}

          {hostUser ? (
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 py-1 pl-3 pr-1.5">
              <span className="max-w-[110px] truncate text-xs text-stone-200">{hostUser.name}</span>
              <button
                type="button"
                onClick={onLogout}
                title={t.nav.signOut}
                className="rounded-full p-1 text-stone-400 transition hover:bg-white/10 hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>{t.nav.signIn}</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
};
