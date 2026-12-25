import React, { useState } from 'react';
import { Lock, Mail, User, X, ShieldCheck } from 'lucide-react';
import type { UILanguage } from '../../shared/types';
import { getI18n } from '../../shared/i18n';
import { loginHost, registerHost, type HostUser } from '../api/client';

interface AuthGateModalProps {
  uiLanguage: UILanguage;
  open: boolean;
  onClose?: () => void;
  onAuthenticated: (user: HostUser) => void;
  dismissible?: boolean;
}

export const AuthGateModal: React.FC<AuthGateModalProps> = ({
  uiLanguage,
  open,
  onClose,
  onAuthenticated,
  dismissible = true,
}) => {
  const t = getI18n(uiLanguage);
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res =
        mode === 'register'
          ? await registerHost({ email, name, password })
          : await loginHost({ email, password });
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#23143c]/45 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-md rounded-3xl border border-violet-300 bg-[#faf6ff] p-6 text-[#261642] shadow-2xl sm:p-8">
        {dismissible && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full p-2 text-[#6b5392] transition hover:bg-violet-100 hover:text-[#261642]"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 ring-1 ring-violet-300">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#261642]">{t.auth.title}</h2>
            <p className="text-xs text-[#6b5392]">{t.auth.requiredNotice}</p>
          </div>
        </div>

        <p className="mb-5 text-sm leading-relaxed text-[#4f3875]">{t.auth.subtitle}</p>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[#4a3470]">{t.auth.nameLabel}</label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-violet-500" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-violet-300 bg-white py-2 pl-9 pr-3 text-sm text-[#261642] outline-none transition placeholder:text-violet-300 focus:border-violet-600"
                  placeholder="Danya"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-[#4a3470]">{t.auth.emailLabel}</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-violet-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-violet-300 bg-white py-2 pl-9 pr-3 text-sm text-[#261642] outline-none transition placeholder:text-violet-300 focus:border-violet-600"
                placeholder="you@example.com"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#4a3470]">{t.auth.passwordLabel}</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-violet-500" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-violet-300 bg-white py-2 pl-9 pr-3 text-sm text-[#261642] outline-none transition placeholder:text-violet-300 focus:border-violet-600"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full rounded-xl bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#a855f7] py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:brightness-105 disabled:opacity-60"
          >
            {submitting ? '...' : mode === 'register' ? t.auth.registerBtn : t.auth.signInBtn}
          </button>
        </form>

        <div className="mt-4 flex flex-col gap-2 text-center">
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'register' ? 'login' : 'register');
              setError(null);
            }}
            className="text-xs font-medium text-violet-700 transition hover:text-violet-900"
          >
            {mode === 'register' ? t.auth.switchToLogin : t.auth.switchToRegister}
          </button>
          <p className="text-[11px] text-[#7b669e]">{t.auth.guestQuickDemoNote}</p>
        </div>
      </div>
    </div>
  );
};
