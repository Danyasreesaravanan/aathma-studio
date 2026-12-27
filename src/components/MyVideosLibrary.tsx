import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CopyPlus,
  Download,
  Edit3,
  ExternalLink,
  FileEdit,
  Film,
  Loader2,
  Pencil,
  Play,
  PlusCircle,
  Search,
  Share2,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import type { RenderJobStatus, UILanguage, VideoDraftDTO, VideoRecordDTO } from '../../shared/types';
import { getI18n } from '../../shared/i18n';
import {
  deleteDraft,
  deleteVideoPermanently,
  getHostDownloadUrl,
  getHostThumbUrl,
  removeVideoFromLibrary,
} from '../api/client';

type LibraryCategory = 'all' | 'drafts' | 'processing' | 'completed' | 'failed' | 'shared';
type LibrarySort = 'newest' | 'oldest' | 'title';

interface MyVideosLibraryProps {
  videos: VideoRecordDTO[];
  drafts: VideoDraftDTO[];
  activeJobs?: RenderJobStatus[];
  loading: boolean;
  uiLanguage: UILanguage;
  onOpenWorkspace: (video: VideoRecordDTO) => void;
  onOpenShare: (video: VideoRecordDTO) => void;
  onRemovedFromLibrary: (videoId: string) => void;
  onPermanentDeleted: (videoId: string) => void;
  onRenameVideo: (videoId: string, newTitle: string) => Promise<void>;
  onDuplicateToWizard: (videoId: string) => Promise<void>;
  onEditVideoSettings: (video: VideoRecordDTO) => void;
  onResumeDraft: (draft: VideoDraftDTO) => void;
  onDraftDeleted: (draftId: string) => void;
  onResumeActiveJob?: (jobId: string) => void;
  onCreateFirst: () => void;
}

