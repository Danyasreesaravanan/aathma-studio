import React, { useCallback, useEffect, useState } from 'react';
import type {
  SystemCapabilities,
  UILanguage,
  VideoInputPayload,
  VideoRecordDTO,
} from '../shared/types';
import {
  getCapabilities,
  getHostMe,
  getHostVideo,
  listHostLibrary,
  logoutHost,
  prepareClientVideo,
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
  const [libraryLoading, setLibraryLoading] = useState(false);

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
      const res = await listHostLibrary();
      setLibraryVideos(res.videos);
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
    setActiveVideo(null);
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
    setResetSignal((n) => n + 1);
    setView('create');
  };

  const handleRemovedFromLibrary = (videoId: string) => {
    setLibraryVideos((prev) => prev.filter((v) => v.id !== videoId));
    if (activeVideo?.id === videoId) {
      setActiveVideo(null);
    }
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
        onOpenTransparency={() => setTransparencyOpen(true)}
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

      {view === 'create' && (
        <CreateStudio
          uiLanguage={uiLanguage}
          capabilities={capabilities}
          isAuthenticated={Boolean(hostUser)}
          onRequireAuth={() => setAuthModalOpen(true)}
          onSubmitGeneration={handleStartGeneration}
          resetSignal={resetSignal}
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
          loading={libraryLoading}
          uiLanguage={uiLanguage}
          onOpenWorkspace={(v) => {
            setActiveVideo(v);
            setView('workspace');
          }}
          onOpenShare={(v) => setShareModalVideo(v)}
          onRemovedFromLibrary={handleRemovedFromLibrary}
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
