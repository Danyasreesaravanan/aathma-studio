import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type { EmotionAnalysis, UILanguage, VideoInputPayload } from '../../../shared/types';
import type { getI18n } from '../../../shared/i18n';
import { estimateRenderSeconds, type MandatoryFieldKey } from './wizardConstants';

interface Step7GenerateConfirmProps {
  t: ReturnType<typeof getI18n>;
  uiLanguage: UILanguage;
  payload: VideoInputPayload;
  analysis: EmotionAnalysis | null;
  messageSha256: string;
  isWebCodecsAvailable: boolean;
  isAuthenticated: boolean;
  sharePassword: string;
  onChangeSharePassword: (pw: string) => void;
  onGeneratePassphrase: () => void;
  submitting: boolean;
  missingFields: MandatoryFieldKey[];
  onJumpToStep: (idx: number) => void;
}

export const Step7GenerateConfirm: React.FC<Step7GenerateConfirmProps> = ({
  t,
  uiLanguage,
  payload,
  analysis,
  messageSha256,
  isWebCodecsAvailable,
  isAuthenticated,
  sharePassword,
  onChangeSharePassword,
  onGeneratePassphrase,
  submitting,
  missingFields,
  onJumpToStep,
}) => {
  const [showPw, setShowPw] = useState(false);

  const durSeconds =
    typeof payload.durationSeconds === 'number'
      ? payload.durationSeconds
      : analysis?.recommendedDurationSeconds || 22;
  const estSeconds = estimateRenderSeconds(payload.quality || 'auto', durSeconds, isWebCodecsAvailable);
  const pwInvalid = missingFields.includes('sharePassword');

  return (
    <div className="space-y-6">
      {/* Final Verified Summary Strip */}
      <section className="rounded-3xl border border-violet-300/75 bg-white/90 p-5 shadow-xl shadow-violet-900/10 backdrop-blur-xl sm:p-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-[#261642]">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>
                {uiLanguage === 'ta'
                  ? 'படி 7 — இறுதி பாதுகாப்பு & வீடியோ உருவாக்கம்'
                  : 'Final Confirmation & Video Generation'}
              </span>
            </h2>
            <p className="mt-0.5 text-xs text-[#6b5392]">
              {uiLanguage === 'ta'
                ? 'உங்கள் செய்தி, காட்சிகள் மற்றும் அமைப்புகள் உறுதிசெய்யப்பட்டன. பெறுநர் கடவுச்சொல் அமைத்து உருவாக்கத்தைத் தொடங்கவும்.'
                : 'Your message, bond details, characters, scenes, and media settings are ready. Set a mandatory share password below to lock and generate your video.'}
            </p>
          </div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800">
            Estimated Render: ~{estSeconds}s · ₹0
          </span>
        </div>

        <div className="grid gap-3 rounded-2xl border border-violet-200 bg-violet-50/60 p-4 text-xs sm:grid-cols-3">
          <div>
            <span className="block text-[10px] font-semibold uppercase text-[#6b5392]">Recipient & Bond</span>
            <span className="font-bold text-[#261642]">
              {payload.recipientName || '—'} · {payload.relationship || '—'}
            </span>
            <div className="text-[11px] text-[#523c78]">
              {payload.purpose || '—'} · {payload.occasion || '—'}
            </div>
          </div>

          <div>
            <span className="block text-[10px] font-semibold uppercase text-[#6b5392]">Background, Format & Audio</span>
            <span className="font-bold text-[#261642]">
              {payload.format === 'auto' ? 'Auto (9:16)' : payload.format} ·{' '}
              {payload.quality === 'auto' ? 'Auto HD' : payload.quality} · {durSeconds}s
            </span>
            <div className="text-[11px] text-[#523c78]">
              Bg: {payload.optional.backgroundConfig?.mode === 'custom_image' && payload.optional.backgroundConfig.fileName
                ? payload.optional.backgroundConfig.fileName
                : 'AI Auto'} · Music:{' '}
              {payload.optional.musicConfig?.mode === 'custom_upload' && payload.optional.musicConfig.fileName
                ? payload.optional.musicConfig.fileName
                : !payload.musicTrack || payload.musicTrack === 'auto'
                  ? 'AI Auto Score'
                  : t.musicTracks[payload.musicTrack]}
            </div>
          </div>

          <div>
            <span className="block text-[10px] font-semibold uppercase text-[#6b5392]">Original Message Integrity</span>
            <span className="inline-flex items-center gap-1 font-mono font-bold text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{messageSha256 ? messageSha256.slice(0, 12) : 'Verified'}</span>
            </span>
            <div>
              <button
                type="button"
                onClick={() => onJumpToStep(5)}
                className="mt-1 text-[11px] font-semibold text-violet-700 underline hover:text-violet-900"
              >
                Back to Preview
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Mandatory Share Password & Generate Launch Card */}
      <section className="rounded-3xl border border-violet-400/80 bg-gradient-to-br from-violet-100/95 via-purple-50/95 to-white p-5 shadow-xl shadow-violet-900/10 backdrop-blur-xl sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1">
            <div className="mb-2 flex items-center gap-2">
              <Lock className="h-4 w-4 text-violet-700" />
              <h3 className="text-base font-semibold text-[#261642]">
                {uiLanguage === 'ta'
                  ? 'பகிர்வு கடவுச்சொல் & பாதுகாப்பு பூட்டு *'
                  : 'Recipient Share Password & Privacy Lock *'}
              </h3>
            </div>
            <p className="mb-3 text-xs text-[#6b5392]">{t.create.sharePasswordHint}</p>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={sharePassword}
                  onChange={(e) => onChangeSharePassword(e.target.value)}
                  minLength={4}
                  placeholder={`${t.create.sharePasswordLabel} (e.g., moon-bloom)`}
                  aria-invalid={pwInvalid}
                  className={`w-full rounded-xl border bg-white py-2.5 pl-4 pr-10 text-sm text-[#261642] placeholder-[#8a75ad] focus:outline-none ${
                    pwInvalid
                      ? 'border-rose-500 ring-2 ring-rose-500/20 focus:border-rose-600'
                      : 'border-violet-400/80 focus:border-violet-600'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b5392] hover:text-[#261642]"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onGeneratePassphrase();
                  setShowPw(true);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-violet-400 bg-white px-4 py-2.5 text-xs font-semibold text-violet-900 hover:bg-violet-100"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>{t.create.generateSharePassBtn}</span>
              </button>
            </div>
            {pwInvalid && (
              <p className="mt-1.5 text-xs font-medium text-rose-700">
                Please set a share password with at least 4 characters before creating your video.
              </p>
            )}
          </div>

          <div className="flex flex-col items-stretch sm:items-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#a855f7] px-8 py-4 text-sm font-bold text-white shadow-xl shadow-violet-600/25 transition hover:scale-[1.01] hover:brightness-105 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              <span>{submitting ? t.create.analyzingLabel : t.create.analyzeAndCreateBtn}</span>
            </button>
            <span className="mt-2 inline-flex items-center gap-1 text-[11px] text-[#6b5392]">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
              {isAuthenticated
                ? 'Hashed password-protected share + private My Videos Library'
                : 'Sign-in prompt opens next if you are not signed in yet'}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