export const MyVideosLibrary: React.FC<MyVideosLibraryProps> = ({
  videos,
  drafts,
  activeJobs = [],
  loading,
  uiLanguage,
  onOpenWorkspace,
  onOpenShare,
  onRemovedFromLibrary,
  onPermanentDeleted,
  onRenameVideo,
  onDuplicateToWizard,
  onEditVideoSettings,
  onResumeDraft,
  onDraftDeleted,
  onResumeActiveJob,
  onCreateFirst,
}) => {
  const t = getI18n(uiLanguage);
  const [category, setCategory] = useState<LibraryCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<LibrarySort>('newest');

  const [editingTitleId, setEditingTitleId] = useState<string | null>(null);
  const [titleInput, setTitleInput] = useState('');
  const [confirmHideVideo, setConfirmHideVideo] = useState<VideoRecordDTO | null>(null);
  const [confirmDeleteVideo, setConfirmDeleteVideo] = useState<VideoRecordDTO | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleConfirmHide = async () => {
    if (!confirmHideVideo) return;
    setBusyId(confirmHideVideo.id);
    try {
      await removeVideoFromLibrary(confirmHideVideo.id);
      onRemovedFromLibrary(confirmHideVideo.id);
      setConfirmHideVideo(null);
      setToastMessage(t.library.removedNotice);
      setTimeout(() => setToastMessage(null), 5000);
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmPermanentDelete = async () => {
    if (!confirmDeleteVideo) return;
    setBusyId(confirmDeleteVideo.id);
    try {
      await deleteVideoPermanently(confirmDeleteVideo.id);
      onPermanentDeleted(confirmDeleteVideo.id);
      setConfirmDeleteVideo(null);
      setToastMessage('Video permanently deleted along with its shared link and files.');
      setTimeout(() => setToastMessage(null), 5000);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveRename = async (videoId: string) => {
    const trimmed = titleInput.trim();
    if (!trimmed) {
      setEditingTitleId(null);
      return;
    }
    setBusyId(videoId);
    try {
      await onRenameVideo(videoId, trimmed);
      setEditingTitleId(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteDraft = async (draftId: string) => {
    setBusyId(draftId);
    try {
      await deleteDraft(draftId);
      onDraftDeleted(draftId);
    } finally {
      setBusyId(null);
    }
  };

  const getVideoState = (v: VideoRecordDTO): 'processing' | 'completed' | 'failed' => {
    if (v.latestJobStatus === 'failed' && !v.activeVersion) return 'failed';
    if (
      v.latestJobStatus &&
      v.latestJobStatus !== 'completed' &&
      v.latestJobStatus !== 'failed' &&
      !v.activeVersion
    ) {
      return 'processing';
    }
    if (
      v.latestJobStatus &&
      v.latestJobStatus !== 'completed' &&
      v.latestJobStatus !== 'failed'
    ) {
      return 'processing';
    }
    if (v.latestJobStatus === 'failed') return 'failed';
    return 'completed';
  };

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = videos.filter((v) => {
      if (!v.inHostLibrary && category === 'all') return false;
      const st = getVideoState(v);
      if (category === 'processing' && st !== 'processing') return false;
      if (category === 'completed' && (!v.activeVersion || st === 'failed')) return false;
      if (category === 'failed' && st !== 'failed') return false;
      if (category === 'shared' && (!v.shareActive || !v.activeVersion)) return false;

      if (!q) return true;
      return (
        (v.title || '').toLowerCase().includes(q) ||
        v.recipientName.toLowerCase().includes(q) ||
        v.relationship.toLowerCase().includes(q) ||
        v.occasion.toLowerCase().includes(q) ||
        v.originalMessage.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (sortOrder === 'oldest') {
      sorted.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
    } else if (sortOrder === 'title') {
      sorted.sort((a, b) =>
        (a.title || a.recipientName).localeCompare(b.title || b.recipientName),
      );
    } else {
      sorted.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    }
    return sorted;
  }, [videos, category, searchQuery, sortOrder]);

  const filteredDrafts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = drafts.filter((d) => {
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        (d.input.recipientName || '').toLowerCase().includes(q) ||
        (d.input.originalMessage || '').toLowerCase().includes(q)
      );
    });
    return list;
  }, [drafts, searchQuery]);

  const counts = useMemo(() => {
    let processing = 0;
    let completed = 0;
    let failed = 0;
    let shared = 0;
    let visibleAll = 0;
    for (const v of videos) {
      if (v.inHostLibrary) visibleAll++;
      const st = getVideoState(v);
      if (st === 'processing') processing++;
      if (v.activeVersion && st !== 'failed') completed++;
      if (st === 'failed') failed++;
      if (v.shareActive && v.activeVersion) shared++;
    }
    return {
      all: visibleAll,
      drafts: drafts.length,
      processing,
      completed,
      failed,
      shared,
    };
  }, [videos, drafts]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-violet-300/60 bg-gradient-to-r from-[#2e1065] via-[#4c1d95] to-[#6d28d9] p-5 text-white shadow-xl shadow-violet-900/20 sm:p-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">{t.library.title}</h1>
          <p className="mt-1 text-xs text-violet-100/90">{t.library.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onCreateFirst}
          className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200/40 bg-white/15 px-4 py-2.5 text-xs font-bold text-white shadow-lg backdrop-blur-md transition hover:bg-white/25"
        >
          <PlusCircle className="h-4 w-4" />
          <span>{t.nav.create}</span>
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div className="mb-4 flex flex-wrap gap-1.5">
        {(
          [
            { id: 'all', label: `All Videos (${counts.all})` },
            { id: 'drafts', label: `Drafts (${counts.drafts})` },
            { id: 'processing', label: `Processing (${counts.processing})` },
            { id: 'completed', label: `Completed (${counts.completed})` },
            { id: 'failed', label: `Failed (${counts.failed})` },
            { id: 'shared', label: `Shared (${counts.shared})` },
          ] as Array<{ id: LibraryCategory; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCategory(tab.id)}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              category === tab.id
                ? 'border-violet-600 bg-violet-700 text-white shadow-sm'
                : 'border-violet-300/80 bg-white/80 text-[#3f2964] hover:bg-violet-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search & Sort Controls */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7e67a5]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, recipient, occasion, or message..."
            className="w-full rounded-xl border border-violet-300/80 bg-white/90 py-2 pl-10 pr-4 text-xs text-[#261642] placeholder-[#8a75ad] focus:border-violet-600 focus:outline-none"
          />
        </div>
        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as LibrarySort)}
          className="rounded-xl border border-violet-300/80 bg-white/90 px-3.5 py-2 text-xs font-medium text-[#261642]"
        >
          <option value="newest">Sort: Newest First</option>
          <option value="oldest">Sort: Oldest First</option>
          <option value="title">Sort: Title A–Z</option>
        </select>
      </div>

      {toastMessage && (
        <div className="mb-6 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          {toastMessage}
        </div>
      )}

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 animate-pulse rounded-3xl border border-violet-200 bg-white/75" />
          ))}
        </div>
      ) : category === 'drafts' ? (
        filteredDrafts.length === 0 ? (
          <div className="rounded-3xl border border-violet-300/75 bg-white/80 p-10 text-center">
            <FileEdit className="mx-auto mb-3 h-10 w-10 text-violet-600" />
            <h2 className="font-display text-xl font-bold text-[#261642]">No Saved Drafts</h2>
            <p className="mt-1 text-xs text-[#6b5392]">
              Any work started in the 7-step Creation Wizard is automatically saved here.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDrafts.map((draft) => (
              <div
                key={draft.id}
                className="flex flex-col justify-between rounded-3xl border border-violet-300/75 bg-white/90 p-5 shadow-md"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                      Draft · Step {draft.stepIndex + 1}/7
                    </span>
                    <span className="text-[10px] text-[#7e67a5]">
                      {new Date(draft.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#261642]">
                    {draft.title || draft.input.recipientName || 'Untitled Draft'}
                  </h3>
                  <p className="mt-1 text-xs text-[#6b5392]">
                    For {draft.input.recipientName || '—'} · {draft.input.occasion || '—'}
                  </p>
                  <p className="mt-3 line-clamp-3 rounded-xl border border-violet-200 bg-violet-50/70 p-2.5 text-xs text-[#3f2964]">
                    “{draft.input.originalMessage || '(Empty message)'}”
                  </p>
                </div>
                <div className="mt-4 flex gap-2 border-t border-violet-100 pt-3">
                  <button
                    type="button"
                    onClick={() => onResumeDraft(draft)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-violet-700 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-800"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Continue Editing</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyId === draft.id}
                    onClick={() => void handleDeleteDraft(draft.id)}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-100"
                    title="Delete draft"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : filteredVideos.length === 0 ? (
        <div className="rounded-3xl border border-violet-300/75 bg-white/80 p-12 text-center shadow-xl backdrop-blur-xl">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
            <Video className="h-8 w-8" />
          </div>
          <h2 className="font-display text-2xl font-bold text-[#261642]">
            {videos.length === 0 ? t.library.emptyTitle : 'No Matching Videos in This View'}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#6b5392]">
            {videos.length === 0 ? t.library.emptyBody : 'Try another category tab or search keyword.'}
          </p>
          <button
            type="button"
            onClick={onCreateFirst}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#a855f7] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-violet-500/25"
          >
            <PlusCircle className="h-4 w-4" />
            <span>{t.library.createFirstBtn}</span>
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredVideos.map((v, idx) => {
            const active = v.activeVersion;
            const thumb = active ? getHostThumbUrl(v.id, active.id) : '';
            const dl = active ? getHostDownloadUrl(v.id, active.id) : '';
            const state = getVideoState(v);
            const matchingActiveJob = activeJobs.find((j) => j.videoId === v.id);
            const isRenaming = editingTitleId === v.id;

            return (
              <div
                key={v.id}
                className="group flex flex-col overflow-hidden rounded-3xl border border-violet-300/70 bg-white/90 shadow-lg shadow-violet-900/5 transition hover:border-violet-400"
              >
                {/* Visual Preview Thumbnail */}
                <div
                  onClick={() => {
                    if (matchingActiveJob && onResumeActiveJob) {
                      onResumeActiveJob(matchingActiveJob.jobId);
                    } else if (active) {
                      onOpenWorkspace(v);
                    } else {
                      onEditVideoSettings(v);
                    }
                  }}
                  className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden bg-[#1e1036]"
                >
                  {active ? (
                    <img
                      src={thumb}
                      alt={v.title || v.recipientName}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-violet-100">
                      {state === 'processing' ? (
                        <>
                          <Loader2 className="mb-2 h-8 w-8 animate-spin text-violet-300" />
                          <span className="text-xs font-semibold">
                            {v.latestJobStatus || 'Rendering in progress…'}
                          </span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="mb-2 h-8 w-8 text-rose-300" />
                          <span className="text-xs font-semibold text-rose-200">Generation Failed</span>
                        </>
                      )}
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#190d2e]/90 via-transparent to-transparent" />

                  {/* Badges */}
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    {idx === 0 && sortOrder === 'newest' && category === 'all' && (
                      <span className="rounded-full bg-violet-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow">
                        {t.library.latestBadge}
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold capitalize ${
                        state === 'completed'
                          ? 'bg-emerald-600 text-white'
                          : state === 'processing'
                            ? 'bg-amber-500 text-white'
                            : 'bg-rose-600 text-white'
                      }`}
                    >
                      {state}
                    </span>
                    {v.shareActive ? (
                      <span className="rounded-full border border-emerald-400/50 bg-[#190d2e]/80 px-2 py-0.5 text-[10px] text-emerald-200">
                        Share On · {v.shareAccessCount || 0} views
                      </span>
                    ) : (
                      <span className="rounded-full border border-rose-400/40 bg-[#190d2e]/80 px-2 py-0.5 text-[10px] text-rose-200">
                        Share Revoked
                      </span>
                    )}
                  </div>

                  {/* Center Play Overlay */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-600/95 text-white shadow-xl">
                      <Play className="ml-0.5 h-5 w-5 fill-white" />
                    </span>
                  </div>

                  <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between text-white">
                    <div>
                      <p className="font-display text-base font-bold leading-tight">
                        {v.title || v.recipientName}
                      </p>
                      <p className="text-[11px] text-violet-200">
                        {v.recipientName} · {v.relationship}
                      </p>
                    </div>
                    <span className="rounded-lg bg-[#190d2e]/75 px-2 py-0.5 font-mono text-[10px] text-violet-100">
                      {active ? `${active.durationSeconds}s · ${active.settings.format}` : v.latestJobStatus || 'Draft'}
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    {/* Inline Rename Controls */}
                    {isRenaming ? (
                      <div className="mb-2 flex items-center gap-1">
                        <input
                          type="text"
                          value={titleInput}
                          onChange={(e) => setTitleInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') void handleSaveRename(v.id);
                            if (e.key === 'Escape') setEditingTitleId(null);
                          }}
                          className="w-full rounded-lg border border-violet-400 px-2.5 py-1 text-xs text-[#261642]"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => void handleSaveRename(v.id)}
                          className="rounded-lg bg-emerald-600 p-1.5 text-white"
                        >
                          <Check className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTitleId(null)}
                          className="rounded-lg border border-violet-200 p-1.5 text-[#4c3770]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] text-[#7e67a5]">
                        <span>
                          {new Date(v.createdAt).toLocaleDateString()} · {v.versions.length}{' '}
                          {t.library.versionsCount}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTitleId(v.id);
                            setTitleInput(v.title || v.recipientName);
                          }}
                          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-violet-700 hover:bg-violet-50"
                          title="Rename title"
                        >
                          <Pencil className="h-2.5 w-2.5" />
                          <span>Rename</span>
                        </button>
                      </div>
                    )}

                    <p className="line-clamp-2 rounded-xl border border-violet-200/80 bg-[#f6f0fe]/90 p-2.5 text-xs leading-relaxed text-[#3f2964]">
                      “{v.originalMessage}”
                    </p>
                    {v.latestJobError && (
                      <p className="mt-1.5 text-[11px] text-rose-700">{v.latestJobError}</p>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-1.5 border-t border-violet-200/70 pt-3">
                    {active ? (
                      <button
                        type="button"
                        onClick={() => onOpenWorkspace(v)}
                        className="inline-flex items-center gap-1 rounded-xl bg-violet-100 px-3 py-1.5 text-xs font-medium text-violet-900 hover:bg-violet-200"
                      >
                        <Film className="h-3.5 w-3.5" />
                        <span>{t.library.openWorkspaceBtn}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onEditVideoSettings(v)}
                        className="inline-flex items-center gap-1 rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-medium text-amber-950 hover:bg-amber-200"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Edit & Retry</span>
                      </button>
                    )}

                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditVideoSettings(v)}
                        className="rounded-lg border border-violet-300 bg-white px-2 py-1.5 text-[11px] font-medium text-violet-900 hover:bg-violet-50"
                        title="Open settings in Wizard"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDuplicateToWizard(v.id)}
                        className="rounded-lg border border-violet-300 bg-white p-1.5 text-violet-700 hover:bg-violet-50"
                        title="Duplicate to new draft"
                      >
                        <CopyPlus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenShare(v)}
                        title={t.library.shareBtn}
                        className="rounded-lg border border-violet-300 bg-violet-50 p-1.5 text-violet-700 hover:bg-violet-100"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                      </button>
                      {active && (
                        <a
                          href={dl}
                          title={t.library.downloadBtn}
                          className="rounded-lg border border-violet-300 bg-white p-1.5 text-[#3f2964] hover:bg-violet-50"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {v.inHostLibrary && (
                        <button
                          type="button"
                          onClick={() => setConfirmHideVideo(v)}
                          title="Hide from Library (keep shared URL active)"
                          className="rounded-lg border border-amber-300 bg-amber-50 p-1.5 text-amber-800 hover:bg-amber-100"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteVideo(v)}
                        title="Permanently Delete Video"
                        className="rounded-lg border border-rose-300/70 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Modal 1: Hide from Library ONLY (Preserves Share URL) */}
      {confirmHideVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e1036]/60 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-3xl border border-violet-300 bg-white p-6 shadow-2xl">
            <h3 className="font-display text-xl font-bold text-[#261642]">{t.library.removeConfirmTitle}</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#543d78]">
              {t.library.removeConfirmBody}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmHideVideo(null)}
                className="rounded-xl border border-violet-300 bg-white px-4 py-2 text-xs font-medium text-[#261642]"
              >
                {t.library.cancelBtn}
              </button>
              <button
                type="button"
                disabled={busyId === confirmHideVideo.id}
                onClick={() => void handleConfirmHide()}
                className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-500 disabled:opacity-60"
              >
                {busyId === confirmHideVideo.id ? '...' : t.library.confirmRemoveBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal 2: Permanent Delete (Erases video, versions & shared URL) */}
      {confirmDeleteVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e1036]/65 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-3xl border border-rose-300 bg-white p-6 shadow-2xl">
            <div className="mb-2 flex items-center gap-2 text-rose-700">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="font-display text-xl font-bold">Permanently Delete Video?</h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#543d78]">
              This will permanently erase <strong>{confirmDeleteVideo.title || confirmDeleteVideo.recipientName}</strong>, all rendered versions, and revoke its recipient share link forever.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteVideo(null)}
                className="rounded-xl border border-violet-300 bg-white px-4 py-2 text-xs font-medium text-[#261642]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === confirmDeleteVideo.id}
                onClick={() => void handleConfirmPermanentDelete()}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-60"
              >
                {busyId === confirmDeleteVideo.id ? 'Deleting…' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
