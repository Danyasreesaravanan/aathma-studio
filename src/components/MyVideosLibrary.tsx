import React, { useState } from 'react';
import {
  Play,
  Download,
  Share2,
  Trash2,
  Film,
  Sparkles,
  Lock,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import type { UILanguage, VideoRecordDTO } from '../../shared/types';
import { getI18n } from '../../shared/i18n';
import { getHostDownloadUrl, getHostThumbUrl, removeVideoFromLibrary } from '../api/client';

interface MyVideosLibraryProps {
  videos: VideoRecordDTO[];
  loading: boolean;
  uiLanguage: UILanguage;
  onOpenWorkspace: (video: VideoRecordDTO) => void;
  onOpenShare: (video: VideoRecordDTO) => void;
  onRemovedFromLibrary: (videoId: string) => void;
  onCreateFirst: () => void;
}

export const MyVideosLibrary: React.FC<MyVideosLibraryProps> = ({
  videos,
  loading,
  uiLanguage,
  onOpenWorkspace,
  onOpenShare,
  onRemovedFromLibrary,
  onCreateFirst,
}) => {
  const t = getI18n(uiLanguage);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleConfirmRemove = async (videoId: string) => {
    setError(null);
    setRemovingId(videoId);
    try {
      await removeVideoFromLibrary(videoId);
      setConfirmRemoveId(null);
      setNotice(t.library.removedNotice);
      onRemovedFromLibrary(videoId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove from library');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">{t.library.title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-stone-400">{t.library.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onCreateFirst}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-300 via-amber-500 to-rose-500 px-4 py-2 text-xs font-bold text-stone-950 shadow-lg transition hover:brightness-105"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>{t.nav.create}</span>
        </button>
      </div>

      {notice && (
        <div className="mb-5 flex items-center gap-2 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-3xl border border-white/10 bg-white/5" />
          ))}
        </div>
      ) : videos.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-[#120f1c] p-10 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-400/10 text-amber-300">
            <Film className="h-7 w-7" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-white">{t.library.emptyTitle}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-stone-400">{t.library.emptyBody}</p>
          <button
            type="button"
            onClick={onCreateFirst}
            className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-500 to-rose-500 px-6 py-3 text-xs font-bold text-stone-950 shadow-lg"
          >
            <Sparkles className="h-4 w-4" />
            <span>{t.library.createFirstBtn}</span>
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((v, idx) => {
            const active = v.activeVersion;
            const thumb = getHostThumbUrl(v.id, active.id);
            const dl = getHostDownloadUrl(v.id, active.id);

            return (
              <div
                key={v.id}
                className="group flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#120f1c] shadow-xl transition hover:border-amber-400/35"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-black">
                  <img
                    src={thumb}
                    alt={v.recipientName}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    {idx === 0 && (
                      <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-bold text-stone-950">
                        {t.library.latestBadge}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px] text-emerald-300 backdrop-blur-sm">
                      <Lock className="h-2.5 w-2.5" />
                      {t.library.shareActiveBadge}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenWorkspace(v)}
                    className="absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100"
                    aria-label={t.library.openWorkspaceBtn}
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-400 text-stone-950 shadow-xl">
                      <Play className="ml-0.5 h-5 w-5" />
                    </div>
                  </button>

                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-xs text-white">
                    <div>
                      <div className="font-display text-lg font-bold leading-tight">{v.recipientName}</div>
                      <div className="text-[11px] text-stone-300">
                        {v.relationship} · {v.occasion}
                      </div>
                    </div>
                    <span className="rounded-lg bg-black/60 px-2 py-0.5 font-mono text-[10px] text-stone-200">
                      {active.durationSeconds}s · {active.settings.format}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <p className="line-clamp-2 text-xs leading-relaxed text-stone-300">{v.originalMessage}</p>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-stone-500">
                      <span>{new Date(v.createdAt).toLocaleDateString()}</span>
                      <span>
                        {v.versions.length} {t.library.versionsCount}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-3">
                    <button
                      type="button"
                      onClick={() => onOpenWorkspace(v)}
                      className="flex-1 rounded-xl bg-white/10 py-2 text-xs font-medium text-white transition hover:bg-white/20"
                    >
                      {t.library.openWorkspaceBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenShare(v)}
                      title={t.library.shareBtn}
                      className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-2 text-amber-200 transition hover:bg-amber-400/20"
                    >
                      <Share2 className="h-4 w-4" />
                    </button>
                    <a
                      href={dl}
                      title={t.library.downloadBtn}
                      className="rounded-xl border border-white/15 bg-white/5 p-2 text-stone-200 transition hover:bg-white/15"
                    >
                      <Download className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveId(v.id)}
                      title={t.library.removeFromLibraryBtn}
                      className="rounded-xl border border-white/10 bg-white/5 p-2 text-stone-400 transition hover:border-rose-400/40 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirm Removal Modal (explicitly reassures shared link stays active!) */}
      {confirmRemoveId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#12101c] p-6 shadow-2xl">
            <h3 className="font-display text-2xl font-bold text-white">{t.library.removeConfirmTitle}</h3>
            <p className="mt-2 text-sm leading-relaxed text-stone-300">{t.library.removeConfirmBody}</p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmRemoveId(null)}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-stone-200 hover:bg-white/10"
              >
                {t.library.cancelBtn}
              </button>
              <button
                type="button"
                disabled={removingId === confirmRemoveId}
                onClick={() => handleConfirmRemove(confirmRemoveId)}
                className="rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-400 disabled:opacity-50"
              >
                {removingId === confirmRemoveId ? '...' : t.library.confirmRemoveBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
