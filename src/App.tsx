import React, { useCallback, useEffect, useState } from 'react';
import type {
  RenderJobStatus,
  SystemCapabilities,
  UILanguage,
  VideoDraftDTO,
  VideoInputPayload,
  VideoRecordDTO,
} from '../shared/types';
import {
  duplicateVideoToDraft,
  getActiveJobs,
  getCapabilities,
  getHostMe,
  getHostVideo,
  listDrafts,
  listHostLibraryAll,
  logoutHost,
  prepareClientVideo,
  renameVideoTitle,
  startVideoGeneration,
  type HostUser,
  type PreparedClientRenderPlan,
} from './api/client';
import { isBrowserWebCodecsAvailable } from './utils/clientVideoRenderer';
import type { BeforeInstallPromptEvent } from './utils/pwa';
import { Navbar } from './components/Navbar';
import { AuthGateModal } from './components/AuthGateModal';
import { CreateStudio } from './components/CreateStudio';
import { GenerationView } from './components/GenerationView';
import { VideoWorkspace } from './components/VideoWorkspace';
import { MyVideosLibrary } from './components/MyVideosLibrary';
import { ShareModal } from './components/ShareModal';
import { TransparencyModal } from './components/TransparencyModal';
import { RecipientExperience } from './components/RecipientExperience';
import { VioletFloralBackdrop } from './components/VioletFloralBackdrop';

function extractShareSlugFromPath(): string | null {
  const match = window.location.pathname.match(/^\/v\/([^/]+)\/?$/);
  return match ? decodeURIComponent(match[1]) : null;
}

export const App: React.FC = () => {
  const shareSlug = extractShareSlugFromPath();
  if (shareSlug) {
    return <RecipientExperience shareSlug={shareSlug} />;
  }

  return <HostStudio />;
};

