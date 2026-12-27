import type {
  EmotionAnalysis,
  MessageSegment,
  MusicTrackId,
  RecipientShareMeta,
  RenderJobStatus,
  SceneBeat,
  SceneVisualSettings,
  ShareAccessLogDTO,
  SystemCapabilities,
  UILanguage,
  VideoDraftDTO,
  VideoInputPayload,
  VideoRecordDTO,
} from '../../shared/types';

export interface PreparedClientRenderPlan {
  renderToken: string;
  videoId: string;
  shareSlug: string;
  input: VideoInputPayload;
  analysis: EmotionAnalysis;
  settings: SceneVisualSettings;
  segments: MessageSegment[];
  originalMessageSha256: string;
}

export interface HostUser {
  id: string;
  email: string;
  name: string;
}

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg = (data as { error?: string }).error || `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

export async function getCapabilities(): Promise<SystemCapabilities> {
  return apiFetch<SystemCapabilities>('/api/capabilities');
}

export async function getHostMe(): Promise<{ user: HostUser | null }> {
  return apiFetch<{ user: HostUser | null }>('/api/auth/me');
}

export async function registerHost(payload: {
  email: string;
  name: string;
  password: string;
}): Promise<{ user: HostUser }> {
  return apiFetch<{ user: HostUser }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginHost(payload: { email: string; password: string }): Promise<{ user: HostUser }> {
  return apiFetch<{ user: HostUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function logoutHost(): Promise<void> {
  await apiFetch('/api/auth/logout', { method: 'POST' });
}

export async function analyzeMessage(input: VideoInputPayload): Promise<{
  analysis: EmotionAnalysis;
  segmentsCount: number;
  originalMessageSha256: string;
}> {
  return apiFetch('/api/analyze', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function startVideoGeneration(payload: {
  input: VideoInputPayload;
  sharePassword: string;
}): Promise<{ jobId: string; videoId: string; shareSlug: string }> {
  return apiFetch('/api/videos/generate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function prepareClientVideo(payload: {
  input: VideoInputPayload;
  sharePassword: string;
}): Promise<PreparedClientRenderPlan> {
  return apiFetch<PreparedClientRenderPlan>('/api/videos/prepare-client', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function prepareClientRegen(
  videoId: string,
  payload: {
    mode: 'full' | 'selective';
    settingsPatch?: Partial<SceneVisualSettings>;
    versionLabel?: string;
  }
): Promise<PreparedClientRenderPlan> {
  return apiFetch<PreparedClientRenderPlan>(`/api/videos/${encodeURIComponent(videoId)}/prepare-client-regen`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function uploadClientThumb(renderToken: string, thumbBlob: Blob): Promise<void> {
  const res = await fetch(`/api/client-render/${encodeURIComponent(renderToken)}/thumb`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'image/jpeg' },
    body: thumbBlob,
  });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error((d as { error?: string }).error || 'Failed to upload thumbnail');
  }
}

function encodeUtf8Base64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

export async function commitClientVideo(
  renderToken: string,
  videoBlob: Blob,
  proof: {
    observedSegments: string[];
    observedEndingMessage: string;
    qualityReport?: import('../../shared/types').VideoQualityReport;
  }
): Promise<{ video: VideoRecordDTO }> {
  const res = await fetch(`/api/client-render/${encodeURIComponent(renderToken)}/commit`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'video/mp4',
      'x-integrity-proof': encodeUtf8Base64(JSON.stringify(proof)),
    },
    body: videoBlob,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || 'Failed to commit rendered video');
  }
  return data as { video: VideoRecordDTO };
}

export async function getRenderJobStatus(jobId: string): Promise<RenderJobStatus> {
  return apiFetch<RenderJobStatus>(`/api/jobs/${encodeURIComponent(jobId)}`);
}

export async function regenerateVideo(
  videoId: string,
  payload: {
    mode: 'full' | 'selective';
    settingsPatch?: Partial<SceneVisualSettings>;
    versionLabel?: string;
  }
): Promise<{ jobId: string; videoId: string; versionNumber: number }> {
  return apiFetch(`/api/videos/${encodeURIComponent(videoId)}/regenerate`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function activateVideoVersion(videoId: string, versionId: string): Promise<{ video: VideoRecordDTO }> {
  return apiFetch(`/api/videos/${encodeURIComponent(videoId)}/versions/${encodeURIComponent(versionId)}/activate`, {
    method: 'POST',
  });
}

export async function listHostLibrary(): Promise<{ videos: VideoRecordDTO[] }> {
  return apiFetch('/api/library');
}

export async function getHostVideo(videoId: string): Promise<{ video: VideoRecordDTO }> {
  return apiFetch(`/api/videos/${encodeURIComponent(videoId)}`);
}

export async function removeVideoFromLibrary(videoId: string): Promise<{ ok: boolean; shareStillActive: boolean }> {
  return apiFetch(`/api/videos/${encodeURIComponent(videoId)}/library`, { method: 'DELETE' });
}

export async function updateSharePassword(videoId: string, newPassword: string): Promise<{ ok: boolean }> {
  return apiFetch(`/api/videos/${encodeURIComponent(videoId)}/share-password`, {
    method: 'PATCH',
    body: JSON.stringify({ newPassword }),
  });
}

export async function updateVideoLanguage(videoId: string, uiLanguage: UILanguage): Promise<{ ok: boolean }> {
  return apiFetch(`/api/videos/${encodeURIComponent(videoId)}/language`, {
    method: 'PATCH',
    body: JSON.stringify({ uiLanguage }),
  });
}

export async function getRecipientShareMeta(slug: string): Promise<RecipientShareMeta> {
  return apiFetch(`/api/share/${encodeURIComponent(slug)}/meta`);
}

export async function unlockRecipientShare(slug: string, password: string): Promise<{ ok: boolean }> {
  return apiFetch(`/api/share/${encodeURIComponent(slug)}/unlock`, {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
}

export function getHostStreamUrl(videoId: string, versionId: string): string {
  return `/api/videos/${encodeURIComponent(videoId)}/versions/${encodeURIComponent(versionId)}/stream`;
}

export function getHostThumbUrl(videoId: string, versionId: string): string {
  return `/api/videos/${encodeURIComponent(videoId)}/versions/${encodeURIComponent(versionId)}/thumbnail`;
}

export function getHostDownloadUrl(videoId: string, versionId: string): string {
  return `/api/videos/${encodeURIComponent(videoId)}/versions/${encodeURIComponent(versionId)}/download`;
}

export function getRecipientVideoStreamUrl(slug: string): string {
  return `/api/share/${encodeURIComponent(slug)}/video`;
}

export function getRecipientDownloadUrl(slug: string): string {
  return `/api/share/${encodeURIComponent(slug)}/download`;
}

export function getAudioPreviewUrl(
  track: MusicTrackId,
  volume: number,
  options?: { fadeInSec?: number; fadeOutSec?: number; sfxVolume?: number },
): string {
  const params = new URLSearchParams({
    track,
    volume: String(volume),
  });
  if (options?.fadeInSec !== undefined) params.set('fadeInSec', String(options.fadeInSec));
  if (options?.fadeOutSec !== undefined) params.set('fadeOutSec', String(options.fadeOutSec));
  if (options?.sfxVolume !== undefined) params.set('sfxVolume', String(options.sfxVolume));
  return `/api/audio-preview?${params.toString()}`;
}

export interface UploadedBackgroundAsset {
  assetKey: string;
  previewUrl: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  fileName: string;
}

export interface UploadedMusicAsset {
  assetKey: string;
  previewUrl: string;
  mimeType: string;
  sizeBytes: number;
  durationSeconds: number;
  fileName: string;
}

export function getCustomAssetUrl(assetKey: string): string {
  return `/api/media/asset?key=${encodeURIComponent(assetKey)}`;
}

export async function uploadCustomBackground(file: File): Promise<UploadedBackgroundAsset> {
  const buf = await file.arrayBuffer();
  const res = await fetch('/api/media/upload-background', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
      'x-file-name': encodeURIComponent(file.name || 'background.jpg'),
    },
    body: buf,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Background upload failed (${res.status})`);
  }
  return data as UploadedBackgroundAsset;
}

