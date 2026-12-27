import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CopyPlus,
  GripVertical,
  PlusCircle,
  Redo2,
  RefreshCw,
  Trash2,
  Undo2,
  Wand2,
} from 'lucide-react';
import type {
  BackgroundMode,
  CameraShotType,
  CharacterActionType,
  EmotionAnalysis,
  FacialExpressionType,
  LightingMood,
  SceneBeat,
  SceneTransitionType,
  UILanguage,
  VisualEnvironment,
  WeatherEffectType,
} from '../../../shared/types';
import type { getI18n } from '../../../shared/i18n';
import {
  EXPRESSION_LABELS,
  normalizeStoryboardFractions,
  WEATHER_LABELS,
} from './wizardConstants';

interface Step4SceneTimelineProps {
  t: ReturnType<typeof getI18n>;
  uiLanguage: UILanguage;
  mode?: 'wizard' | 'selective';
  customActionInstructions?: string;
  onChangeCustomActionInstructions?: (v: string) => void;
  editableStoryboard: SceneBeat[] | null;
  previewAnalysis?: EmotionAnalysis | null;
  analyzingPreview?: boolean;
  onAnalyzePreview?: () => void;
  onChangeStoryboard: (beats: SceneBeat[]) => void;
  onRegenerateSingleScene?: (sceneIndex: number, existingBeat: SceneBeat) => Promise<SceneBeat>;
  charActionOptions: CharacterActionType[];
  expressionOptions: FacialExpressionType[];
  cameraShotOptions: CameraShotType[];
  environmentOptions: Array<VisualEnvironment | 'auto'>;
  lightingOptions: Array<LightingMood | 'auto'>;
  weatherEffectOptions: WeatherEffectType[];
  transitionOptions: SceneTransitionType[];
}

