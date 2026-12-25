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
    <header className="sticky top-0 z-40 border-b border-violet-300/60 bg-[#f5efff]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onTabChange('create')}
          className="flex items-center gap-3 text-left transition hover:opacity-90"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#6d28d9] via-[#8b5cf6] to-[#c084fc] text-white shadow-lg shadow-violet-500/30">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-xl font-bold tracking-wide text-[#24133e]">
              {t.appName}
            </div>
            <div className="text-[11px] tracking-wide text-[#6b5392]">{t.appTagline}</div>
          </div>
        </button>

        <nav className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onTabChange('create')}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              activeTab === 'create'
                ? 'bg-violet-600 text-white shadow-sm shadow-violet-500/25'
                : 'text-[#4c3770] hover:bg-violet-200/60 hover:text-[#24133e]'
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
                ? 'bg-violet-600 text-white shadow-sm shadow-violet-500/25'
                : 'text-[#4c3770] hover:bg-violet-200/60 hover:text-[#24133e]'
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            <span>{t.nav.library}</span>
          </button>

          <button
            type="button"
            onClick={onOpenTransparency}
            className="flex items-center gap-1.5 rounded-full border border-violet-300/70 bg-white/75 px-3 py-1.5 text-xs text-[#432c68] transition hover:border-violet-500 hover:bg-white"
          >
            <ShieldAlert className="h-3.5 w-3.5 text-violet-600" />
            <span className="hidden sm:inline">{t.nav.transparency}</span>
            <span className="sm:hidden">₹0 Info</span>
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
