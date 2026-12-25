import React, { useEffect, useState } from 'react';
import { Copy, Check, KeyRound, Lock, Globe, AlertTriangle, X, ExternalLink, ShieldCheck, Activity, Calendar } from 'lucide-react';
import type { ShareAccessLogDTO, SystemCapabilities, UILanguage, VideoRecordDTO } from '../../shared/types';
import { getI18n } from '../../shared/i18n';
import { getShareStats, updateSharePassword, updateShareSettings } from '../api/client';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  video: VideoRecordDTO | null;
  knownPlainPassword?: string | null;
  onPasswordUpdated: (newPassword: string) => void;
  onVideoUpdated?: (updated: VideoRecordDTO) => void;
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
  onVideoUpdated,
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

  const [shareActive, setShareActive] = useState(true);
  const [allowDownload, setAllowDownload] = useState(true);
  const [includeSender, setIncludeSender] = useState(false);
  const [expiresAtInput, setExpiresAtInput] = useState('');
  const [savingControls, setSavingControls] = useState(false);
  const [controlsSaved, setControlsSaved] = useState(false);
  const [shareStats, setShareStats] = useState<{
    shareAccessCount: number;
    lastAccessedAt: string | null;
    logs: ShareAccessLogDTO[];
  } | null>(null);

  useEffect(() => {
    if (!open || !video) return;
    setShareActive(video.shareActive !== false);
    setAllowDownload(video.allowDownload !== false);
    setIncludeSender(Boolean(video.includeSenderInShare));
    setExpiresAtInput(video.shareExpiresAt ? video.shareExpiresAt.slice(0, 10) : '');
    setControlsSaved(false);
    getShareStats(video.id)
      .then(setShareStats)
      .catch(() => setShareStats(null));
  }, [open, video]);

  if (!open || !video) return null;

  const handleSaveControls = async (overrides?: {
    shareActive?: boolean;
    allowDownload?: boolean;
    includeSenderInShare?: boolean;
    shareExpiresAt?: string | null;
  }) => {
    setSavingControls(true);
    setControlsSaved(false);
    try {
      const nextActive = overrides?.shareActive ?? shareActive;
      const nextDownload = overrides?.allowDownload ?? allowDownload;
      const nextSender = overrides?.includeSenderInShare ?? includeSender;
      const expStr =
        overrides?.shareExpiresAt !== undefined
          ? overrides.shareExpiresAt
          : expiresAtInput
            ? `${expiresAtInput}T23:59:59.000Z`
            : null;
      const res = await updateShareSettings(video.id, {
        shareActive: nextActive,
        allowDownload: nextDownload,
        includeSenderInShare: nextSender,
        shareExpiresAt: expStr,
      });
      if (res.video && onVideoUpdated) {
        onVideoUpdated(res.video);
      }
      setControlsSaved(true);
      setTimeout(() => setControlsSaved(false), 3000);
    } finally {
      setSavingControls(false);
    }
  };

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

          {/* Share Security, Revocation, Expiration, Download & Access Logs */}
          <div className="mt-5 rounded-2xl border border-violet-300 bg-violet-50/75 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#261642]">
                <ShieldCheck className="h-4 w-4 text-violet-700" />
                <span>Access Controls & Privacy</span>
              </div>
              {controlsSaved && <span className="text-[11px] font-semibold text-emerald-700">Saved</span>}
            </div>

            <div className="space-y-2.5 text-xs text-[#261642]">
              <label className="flex items-center justify-between gap-3">
                <span>Share Link Active (uncheck to revoke immediately)</span>
                <input
                  type="checkbox"
                  checked={shareActive}
                  disabled={savingControls}
                  onChange={(e) => {
                    const val = e.target.checked;
                    setShareActive(val);
                    void handleSaveControls({ shareActive: val });
                  }}
                  className="h-4 w-4 accent-violet-700"
                />
              </label>

              <label className="flex items-center justify-between gap-3">
                <span>Allow Recipient to Download MP4</span>
                <input
                  type="checkbox"
                  checked={allowDownload}
                  disabled={savingControls}
                  onChange={(e) => {
                    const val = e.target.checked;
                    setAllowDownload(val);
                    void handleSaveControls({ allowDownload: val });
                  }}
                  className="h-4 w-4 accent-violet-700"
                />
              </label>

              <label className="flex items-center justify-between gap-3">
                <span>Display My Name as Sender on Surprise Page</span>
                <input
                  type="checkbox"
                  checked={includeSender}
                  disabled={savingControls}
                  onChange={(e) => {
                    const val = e.target.checked;
                    setIncludeSender(val);
                    void handleSaveControls({ includeSenderInShare: val });
                  }}
                  className="h-4 w-4 accent-violet-700"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="inline-flex items-center gap-1 font-medium text-[#4c3770]">
                  <Calendar className="h-3.5 w-3.5 text-violet-700" />
                  <span>Optional Expiry Date</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={expiresAtInput}
                    onChange={(e) => {
                      const d = e.target.value;
                      setExpiresAtInput(d);
                      void handleSaveControls({
                        shareExpiresAt: d ? `${d}T23:59:59.000Z` : null,
                      });
                    }}
                    className="rounded-lg border border-violet-300 bg-white px-2.5 py-1 text-[11px] text-[#261642]"
                  />
                  {expiresAtInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setExpiresAtInput('');
                        void handleSaveControls({ shareExpiresAt: null });
                      }}
                      className="rounded-lg border border-violet-300 bg-white px-2 py-1 text-[10px] font-medium text-violet-800 hover:bg-violet-100"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>

            {shareStats && (
              <div className="mt-3 border-t border-violet-200 pt-2.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-violet-900">
                  <span className="inline-flex items-center gap-1">
                    <Activity className="h-3.5 w-3.5 text-violet-700" />
                    <span>Recipient Visits: {shareStats.shareAccessCount}</span>
                  </span>
                  {shareStats.lastAccessedAt && (
                    <span className="font-normal text-[#6b5392]">
                      Last viewed {new Date(shareStats.lastAccessedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
                {shareStats.logs.length > 0 && (
                  <ul className="mt-1.5 space-y-1 text-[10px] text-[#523c78]">
                    {shareStats.logs.slice(0, 4).map((l) => (
                      <li key={l.id} className="flex justify-between rounded bg-white/80 px-2 py-1">
                        <span className="font-medium capitalize">
                          {l.eventType.replace(/_/g, ' ')} · {l.ipFingerprint || l.userAgentHint || 'recipient'}
                        </span>
                        <span>{new Date(l.createdAt).toLocaleString()}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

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