export async function uploadCustomMusic(file: File): Promise<UploadedMusicAsset> {
  const buf = await file.arrayBuffer();
  const res = await fetch('/api/media/upload-music', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
      'x-file-name': encodeURIComponent(file.name || 'music.mp3'),
    },
    body: buf,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Music upload failed (${res.status})`);
  }
  return data as UploadedMusicAsset;
}

export async function listDrafts(): Promise<{ drafts: VideoDraftDTO[] }> {
  return apiFetch('/api/drafts');
}

export async function saveDraft(payload: {
  id?: string;
  title?: string;
  stepIndex?: number;
  input: VideoInputPayload;
}): Promise<{ draft: VideoDraftDTO }> {
  return apiFetch('/api/drafts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deleteDraft(draftId: string): Promise<{ ok: boolean }> {
  return apiFetch(`/api/drafts/${encodeURIComponent(draftId)}`, {
    method: 'DELETE',
  });
}

export async function getActiveJobs(): Promise<{ jobs: RenderJobStatus[] }> {
  return apiFetch('/api/jobs/active');
}

export async function regenerateSingleScene(payload: {
  input: VideoInputPayload;
  existingBeat?: SceneBeat;
  sceneIndex: number;
  instructionHint?: string;
}): Promise<{ beat: SceneBeat }> {
  return apiFetch('/api/analyze/scene', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function listHostLibraryAll(): Promise<{ videos: VideoRecordDTO[] }> {
  return apiFetch('/api/library?includeAll=true');
}

export async function renameVideoTitle(videoId: string, title: string): Promise<{ ok: boolean }> {
  return apiFetch(`/api/videos/${encodeURIComponent(videoId)}/meta`, {
    method: 'PATCH',
    body: JSON.stringify({ title }),
  });
}

export async function duplicateVideoToDraft(videoId: string): Promise<{ draft: VideoDraftDTO }> {
  return apiFetch(`/api/videos/${encodeURIComponent(videoId)}/duplicate`, {
    method: 'POST',
  });
}

export async function deleteVideoPermanently(videoId: string): Promise<{ ok: boolean }> {
  return apiFetch(`/api/videos/${encodeURIComponent(videoId)}`, {
    method: 'DELETE',
  });
}

export async function updateShareSettings(
  videoId: string,
  payload: {
    shareActive?: boolean;
    shareExpiresAt?: string | null;
    allowDownload?: boolean;
    includeSenderInShare?: boolean;
  },
): Promise<{ video: VideoRecordDTO | null }> {
  return apiFetch(`/api/videos/${encodeURIComponent(videoId)}/share-settings`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function getShareStats(videoId: string): Promise<{
  shareAccessCount: number;
  lastAccessedAt: string | null;
  logs: ShareAccessLogDTO[];
}> {
  return apiFetch(`/api/videos/${encodeURIComponent(videoId)}/share-stats`);
}