const HostStudio: React.FC = () => {
  const [uiLanguage, setUiLanguage] = useState<UILanguage>('en');
  const [capabilities, setCapabilities] = useState<SystemCapabilities | null>(null);
  const [hostUser, setHostUser] = useState<HostUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [view, setView] = useState<'create' | 'generating' | 'workspace' | 'library'>('create');
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [activeClientPlan, setActiveClientPlan] = useState<PreparedClientRenderPlan | null>(null);
  const [lastSubmittedPayload, setLastSubmittedPayload] = useState<{
    input: VideoInputPayload;
    sharePassword: string;
  } | null>(null);
  const [activeVideo, setActiveVideo] = useState<VideoRecordDTO | null>(null);
  const [libraryVideos, setLibraryVideos] = useState<VideoRecordDTO[]>([]);
  const [libraryDrafts, setLibraryDrafts] = useState<VideoDraftDTO[]>([]);
  const [activeJobs, setActiveJobs] = useState<RenderJobStatus[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);

  const [initialEditDraft, setInitialEditDraft] = useState<{
    draftId?: string;
    title?: string;
    stepIndex?: number;
    input: VideoInputPayload;
  } | null>(null);

  // Ephemeral session map so host can immediately copy share password without server plaintext storage
  const [sessionPasswords, setSessionPasswords] = useState<Record<string, string>>({});
  const [shareModalVideo, setShareModalVideo] = useState<VideoRecordDTO | null>(null);
  const [transparencyOpen, setTransparencyOpen] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  // PWA install prompt
  const [installPromptEvent, setInstallPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const refreshLibrary = useCallback(async () => {
    setLibraryLoading(true);
    try {
      const [libRes, draftsRes, jobsRes] = await Promise.all([
        listHostLibraryAll(),
        listDrafts().catch(() => ({ drafts: [] })),
        getActiveJobs().catch(() => ({ jobs: [] })),
      ]);
      setLibraryVideos(libRes.videos);
      setLibraryDrafts(draftsRes.drafts);
      setActiveJobs(jobsRes.jobs);
    } catch {
      // ignore if unauthenticated
    } finally {
      setLibraryLoading(false);
    }
  }, []);

  useEffect(() => {
    getCapabilities().then(setCapabilities).catch(() => undefined);
    getHostMe()
      .then((res) => {
        setHostUser(res.user);
        if (res.user) {
          refreshLibrary();
        }
      })
      .catch(() => undefined)
      .finally(() => setAuthChecked(true));
  }, [refreshLibrary]);

  const handleInstallPwa = async () => {
    if (!installPromptEvent) return;
    await installPromptEvent.prompt();
    setInstallPromptEvent(null);
  };

  const handleAuthenticated = (user: HostUser) => {
    setHostUser(user);
    setAuthModalOpen(false);
    refreshLibrary();
  };

  const handleLogout = async () => {
    await logoutHost();
    setHostUser(null);
    setLibraryVideos([]);
    setLibraryDrafts([]);
    setActiveJobs([]);
    setActiveVideo(null);
    setInitialEditDraft(null);
    setView('create');
  };

  const handleStartGeneration = async (input: VideoInputPayload, sharePassword: string) => {
    setLastSubmittedPayload({ input, sharePassword });
    if (isBrowserWebCodecsAvailable()) {
      const plan = await prepareClientVideo({ input, sharePassword });
      setSessionPasswords((prev) => ({ ...prev, [plan.videoId]: sharePassword }));
      setActiveClientPlan(plan);
      setActiveJobId(null);
      setView('generating');
    } else {
      const res = await startVideoGeneration({ input, sharePassword });
      setSessionPasswords((prev) => ({ ...prev, [res.videoId]: sharePassword }));
      setActiveJobId(res.jobId);
      setActiveClientPlan(null);
      setView('generating');
    }
  };

  const handleRetryLastGeneration = async () => {
    if (!lastSubmittedPayload) {
      setView('create');
      return;
    }
    await handleStartGeneration(lastSubmittedPayload.input, lastSubmittedPayload.sharePassword);
  };

  const handleJobCompleted = useCallback(
    async (videoId: string, committedVideo?: VideoRecordDTO) => {
      if (committedVideo) {
        setActiveVideo(committedVideo);
        setView('workspace');
        refreshLibrary();
        return;
      }
      try {
        const res = await getHostVideo(videoId);
        setActiveVideo(res.video);
        setView('workspace');
        refreshLibrary();
      } catch {
        setView('library');
        refreshLibrary();
      }
    },
    [refreshLibrary]
  );

  const handleTabChange = (tab: 'create' | 'library') => {
    if (tab === 'library') {
      if (!hostUser) {
        setAuthModalOpen(true);
        return;
      }
      refreshLibrary();
      setView('library');
    } else {
      setView('create');
    }
  };

  const handleCreateNewFresh = () => {
    setActiveVideo(null);
    setInitialEditDraft(null);
    setResetSignal((n) => n + 1);
    setView('create');
  };

  const handleRemovedFromLibrary = (videoId: string) => {
    setLibraryVideos((prev) =>
      prev.map((v) => (v.id === videoId ? { ...v, inHostLibrary: false } : v)),
    );
    if (activeVideo?.id === videoId) {
      setActiveVideo(null);
    }
  };

  const handlePermanentDeleted = (videoId: string) => {
    setLibraryVideos((prev) => prev.filter((v) => v.id !== videoId));
    if (activeVideo?.id === videoId) setActiveVideo(null);
    if (shareModalVideo?.id === videoId) setShareModalVideo(null);
  };

  const handleRenameVideo = async (videoId: string, newTitle: string) => {
    await renameVideoTitle(videoId, newTitle);
    setLibraryVideos((prev) =>
      prev.map((v) => (v.id === videoId ? { ...v, title: newTitle } : v)),
    );
    if (activeVideo?.id === videoId) {
      setActiveVideo((prev) => (prev ? { ...prev, title: newTitle } : prev));
    }
  };

  const handleDuplicateToWizard = async (videoId: string) => {
    const res = await duplicateVideoToDraft(videoId);
    setLibraryDrafts((prev) => [res.draft, ...prev]);
    setInitialEditDraft({
      draftId: res.draft.id,
      title: res.draft.title,
      stepIndex: res.draft.stepIndex,
      input: res.draft.input,
    });
    setView('create');
  };

  const handleEditVideoSettings = async (v: VideoRecordDTO) => {
    try {
      const res = await duplicateVideoToDraft(v.id);
      setLibraryDrafts((prev) => [res.draft, ...prev]);
      setInitialEditDraft({
        draftId: res.draft.id,
        title: v.title || v.recipientName,
        stepIndex: 0,
        input: res.draft.input,
      });
    } catch {
      const activeVer = v.activeVersion;
      setInitialEditDraft({
        title: v.title || v.recipientName,
        stepIndex: 0,
        input: {
          originalMessage: v.originalMessage,
          recipientName: v.recipientName,
          relationship: v.relationship,
          relationshipCategory: 'Custom',
          purpose: v.purpose,
          purposeCategory: 'Custom',
          occasion: v.occasion,
          occasionCategory: 'Custom',
          optional: {
            videoTitle: v.title || undefined,
            ...(activeVer
              ? {
                  preferredEnvironment: activeVer.settings.environment,
                  preferredVisualStyle: activeVer.settings.animationStyle,
                  preferredPalette: activeVer.settings.palette,
                  preferredLighting: activeVer.settings.lighting,
                  preferredTypography: activeVer.settings.typography,
                  customCharacterDNA: activeVer.settings.characterDNA,
                  customStoryboardOverride: activeVer.settings.storyboard,
                  backgroundConfig: activeVer.settings.backgroundConfig,
                  musicConfig: activeVer.settings.musicConfig,
                }
              : {}),
          },
          uiLanguage: v.uiLanguage,
          format: activeVer?.settings.format || 'auto',
          quality: activeVer?.settings.quality || 'auto',
          durationSeconds: activeVer?.settings.durationSeconds || 'auto',
          musicTrack: activeVer?.settings.musicTrack || 'auto',
          musicVolume: activeVer?.settings.musicVolume ?? 0.75,
          includeSfx: activeVer?.settings.includeSfx !== false,
        },
      });
    }
    setView('create');
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-gradient-to-br from-[#f4eefe] via-[#eadcfb] to-[#e0cef9] text-[#261642]">
      <VioletFloralBackdrop />
      <div className="relative z-10">
        <Navbar
        uiLanguage={uiLanguage}
        onLanguageChange={setUiLanguage}
        activeTab={view === 'library' ? 'library' : 'create'}
        onTabChange={handleTabChange}
        hostUser={hostUser}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
        canInstallPwa={Boolean(installPromptEvent)}
        onInstallPwa={handleInstallPwa}
      />

      {authChecked && !hostUser && view === 'create' && (
        <div className="mx-auto mt-4 max-w-5xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-300/80 bg-white/75 px-4 py-3 text-xs text-[#37215d] shadow-sm backdrop-blur-md">
            <span>
              Sign in or create a free host account to render videos, manage your My Videos Library, and generate
              private password-protected share links.
            </span>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="rounded-xl bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#a855f7] px-3.5 py-1.5 font-semibold text-white shadow-sm transition hover:brightness-105"
            >
              Sign In / Create Account
            </button>
          </div>
        </div>
      )}

      {activeJobs.length > 0 && view !== 'generating' && (
        <div className="mx-auto mt-4 max-w-5xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-400 bg-violet-100/90 px-4 py-2.5 text-xs text-violet-950 shadow-sm">
            <span>
              <strong>Active Render Job:</strong> {activeJobs[0].stageLabel} ({activeJobs[0].progressPercent}%)
            </span>
            <button
              type="button"
              onClick={() => {
                setActiveJobId(activeJobs[0].jobId);
                setActiveClientPlan(null);
                setView('generating');
              }}
              className="rounded-xl bg-violet-700 px-3 py-1 font-semibold text-white hover:bg-violet-800"
            >
              View Progress
            </button>
          </div>
        </div>
      )}

      {view === 'create' && (
        <CreateStudio
          uiLanguage={uiLanguage}
          capabilities={capabilities}
          isAuthenticated={Boolean(hostUser)}
          onRequireAuth={() => setAuthModalOpen(true)}
          onSubmitGeneration={handleStartGeneration}
          resetSignal={resetSignal}
          initialEditDraft={initialEditDraft}
          onInitialEditConsumed={() => setInitialEditDraft(null)}
        />
      )}

      {view === 'generating' && (activeJobId || activeClientPlan) && (
        <GenerationView
          jobId={activeJobId}
          clientPlan={activeClientPlan}
          uiLanguage={uiLanguage}
          onCompleted={handleJobCompleted}
          onBack={() => setView(activeVideo ? 'workspace' : 'create')}
          onRetry={lastSubmittedPayload ? handleRetryLastGeneration : undefined}
        />
      )}

      {view === 'workspace' && activeVideo && (
        <VideoWorkspace
          video={activeVideo}
          uiLanguage={uiLanguage}
          capabilities={capabilities}
          onVideoUpdated={(updated) => {
            setActiveVideo(updated);
            refreshLibrary();
          }}
          onRegenStarted={({ jobId, clientPlan }) => {
            setActiveJobId(jobId || null);
            setActiveClientPlan(clientPlan || null);
            setView('generating');
          }}
          onOpenShareModal={() => setShareModalVideo(activeVideo)}
          onOpenLibrary={() => handleTabChange('library')}
          onCreateNewFresh={handleCreateNewFresh}
        />
      )}

      {view === 'library' && (
        <MyVideosLibrary
          videos={libraryVideos}
          drafts={libraryDrafts}
          activeJobs={activeJobs}
          loading={libraryLoading}
          uiLanguage={uiLanguage}
          onOpenWorkspace={(v) => {
            setActiveVideo(v);
            setView('workspace');
          }}
          onOpenShare={(v) => setShareModalVideo(v)}
          onRemovedFromLibrary={handleRemovedFromLibrary}
          onPermanentDeleted={handlePermanentDeleted}
          onRenameVideo={handleRenameVideo}
          onDuplicateToWizard={handleDuplicateToWizard}
          onEditVideoSettings={handleEditVideoSettings}
          onResumeDraft={(draft) => {
            setInitialEditDraft({
              draftId: draft.id,
              title: draft.title,
              stepIndex: draft.stepIndex,
              input: draft.input,
            });
            setView('create');
          }}
          onDraftDeleted={(draftId) =>
            setLibraryDrafts((prev) => prev.filter((d) => d.id !== draftId))
          }
          onResumeActiveJob={(jobId) => {
            setActiveJobId(jobId);
            setActiveClientPlan(null);
            setView('generating');
          }}
          onCreateFirst={handleCreateNewFresh}
        />
      )}

      <AuthGateModal
        uiLanguage={uiLanguage}
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

      <ShareModal
        open={Boolean(shareModalVideo)}
        onClose={() => setShareModalVideo(null)}
        video={shareModalVideo}
        knownPlainPassword={shareModalVideo ? sessionPasswords[shareModalVideo.id] || null : null}
        onPasswordUpdated={(newPw) => {
          if (shareModalVideo) {
            setSessionPasswords((prev) => ({ ...prev, [shareModalVideo.id]: newPw }));
          }
        }}
        onVideoUpdated={(updated) => {
          setShareModalVideo(updated);
          setLibraryVideos((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
          if (activeVideo?.id === updated.id) {
            setActiveVideo(updated);
          }
        }}
        uiLanguage={uiLanguage}
        capabilities={capabilities}
        onOpenTransparency={() => setTransparencyOpen(true)}
      />

      <TransparencyModal
        open={transparencyOpen}
        onClose={() => setTransparencyOpen(false)}
        uiLanguage={uiLanguage}
        capabilities={capabilities}
      />
      </div>
    </div>
  );
};
export default App;
