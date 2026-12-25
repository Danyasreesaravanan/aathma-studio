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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#23143c]/45 p-4 backdrop-blur-md">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-violet-300 bg-[#faf6ff] p-6 text-[#261642] shadow-2xl sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 ring-1 ring-violet-300">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-[#261642]">{t.shareModal.title}</h2>
              <p className="text-xs text-[#6b5392]">{t.shareModal.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#6b5392] transition hover:bg-violet-100 hover:text-[#261642]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Unique Share URL */}
          <div className="rounded-2xl border border-violet-200 bg-[#f3ebfe]/90 p-4">
            <label className="mb-1.5 block text-xs font-medium text-[#4a3470]">{t.shareModal.urlLabel}</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 rounded-xl border border-violet-300 bg-white px-3 py-2 text-xs font-medium text-violet-800 outline-none"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => copyText(shareUrl, 'url')}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6d28d9] to-[#8b5cf6] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:brightness-105"
                >
                  {copiedKey === 'url' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedKey === 'url' ? t.shareModal.copied : t.shareModal.copyUrlBtn}</span>
                </button>
                <a
                  href={`/v/${video.shareSlug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-1 rounded-xl border border-violet-300 bg-white px-3 py-2 text-xs text-[#432c68] transition hover:bg-violet-50"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Recipient Password status */}
          <div className="rounded-2xl border border-violet-200 bg-[#f3ebfe]/90 p-4">
            <label className="mb-1.5 block text-xs font-medium text-[#4a3470]">
              {t.shareModal.passwordLabel}
            </label>
            {knownPlainPassword ? (
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  readOnly
                  value={knownPlainPassword}
                  className="flex-1 rounded-xl border border-violet-300 bg-white px-3 py-2 font-mono text-xs text-emerald-800 outline-none"
                />
                <button
                  type="button"
                  onClick={() => copyText(knownPlainPassword, 'pw')}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800 transition hover:bg-emerald-100"
                >
                  {copiedKey === 'pw' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedKey === 'pw' ? t.shareModal.copied : t.shareModal.copyPasswordBtn}</span>
                </button>
              </div>
            ) : (
              <p className="text-xs text-[#6b5392]">
                Hashed securely on server (not retrievable in plain text). Use the form below to set a new password if needed.
              </p>
            )}

            <button
              type="button"
              onClick={() => copyText(bundleText, 'bundle')}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-violet-300 bg-white py-2 text-xs font-semibold text-violet-800 shadow-sm transition hover:bg-violet-100"
            >
              {copiedKey === 'bundle' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedKey === 'bundle' ? t.shareModal.copied : t.shareModal.copyBundleBtn}</span>
            </button>

            <p className="mt-2 text-[11px] leading-relaxed text-emerald-700">
              {uiLanguage === 'ta'
                ? '✓ சர்ப்ரைஸை பாதுகாக்க, Invite மெசேஜில் occasion / purpose மறைக்கப்பட்டுள்ளது.'
                : '✓ Surprise-safe: Occasion & purpose stay hidden from the invite message until unlocked.'}
            </p>

            <p className="mt-2.5 text-[11px] leading-relaxed text-[#6b5392]">
              {t.shareModal.plaintextSecurityNote}
            </p>
          </div>

          {/* Reset password */}
          <form onSubmit={handleResetPassword} className="rounded-2xl border border-violet-200 bg-[#f3ebfe]/90 p-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#261642]">
              <KeyRound className="h-3.5 w-3.5 text-violet-700" />
              <span>{t.shareModal.resetPasswordHeading}</span>
            </div>
            {pwError && <div className="mb-2 text-xs text-rose-700">{pwError}</div>}
            {pwSuccess && <div className="mb-2 text-xs text-emerald-700">{t.shareModal.passwordUpdated}</div>}
            <div className="flex gap-2">
              <input
                type="text"
                minLength={4}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t.shareModal.newPasswordPlaceholder}
                className="flex-1 rounded-xl border border-violet-300 bg-white px-3 py-2 text-xs text-[#261642] outline-none focus:border-violet-600"
              />
              <button
                type="submit"
                disabled={savingPw}
                className="rounded-xl bg-violet-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-violet-700 disabled:opacity-50"
              >
                {t.shareModal.updatePasswordBtn}
              </button>
            </div>
          </form>

          {/* Local vs Remote Mode Disclosure */}
          <div
            className={`rounded-2xl border p-4 ${
              isLocalOrigin
                ? 'border-violet-300 bg-violet-50'
                : 'border-emerald-300 bg-emerald-50'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {isLocalOrigin ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
              ) : (
                <Globe className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              )}
              <div className="text-xs leading-relaxed">
                <div className="font-semibold text-[#261642]">
                  {isLocalOrigin ? t.shareModal.localModeWarningTitle : t.shareModal.remoteModeActiveTitle}
                </div>
                <p className="mt-1 text-[#523c78]">
                  {isLocalOrigin ? t.shareModal.localModeWarningBody : t.shareModal.remoteModeActiveBody}
                </p>
                <button
                  type="button"
                  onClick={onOpenTransparency}
                  className="mt-2 font-medium text-violet-700 underline decoration-violet-400 underline-offset-4 hover:text-violet-900"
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
