import React, { useState } from 'react';
import { Copy, Check, KeyRound, Lock, Globe, AlertTriangle, X, ExternalLink } from 'lucide-react';
import type { SystemCapabilities, UILanguage, VideoRecordDTO } from '../../shared/types';
import { getI18n } from '../../shared/i18n';
import { updateSharePassword } from '../api/client';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  video: VideoRecordDTO | null;
  knownPlainPassword?: string | null;
  onPasswordUpdated: (newPassword: string) => void;
  uiLanguage: UILanguage;
  capabilities: SystemCapabilities | null;
  onOpenTransparency: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  open,
  onClose,
  video,
  knownPlainPassword,
  onPasswordUpdated,
  uiLanguage,
  capabilities,
  onOpenTransparency,
}) => {
  const t = getI18n(uiLanguage);
  const [copiedKey, setCopiedKey] = useState<'url' | 'pw' | 'bundle' | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [savingPw, setSavingPw] = useState(false);
  const [pwSuccess, setPwSuccess] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  if (!open || !video) return null;

  const base =
    capabilities?.publicBaseUrl ||
    (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173');
  const shareUrl = `${base}/v/${video.shareSlug}`;

  const copyText = async (val: string, kind: 'url' | 'pw' | 'bundle') => {
    await navigator.clipboard.writeText(val);
    setCopiedKey(kind);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(false);
    setSavingPw(true);
    try {
      await updateSharePassword(video.id, newPassword);
      onPasswordUpdated(newPassword);
      setNewPassword('');
      setPwSuccess(true);
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Failed to update password');
    } finally {
      setSavingPw(false);
    }
  };

  const isLocalOrigin =
    shareUrl.includes('localhost') || shareUrl.includes('127.0.0.1') || !capabilities?.isRemoteHosted;

  const bundleText =
    uiLanguage === 'ta'
      ? knownPlainPassword
        ? `${video.recipientName}, உங்களுக்காக ஒரு தனிப்பட்ட அனிமேஷன் சர்ப்ரைஸ் காத்திருக்கிறது ✨💌\n\nOpen Link: ${shareUrl}\nPassword: ${knownPlainPassword}`
        : `${video.recipientName}, உங்களுக்காக ஒரு தனிப்பட்ட அனிமேஷன் சர்ப்ரைஸ் காத்திருக்கிறது ✨💌\n\nOpen Link: ${shareUrl}\n(நான் பகிர்ந்த தனிப்பட்ட password-ஐ பயன்படுத்தவும்)`
      : knownPlainPassword
        ? `I created a private animated surprise for ${video.recipientName} ✨💌\n\nOpen Link: ${shareUrl}\nPassword: ${knownPlainPassword}`
        : `I created a private animated surprise for ${video.recipientName} ✨💌\n\nOpen Link: ${shareUrl}\n(Use the private password I shared with you)`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-white/15 bg-[#12101c] p-6 shadow-2xl sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/30">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-white">{t.shareModal.title}</h2>
              <p className="text-xs text-stone-400">{t.shareModal.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-stone-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Unique Share URL */}
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
            <label className="mb-1.5 block text-xs font-medium text-stone-300">{t.shareModal.urlLabel}</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-amber-200 outline-none"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => copyText(shareUrl, 'url')}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-semibold text-stone-950 transition hover:bg-amber-300"
                >
                  {copiedKey === 'url' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedKey === 'url' ? t.shareModal.copied : t.shareModal.copyUrlBtn}</span>
                </button>
                <a
                  href={`/v/${video.shareSlug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-stone-200 transition hover:bg-white/10"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Recipient Password status */}
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
            <label className="mb-1.5 block text-xs font-medium text-stone-300">
              {t.shareModal.passwordLabel}
            </label>
            {knownPlainPassword ? (
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  readOnly
                  value={knownPlainPassword}
                  className="flex-1 rounded-xl border border-white/10 bg-black/40 px-3 py-2 font-mono text-xs text-emerald-200 outline-none"
                />
                <button
                  type="button"
                  onClick={() => copyText(knownPlainPassword, 'pw')}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-2 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/25"
                >
                  {copiedKey === 'pw' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedKey === 'pw' ? t.shareModal.copied : t.shareModal.copyPasswordBtn}</span>
                </button>
              </div>
            ) : (
              <p className="text-xs text-stone-400">
                Hashed securely on server (not retrievable in plain text). Use the form below to set a new password if needed.
              </p>
            )}

            <button
              type="button"
              onClick={() => copyText(bundleText, 'bundle')}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 py-2 text-xs font-medium text-amber-200 transition hover:bg-amber-400/20"
            >
              {copiedKey === 'bundle' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedKey === 'bundle' ? t.shareModal.copied : t.shareModal.copyBundleBtn}</span>
            </button>

            <p className="mt-2 text-[11px] leading-relaxed text-emerald-300/90">
              {uiLanguage === 'ta'
                ? '✓ சர்ப்ரைஸை பாதுகாக்க, Invite மெசேஜில் occasion / purpose மறைக்கப்பட்டுள்ளது.'
                : '✓ Surprise-safe: Occasion & purpose stay hidden from the invite message until unlocked.'}
            </p>

            <p className="mt-2.5 text-[11px] leading-relaxed text-stone-400">
              {t.shareModal.plaintextSecurityNote}
            </p>
          </div>

          {/* Reset password */}
          <form onSubmit={handleResetPassword} className="rounded-2xl border border-white/10 bg-black/25 p-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-stone-200">
              <KeyRound className="h-3.5 w-3.5 text-amber-300" />
              <span>{t.shareModal.resetPasswordHeading}</span>
            </div>
            {pwError && <div className="mb-2 text-xs text-rose-300">{pwError}</div>}
            {pwSuccess && <div className="mb-2 text-xs text-emerald-300">{t.shareModal.passwordUpdated}</div>}
            <div className="flex gap-2">
              <input
                type="text"
                minLength={4}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t.shareModal.newPasswordPlaceholder}
                className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-amber-400/60"
              />
              <button
                type="submit"
                disabled={savingPw}
                className="rounded-xl bg-white/10 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/20 disabled:opacity-50"
              >
                {t.shareModal.updatePasswordBtn}
              </button>
            </div>
          </form>

          {/* Local vs Remote Mode Disclosure */}
          <div
            className={`rounded-2xl border p-4 ${
              isLocalOrigin
                ? 'border-amber-500/35 bg-amber-500/10'
                : 'border-emerald-500/30 bg-emerald-500/10'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {isLocalOrigin ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              ) : (
                <Globe className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              )}
              <div className="text-xs leading-relaxed">
                <div className="font-semibold text-white">
                  {isLocalOrigin ? t.shareModal.localModeWarningTitle : t.shareModal.remoteModeActiveTitle}
                </div>
                <p className="mt-1 text-stone-300">
                  {isLocalOrigin ? t.shareModal.localModeWarningBody : t.shareModal.remoteModeActiveBody}
                </p>
                <button
                  type="button"
                  onClick={onOpenTransparency}
                  className="mt-2 font-medium text-amber-300 underline decoration-amber-300/40 underline-offset-4 hover:text-amber-200"
                >
                  {t.shareModal.longTermDisclosureBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
