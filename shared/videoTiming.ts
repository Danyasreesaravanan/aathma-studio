import type { MessageSegment, SceneVisualSettings } from './types';

export interface TimelineSegmentTiming {
  segment: MessageSegment;
  startSec: number;
  endSec: number;
}

export interface ComputedTimeline {
  openingStartSec: number;
  openingEndSec: number;
  segmentTimings: TimelineSegmentTiming[];
  endingStartSec: number;
  durationSec: number;
}

export function getDimensionsForFormatAndQuality(
  format: SceneVisualSettings['format'],
  quality: SceneVisualSettings['quality']
): { width: number; height: number } {
  const shortSide = quality === '4k' ? 2160 : quality === '1080p' ? 1080 : 720;
  if (format === '9:16') {
    const h = Math.round((shortSide * 16) / 9);
    return { width: shortSide, height: h % 2 === 0 ? h : h + 1 };
  }
  if (format === '4:5') {
    const h = Math.round((shortSide * 5) / 4);
    return { width: shortSide, height: h % 2 === 0 ? h : h + 1 };
  }
  if (format === '16:9') {
    const w = Math.round((shortSide * 16) / 9);
    return { width: w % 2 === 0 ? w : w + 1, height: shortSide };
  }
  return { width: shortSide, height: shortSide };
}

export function computeTimeline(segments: MessageSegment[], totalDurationSec: number): ComputedTimeline {
  const safeDuration = Math.max(8, totalDurationSec);
  const openingEndSec = Math.min(3.2, safeDuration * 0.16);
  const endingDuration = Math.min(6.4, Math.max(3.6, safeDuration * 0.25));
  const endingStartSec = Math.max(openingEndSec + 1.5, safeDuration - endingDuration);
  const messageWindow = Math.max(1.5, endingStartSec - openingEndSec);

  const safeSegments = segments.length > 0 ? segments : [];
  const totalWeight = safeSegments.reduce((sum, s) => sum + Math.max(1, s.weight), 0) || 1;

  const segmentTimings: TimelineSegmentTiming[] = [];
  let cursor = openingEndSec;
  for (let i = 0; i < safeSegments.length; i++) {
    const seg = safeSegments[i];
    const sliceDur = (Math.max(1, seg.weight) / totalWeight) * messageWindow;
    const end = i === safeSegments.length - 1 ? endingStartSec : cursor + sliceDur;
    segmentTimings.push({ segment: seg, startSec: cursor, endSec: end });
    cursor = end;
  }

  return {
    openingStartSec: 0,
    openingEndSec,
    segmentTimings,
    endingStartSec,
    durationSec: safeDuration,
  };
}
