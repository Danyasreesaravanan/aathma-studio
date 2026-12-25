import React from 'react';
import { X, Cpu, HardDrive, Globe, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { SystemCapabilities, UILanguage } from '../../shared/types';
import { getI18n } from '../../shared/i18n';

interface TransparencyModalProps {
  open: boolean;
  onClose: () => void;
  uiLanguage: UILanguage;
  capabilities: SystemCapabilities | null;
}

export const TransparencyModal: React.FC<TransparencyModalProps> = ({
  open,
  onClose,
  uiLanguage,
  capabilities,
}) => {
  if (!open) return null;
  const t = getI18n(uiLanguage);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#23143c]/45 p-4 backdrop-blur-md">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-violet-300 bg-[#faf6ff] p-6 text-[#261642] shadow-2xl sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#261642] sm:text-3xl">
              {t.transparency.title}
            </h2>
            <p className="mt-1 text-sm text-[#6b5392]">{t.transparency.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#6b5392] transition hover:bg-violet-100 hover:text-[#261642]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Zero budget architecture */}
          <section className="rounded-2xl border border-emerald-300 bg-emerald-50/70 p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-emerald-800">
              <Cpu className="h-4 w-4" />
              <span>{t.transparency.zeroBudgetTitle}</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {t.transparency.zeroBudgetItems.map((item) => (
                <div key={item.label} className="rounded-xl border border-violet-200 bg-white/90 p-3.5">
                  <div className="text-xs font-semibold text-violet-800">{item.label}</div>
                  <p className="mt-1 text-xs leading-relaxed text-[#4f3875]">{item.detail}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Runtime Capabilities */}
          {capabilities && (
            <section className="rounded-2xl border border-violet-200 bg-[#f3ebfe]/90 p-5">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-violet-800">
                <HardDrive className="h-4 w-4" />
                <span>{t.transparency.capabilitiesTitle}</span>
              </div>
              <div className="mb-3 grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-violet-200 bg-white p-3">
                  <div className="text-[#755e9e]">Storage Mode</div>
                  <div className="mt-0.5 font-semibold text-[#261642]">
                    {capabilities.storageMode === 's3_remote'
                      ? 'S3-Compatible Remote Object Storage'
                      : 'Local Persistent Disk (/data)'}
                  </div>
                </div>
                <div className="rounded-xl border border-violet-200 bg-white p-3">
                  <div className="text-[#755e9e]">Database Mode</div>
                  <div className="mt-0.5 font-semibold text-[#261642]">
                    {capabilities.databaseMode === 'postgres_remote'
                      ? 'Remote PostgreSQL (DATABASE_URL)'
                      : 'Local SQLite (aathma.db)'}
                  </div>
                </div>
                <div className="rounded-xl border border-violet-200 bg-white p-3">
                  <div className="text-[#755e9e]">Hosting Environment</div>
                  <div className="mt-0.5 font-semibold text-[#261642]">
                    {capabilities.isRemoteHosted ? 'Remote Public Host' : 'Local Device / Private Origin'}
                  </div>
                </div>
                <div className="rounded-xl border border-violet-200 bg-white p-3">
                  <div className="text-[#755e9e]">FFmpeg & Renderer</div>
                  <div className="mt-0.5 font-semibold text-[#261642]">
                    {capabilities.ffmpegAvailable
                      ? capabilities.serverRenderAvailable
                        ? 'Ready (Browser WebCodecs + Server Chromium)'
                        : 'Ready (Browser WebCodecs + Server FFmpeg Muxing)'
                      : 'Unavailable / Missing FFmpeg'}
                  </div>
                </div>
              </div>
              <div className="space-y-1.5">
                {capabilities.supportedQualities.map((q) => (
                  <div key={q.quality} className="flex items-center gap-2 text-xs">
                    {q.available ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-violet-600" />
                    )}
                    <span className="font-semibold uppercase text-[#261642]">{q.quality}:</span>
                    <span className="text-[#4f3875]">{q.note}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Honest Limitations & Long-term Storage Trade-offs */}
          <section className="rounded-2xl border border-violet-300 bg-violet-50/90 p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-violet-800">
              <Globe className="h-4 w-4" />
              <span>{t.transparency.storageHostingTitle}</span>
            </div>
            <ul className="space-y-2.5 text-xs leading-relaxed text-[#4f3875]">
              <li>
                <strong className="text-[#261642]">1. Implemented vs. Unavailable Capabilities (₹0 Budget):</strong>
                <span className="mt-1 block text-[#4f3875]">
                  <strong>Implemented at ₹0:</strong> Creative AI storyboard direction across 18 worlds (sunset, daylight beaches, waterfalls, neon rainy cities, fantasy kingdoms, cozy interiors, stars), morphing transitions, procedural Three.js 3D WebGL &amp; 2D illustrated movie animation, character identity customization, multi-style Tamil/English/Emoji typography, stereo music synthesis, and local WebCodecs / Chromium H.264 MP4 rendering.
                </span>
                <span className="mt-1 block text-[#4f3875]">
                  <strong>Unavailable at ₹0:</strong> Neural photorealistic video diffusion (Sora, Runway, Veo, Kling) and commercial voice actors, which require paid cloud APIs or dedicated 24GB+ GPUs unavailable on ₹0 free tiers.
                </span>
              </li>
              <li>
                <strong className="text-[#261642]">2. Localhost vs. Off-Device Link Availability:</strong> If you run this app
                on your personal laptop (`localhost`), links only work while your laptop is powered on and reachable. For
                recipients to open URLs anytime from anywhere, deploy the included `Dockerfile` to a remote host +
                remote S3-compatible bucket.
              </li>
              <li>
                <strong className="text-[#261642]">3. Realistic ₹0 Free Hosting & Storage Alternatives:</strong>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-[#4f3875]">
                  <li>
                    <strong>Render Free Web Service (512MB RAM, no card) + Neon Postgres (1GB free) + Backblaze B2 (10GB free):</strong>{' '}
                    Recommended ₹0 stack. Browser WebCodecs encodes frames on the user device while Render runs lightweight
                    FFmpeg audio muxing within 512MB RAM. Trade-off: Render sleeps after 15 min idle (wakes in ~50s); Neon
                    auto-suspends after 5 min idle and wakes transparently on query.
                  </li>
                  <li>
                    <strong>Railway Free Plan</strong> ($0, no card): $5/month free resource credit, 1 project, 512MB RAM,
                    0.5GB volume + 10GB S3 bucket. Trade-off: services sleep when idle (wake on request) and pause if the
                    $5 monthly usage allowance runs out.
                  </li>
                  <li>
                    <strong>Hugging Face Docker Spaces Note:</strong> Docker Spaces on Hugging Face currently require a paid PRO
                    account ($9/month), so Render Free is recommended instead for strict ₹0 deployments.
                  </li>
                </ul>
              </li>
              <li>
                <strong className="text-[#261642]">4. No Unconditional Lifetime Guarantee:</strong> While this software never
                sets expiration dates or auto-deletes shared videos, no ₹0 provider guarantees indefinite multi-year
                retention without policy or quota changes. Both host and recipient can download MP4 backups anytime.
              </li>
            </ul>
          </section>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-medium text-white transition hover:bg-violet-700"
          >
            {t.transparency.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
