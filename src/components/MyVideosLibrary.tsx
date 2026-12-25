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
          <h1 className="font-display text-3xl font-bold text-[#261642]">{t.library.title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-[#5d4684]">{t.library.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onCreateFirst}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#a855f7] px-4 py-2 text-xs font-bold text-white shadow-lg shadow-violet-500/25 transition hover:brightness-105"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>{t.nav.create}</span>
        </button>
      </div>

      {notice && (
        <div className="mb-5 flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="mb-5 flex items-center gap-2 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-3xl border border-violet-200 bg-white/50" />
          ))}
        </div>
      ) : videos.length === 0 ? (
        <div className="rounded-3xl border border-violet-300/70 bg-white/80 p-10 text-center shadow-xl shadow-violet-900/10 backdrop-blur-xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 ring-1 ring-violet-300">
            <Film className="h-7 w-7" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#261642]">{t.library.emptyTitle}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#5d4684]">{t.library.emptyBody}</p>
          <button
            type="button"
            onClick={onCreateFirst}
            className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#a855f7] px-6 py-3 text-xs font-bold text-white shadow-lg shadow-violet-500/25 transition hover:brightness-105"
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
                className="group flex flex-col overflow-hidden rounded-3xl border border-violet-300/70 bg-white/80 shadow-xl shadow-violet-900/10 backdrop-blur-xl transition hover:border-violet-500"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-[#1e1233]">
                  <img
                    src={thumb}
                    alt={v.recipientName}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#190d2e]/85 via-[#190d2e]/20 to-transparent" />

                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    {idx === 0 && (
                      <span className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 px-2.5 py-0.5 text-[10px] font-bold text-white">
                        {t.library.latestBadge}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#190d2e]/70 px-2.5 py-0.5 text-[10px] text-emerald-200 backdrop-blur-sm">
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
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-600 text-white shadow-xl">
                      <Play className="ml-0.5 h-5 w-5" />
                    </div>
                  </button>

                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-xs text-white">
                    <div>
                      <div className="font-display text-lg font-bold leading-tight">{v.recipientName}</div>
                      <div className="text-[11px] text-violet-100">
                        {v.relationship} · {v.occasion}
                      </div>
                    </div>
                    <span className="rounded-lg bg-[#190d2e]/70 px-2 py-0.5 font-mono text-[10px] text-violet-100">
                      {active.durationSeconds}s · {active.settings.format}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <p className="line-clamp-2 text-xs leading-relaxed text-[#3a2561]">{v.originalMessage}</p>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-[#755e9e]">
                      <span>{new Date(v.createdAt).toLocaleDateString()}</span>
                      <span>
                        {v.versions.length} {t.library.versionsCount}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 border-t border-violet-200 pt-3">
                    <button
                      type="button"
                      onClick={() => onOpenWorkspace(v)}
                      className="flex-1 rounded-xl bg-violet-600 py-2 text-xs font-medium text-white transition hover:bg-violet-700"
                    >
                      {t.library.openWorkspaceBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenShare(v)}
                      title={t.library.shareBtn}
                      className="rounded-xl border border-violet-300 bg-violet-100 p-2 text-violet-800 transition hover:bg-violet-200"
                    >
                      <Share2 className="h-4 w-4" />
                    </button>
                    <a
                      href={dl}
                      title={t.library.downloadBtn}
                      className="rounded-xl border border-violet-200 bg-white p-2 text-[#432c68] transition hover:bg-violet-50"
                    >
                      <Download className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveId(v.id)}
                      title={t.library.removeFromLibraryBtn}
                      className="rounded-xl border border-violet-200 bg-white p-2 text-[#755e9e] transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#23143c]/45 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-3xl border border-violet-300 bg-[#faf6ff] p-6 text-[#261642] shadow-2xl">
            <h3 className="font-display text-2xl font-bold text-[#261642]">{t.library.removeConfirmTitle}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#523c78]">{t.library.removeConfirmBody}</p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmRemoveId(null)}
                className="rounded-xl border border-violet-300 bg-white px-4 py-2 text-xs font-medium text-[#432c68] hover:bg-violet-50"
              >
                {t.library.cancelBtn}
              </button>
              <button
                type="button"
                disabled={removingId === confirmRemoveId}
                onClick={() => handleConfirmRemove(confirmRemoveId)}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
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