export const Step4SceneTimeline: React.FC<Step4SceneTimelineProps> = ({
  t,
  uiLanguage,
  mode = 'wizard',
  customActionInstructions = '',
  onChangeCustomActionInstructions,
  editableStoryboard,
  previewAnalysis,
  analyzingPreview,
  onAnalyzePreview,
  onChangeStoryboard,
  onRegenerateSingleScene,
  charActionOptions,
  expressionOptions,
  cameraShotOptions,
  environmentOptions,
  lightingOptions,
  weatherEffectOptions,
  transitionOptions,
}) => {
  const [undoStack, setUndoStack] = useState<SceneBeat[][]>([]);
  const [redoStack, setRedoStack] = useState<SceneBeat[][]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [regenLoadingIdx, setRegenLoadingIdx] = useState<number | null>(null);

  const beats = editableStoryboard || [];

  const commitBeats = (nextRaw: SceneBeat[], preserveDurations = true) => {
    const normalized = normalizeStoryboardFractions(nextRaw, preserveDurations);
    setUndoStack((prev) => [...prev.slice(-19), beats.map((b) => ({ ...b }))]);
    setRedoStack([]);
    onChangeStoryboard(normalized);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r, beats.map((b) => ({ ...b }))]);
    onChangeStoryboard(normalizeStoryboardFractions(prev, true));
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((s) => [...s, beats.map((b) => ({ ...b }))]);
    onChangeStoryboard(normalizeStoryboardFractions(next, true));
  };

  const updateBeat = (index: number, patch: Partial<SceneBeat>) => {
    const next = beats.map((b, idx) => (idx === index ? { ...b, ...patch } : b));
    commitBeats(next, true);
  };

  const updateBeatWeight = (index: number, relativeWeight: number) => {
    const clamped = Math.max(1, Math.min(5, relativeWeight));
    // Re-scale endFraction temporarily using requested weight so normalizeStoryboardFractions preserves proportions
    const currentSpans = beats.map((b, idx) =>
      idx === index
        ? clamped * 0.25
        : Math.max(0.08, b.endFraction - b.startFraction),
    );
    let cursor = 0;
    const scaled = beats.map((b, idx) => {
      const startFraction = cursor;
      cursor += currentSpans[idx];
      return { ...b, startFraction, endFraction: cursor };
    });
    commitBeats(scaled, true);
  };

  const moveBeat = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= beats.length || fromIdx === toIdx) return;
    const next = [...beats];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    commitBeats(next, true);
  };

  const duplicateBeat = (index: number) => {
    const source = beats[index];
    if (!source) return;
    const copy: SceneBeat = { ...source };
    const next = [...beats];
    next.splice(index + 1, 0, copy);
    commitBeats(next, false);
  };

  const removeBeat = (index: number) => {
    if (beats.length <= 1) return;
    const next = beats.filter((_, idx) => idx !== index);
    commitBeats(next, false);
  };

  const addBeat = () => {
    const template: SceneBeat = beats[beats.length - 1]
      ? { ...beats[beats.length - 1] }
      : {
          sceneIndex: 0,
          phase: 'middle',
          startFraction: 0,
          endFraction: 1,
          environment: previewAnalysis?.recommendedEnvironment || 'starry_shoreline',
          lighting: previewAnalysis?.recommendedLighting || 'candlelight_warm',
          cameraShot: 'medium_two_shot',
          characterAction: 'standing_gaze',
          actorRole: 'both',
          expression: 'smiling',
          weatherEffect: 'stars_glow',
          transitionIn: 'smooth_dissolve',
          storyCaptionHint: '',
        };
    commitBeats(
      [
        ...beats,
        {
          ...template,
          dialogueText: undefined,
          sourceClause: undefined,
        },
      ],
      false,
    );
  };

  const handleRegenSingle = async (idx: number) => {
    if (!onRegenerateSingleScene || !beats[idx]) return;
    setRegenLoadingIdx(idx);
    try {
      const freshBeat = await onRegenerateSingleScene(idx, beats[idx]);
      const span = Math.max(0.08, beats[idx].endFraction - beats[idx].startFraction);
      const next = beats.map((b, i) =>
        i === idx
          ? {
              ...freshBeat,
              startFraction: b.startFraction,
              endFraction: b.startFraction + span,
            }
          : b,
      );
      commitBeats(next, true);
    } finally {
      setRegenLoadingIdx(null);
    }
  };

  return (
    <section className="rounded-3xl border border-violet-300/75 bg-white/85 p-5 shadow-xl shadow-violet-900/10 backdrop-blur-xl sm:p-7">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#261642]">
            <Wand2 className="h-4 w-4 text-violet-700" />
            <span>
              {mode === 'selective'
                ? 'Edit Storyboard Timeline & Scenes'
                : uiLanguage === 'ta'
                  ? 'கதை, காட்சிகள் & நேரக்கோடு திருத்தி'
                  : 'Story & Scene-by-Scene Timeline Editor'}
            </span>
          </h2>
          <p className="mt-0.5 text-xs text-[#6b5392]">
            {uiLanguage === 'ta'
              ? 'காட்சிகளை இழுத்து வரிசைப்படுத்தவும், புதிதாக சேர்க்கவும் அல்லது ஒரு காட்சியை மட்டும் மறுஉருவாக்கம் செய்யவும்.'
              : 'Describe your story below, generate AI scenes, reorder via drag-and-drop, tweak durations/actions, or regenerate a single scene without changing your message.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={undoStack.length === 0}
            onClick={handleUndo}
            className="inline-flex items-center gap-1 rounded-lg border border-violet-300 bg-white px-2.5 py-1 text-[11px] font-medium text-[#261642] hover:bg-violet-50 disabled:opacity-40"
            title="Undo scene edit"
          >
            <Undo2 className="h-3 w-3" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            disabled={redoStack.length === 0}
            onClick={handleRedo}
            className="inline-flex items-center gap-1 rounded-lg border border-violet-300 bg-white px-2.5 py-1 text-[11px] font-medium text-[#261642] hover:bg-violet-50 disabled:opacity-40"
            title="Redo scene edit"
          >
            <Redo2 className="h-3 w-3" />
            <span>Redo</span>
          </button>
          {onAnalyzePreview && (
            <button
              type="button"
              disabled={analyzingPreview}
              onClick={onAnalyzePreview}
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500 bg-violet-700 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-violet-800 disabled:opacity-50"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>
                {analyzingPreview
                  ? uiLanguage === 'ta'
                    ? 'திட்டம் உருவாகிறது...'
                    : 'Generating Scenes…'
                  : beats.length > 0
                    ? uiLanguage === 'ta'
                      ? 'முழு கதைத் திட்டத்தை புதுப்பி'
                      : 'Rebuild AI Scene Plan'
                    : uiLanguage === 'ta'
                      ? 'AI காட்சித் திட்டம் உருவாக்கு'
                      : 'Generate AI Scene Plan'}
              </span>
            </button>
          )}
        </div>
      </div>

      {onChangeCustomActionInstructions && (
        <div className="mb-5">
          <label className="mb-1.5 block text-xs font-semibold text-[#4c3770]">
            {t.create.customActionLabel}
          </label>
          <textarea
            rows={3}
            value={customActionInstructions}
            onChange={(e) => onChangeCustomActionInstructions(e.target.value)}
            placeholder={t.create.customActionPlaceholder}
            className="w-full rounded-2xl border border-violet-300/80 bg-white px-4 py-2.5 text-sm text-[#261642] placeholder-[#8a75ad] focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
          />
          <p className="mt-1 text-[11px] text-[#6b5392]">
            {t.create.customActionHint}
          </p>
        </div>
      )}

      {/* Visual Timeline Pacing Bar */}
      {beats.length > 0 ? (
        <>
          <div className="mb-4 rounded-2xl border border-violet-200 bg-violet-50/70 p-3">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-violet-900">
              <span>Visual Pacing Timeline ({beats.length} scenes)</span>
              <span>Drag cards or adjust Scene Weight below</span>
            </div>
            <div className="flex h-6 w-full overflow-hidden rounded-xl border border-violet-300 bg-white">
              {beats.map((b, idx) => {
                const widthPct = Math.max(8, Math.round((b.endFraction - b.startFraction) * 100));
                const hue = (258 + idx * 24) % 360;
                return (
                  <div
                    key={`bar-${idx}`}
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: `hsl(${hue}, 65%, ${idx % 2 === 0 ? '48%' : '56%'})`,
                    }}
                    className="flex items-center justify-center border-r border-white/40 px-1 text-[10px] font-bold text-white last:border-r-0"
                    title={`Scene ${idx + 1}: ${t.characterActions[b.characterAction]} (${widthPct}%)`}
                  >
                    <span className="truncate">S{idx + 1} · {widthPct}%</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            {beats.map((beat, idx) => {
              const spanPct = Math.round((beat.endFraction - beat.startFraction) * 100);
              const weightApprox = Math.max(1, Math.min(5, Math.round((spanPct / 100) * beats.length * 2)));
              return (
                <div
                  key={`scene-${idx}`}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null && dragIndex !== idx) {
                      moveBeat(dragIndex, idx);
                    }
                    setDragIndex(null);
                  }}
                  onDragEnd={() => setDragIndex(null)}
                  className={`rounded-2xl border bg-white p-3.5 shadow-sm transition ${
                    dragIndex === idx
                      ? 'border-violet-600 opacity-75 ring-2 ring-violet-400/30'
                      : 'border-violet-300/80 hover:border-violet-400'
                  }`}
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-violet-100 pb-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="cursor-grab text-violet-400 hover:text-violet-700"
                        title="Drag to reorder scene"
                      >
                        <GripVertical className="h-4 w-4" />
                      </span>
                      <span className="rounded-lg bg-violet-700 px-2 py-0.5 text-[11px] font-bold text-white">
                        Scene {idx + 1}
                      </span>
                      <span className="rounded-md bg-violet-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-violet-900">
                        {beat.phase} · {spanPct}%
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveBeat(idx, idx - 1)}
                        className="rounded-lg border border-violet-200 p-1 text-violet-700 hover:bg-violet-50 disabled:opacity-35"
                        title="Move up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === beats.length - 1}
                        onClick={() => moveBeat(idx, idx + 1)}
                        className="rounded-lg border border-violet-200 p-1 text-violet-700 hover:bg-violet-50 disabled:opacity-35"
                        title="Move down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateBeat(idx)}
                        className="rounded-lg border border-violet-200 p-1 text-violet-700 hover:bg-violet-50"
                        title="Duplicate scene"
                      >
                        <CopyPlus className="h-3.5 w-3.5" />
                      </button>
                      {onRegenerateSingleScene && (
                        <button
                          type="button"
                          disabled={regenLoadingIdx === idx}
                          onClick={() => void handleRegenSingle(idx)}
                          className="inline-flex items-center gap-1 rounded-lg border border-violet-300 bg-violet-50 px-2 py-1 text-[10px] font-semibold text-violet-900 hover:bg-violet-100 disabled:opacity-50"
                          title="Regenerate only this scene"
                        >
                          <RefreshCw className={`h-3 w-3 ${regenLoadingIdx === idx ? 'animate-spin' : ''}`} />
                          <span>Regen Scene</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={beats.length <= 1}
                        onClick={() => removeBeat(idx)}
                        className="rounded-lg border border-rose-200 p-1 text-rose-700 hover:bg-rose-50 disabled:opacity-35"
                        title="Delete scene"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="mb-0.5 block text-[10px] font-semibold text-[#6b5392]">Action</label>
                      <select
                        value={beat.characterAction}
                        onChange={(e) => updateBeat(idx, { characterAction: e.target.value as CharacterActionType })}
                        className="w-full rounded-lg border border-violet-300/80 bg-white px-2.5 py-1.5 text-xs text-[#261642]"
                      >
                        {charActionOptions.map((a) => (
                          <option key={a} value={a}>
                            {t.characterActions[a]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-0.5 block text-[10px] font-semibold text-[#6b5392]">Actor Focus</label>
                      <select
                        value={beat.actorRole}
                        onChange={(e) =>
                          updateBeat(idx, { actorRole: e.target.value as 'sender' | 'recipient' | 'both' })
                        }
                        className="w-full rounded-lg border border-violet-300/80 bg-white px-2.5 py-1.5 text-xs text-[#261642]"
                      >
                        <option value="both">Both Together</option>
                        <option value="sender">Sender Leads</option>
                        <option value="recipient">Recipient Focus</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-0.5 block text-[10px] font-semibold text-[#6b5392]">Expression</label>
                      <select
                        value={beat.expression}
                        onChange={(e) => updateBeat(idx, { expression: e.target.value as FacialExpressionType })}
                        className="w-full rounded-lg border border-violet-300/80 bg-white px-2.5 py-1.5 text-xs text-[#261642]"
                      >
                        {expressionOptions.map((ex) => (
                          <option key={ex} value={ex}>
                            {uiLanguage === 'ta' ? EXPRESSION_LABELS[ex]?.ta || ex : EXPRESSION_LABELS[ex]?.en || ex}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-0.5 block text-[10px] font-semibold text-[#6b5392]">Camera Shot</label>
                      <select
                        value={beat.cameraShot}
                        onChange={(e) => updateBeat(idx, { cameraShot: e.target.value as CameraShotType })}
                        className="w-full rounded-lg border border-violet-300/80 bg-white px-2.5 py-1.5 text-xs text-[#261642]"
                      >
                        {cameraShotOptions.map((cam) => (
                          <option key={cam} value={cam}>
                            {t.cameraShots[cam]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-0.5 block text-[10px] font-semibold text-[#6b5392]">Environment</label>
                      <select
                        value={beat.environment}
                        onChange={(e) => updateBeat(idx, { environment: e.target.value as VisualEnvironment })}
                        className="w-full rounded-lg border border-violet-300/80 bg-white px-2.5 py-1.5 text-xs text-[#261642]"
                      >
                        {environmentOptions
                          .filter((e): e is VisualEnvironment => e !== 'auto')
                          .map((env) => (
                            <option key={env} value={env}>
                              {t.environments[env]}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-0.5 block text-[10px] font-semibold text-[#6b5392]">Lighting Mood</label>
                      <select
                        value={beat.lighting}
                        onChange={(e) => updateBeat(idx, { lighting: e.target.value as LightingMood })}
                        className="w-full rounded-lg border border-violet-300/80 bg-white px-2.5 py-1.5 text-xs text-[#261642]"
                      >
                        {lightingOptions
                          .filter((l): l is LightingMood => l !== 'auto')
                          .map((light) => (
                            <option key={light} value={light}>
                              {t.lightings[light]}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-0.5 block text-[10px] font-semibold text-[#6b5392]">Atmosphere Effect</label>
                      <select
                        value={beat.weatherEffect}
                        onChange={(e) => updateBeat(idx, { weatherEffect: e.target.value as WeatherEffectType })}
                        className="w-full rounded-lg border border-violet-300/80 bg-white px-2.5 py-1.5 text-xs text-[#261642]"
                      >
                        {weatherEffectOptions.map((wf) => (
                          <option key={wf} value={wf}>
                            {uiLanguage === 'ta' ? WEATHER_LABELS[wf]?.ta || wf : WEATHER_LABELS[wf]?.en || wf}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-0.5 block text-[10px] font-semibold text-[#6b5392]">Transition</label>
                      <select
                        value={beat.transitionIn}
                        onChange={(e) => updateBeat(idx, { transitionIn: e.target.value as SceneTransitionType })}
                        className="w-full rounded-lg border border-violet-300/80 bg-white px-2.5 py-1.5 text-xs text-[#261642]"
                      >
                        {transitionOptions.map((tr) => (
                          <option key={tr} value={tr}>
                            {t.transitions[tr]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="mb-0.5 block text-[10px] font-semibold text-[#6b5392]">
                        Scene Backdrop
                      </label>
                      <select
                        value={beat.backgroundMode || ''}
                        onChange={(e) =>
                          updateBeat(idx, {
                            backgroundMode: (e.target.value || undefined) as BackgroundMode | undefined,
                          })
                        }
                        className="w-full rounded-lg border border-violet-300/80 bg-white px-2.5 py-1.5 text-xs text-[#261642]"
                      >
                        <option value="">Follow Studio Default</option>
                        <option value="ai_auto">AI Auto Scene</option>
                        <option value="custom_image">Uploaded Custom Photo</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-0.5 block text-[10px] font-semibold text-[#6b5392]">
                        Character Dialogue (Optional)
                      </label>
                      <input
                        type="text"
                        value={beat.dialogueText || ''}
                        onChange={(e) => updateBeat(idx, { dialogueText: e.target.value || undefined })}
                        placeholder="Optional character line (keeps message intact)"
                        className="w-full rounded-lg border border-violet-300/80 bg-white px-2.5 py-1.5 text-xs text-[#261642]"
                      />
                    </div>

                    <div>
                      <label className="mb-0.5 block text-[10px] font-semibold text-[#6b5392]">
                        Scene Caption Note
                      </label>
                      <input
                        type="text"
                        value={beat.storyCaptionHint || ''}
                        onChange={(e) => updateBeat(idx, { storyCaptionHint: e.target.value })}
                        placeholder="Short scene beat note"
                        className="w-full rounded-lg border border-violet-300/80 bg-white px-2.5 py-1.5 text-xs text-[#261642]"
                      />
                    </div>

                    <div>
                      <div className="mb-0.5 flex justify-between text-[10px] font-semibold text-[#6b5392]">
                        <span>Scene Length Weight</span>
                        <span className="font-mono text-violet-900">{spanPct}% of video</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        step={1}
                        value={weightApprox}
                        onChange={(e) => updateBeatWeight(idx, Number(e.target.value))}
                        aria-label={`Scene ${idx + 1} duration weight`}
                        className="mt-1.5 w-full accent-violet-600"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={addBeat}
              className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400 bg-violet-50 px-3.5 py-2 text-xs font-semibold text-violet-900 hover:bg-violet-100"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>+ Add New Scene</span>
            </button>
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-violet-300 bg-violet-50/60 p-6 text-center">
          <p className="text-xs text-[#523c78]">
            {uiLanguage === 'ta'
              ? 'உங்கள் செய்தி மற்றும் கதை விளக்கத்திற்கு ஏற்ற காட்சிகளை உருவாக்க மேலே உள்ள பொத்தானை அழுத்தவும் அல்லது கைமுறையாக புதிய காட்சியைச் சேர்க்கவும்.'
              : 'Click "Generate AI Scene Plan" above to build scenes automatically from your message & story instructions, or add a blank scene manually.'}
          </p>
          <button
            type="button"
            onClick={addBeat}
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-violet-400 bg-white px-4 py-2 text-xs font-semibold text-violet-900 hover:bg-violet-100"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Create Manual Storyboard Scene</span>
          </button>
        </div>
      )}
    </section>
  );
};
