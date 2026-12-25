import React from 'react';
import { Check, Cloud, Save } from 'lucide-react';
import type { UILanguage } from '../../../shared/types';
import { WIZARD_STEPS } from './wizardConstants';

interface WizardProgressBarProps {
  currentStep: number;
  uiLanguage: UILanguage;
  onSelectStep: (stepIndex: number) => void;
  draftSavedLabel: string | null;
  onSaveDraftNow?: () => void;
  savingDraft?: boolean;
}

export const WizardProgressBar: React.FC<WizardProgressBarProps> = ({
  currentStep,
  uiLanguage,
  onSelectStep,
  draftSavedLabel,
  onSaveDraftNow,
  savingDraft,
}) => {
  const pct = Math.round(((currentStep + 1) / WIZARD_STEPS.length) * 100);

  return (
    <div className="mb-6 rounded-3xl border border-violet-300/75 bg-white/85 p-4 shadow-md shadow-violet-900/5 backdrop-blur-xl sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-violet-700 px-2.5 py-0.5 text-[11px] font-bold text-white">
            {uiLanguage === 'ta'
              ? `படி ${currentStep + 1} / ${WIZARD_STEPS.length}`
              : `Step ${currentStep + 1} of ${WIZARD_STEPS.length}`}
          </span>
          <h2 className="text-sm font-bold text-[#261642] sm:text-base">
            {uiLanguage === 'ta'
              ? WIZARD_STEPS[currentStep]?.taTitle
              : WIZARD_STEPS[currentStep]?.enTitle}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {draftSavedLabel && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
              <Cloud className="h-3 w-3" />
              <span>{draftSavedLabel}</span>
            </span>
          )}
          {onSaveDraftNow && (
            <button
              type="button"
              disabled={savingDraft}
              onClick={onSaveDraftNow}
              className="inline-flex items-center gap-1 rounded-lg border border-violet-300 bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-900 transition hover:bg-violet-100 disabled:opacity-50"
            >
              <Save className="h-3 w-3" />
              <span>{savingDraft ? 'Saving…' : uiLanguage === 'ta' ? 'வரைவு சேமி' : 'Save Draft'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Linear Progress Track */}
      <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-violet-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#a855f7] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Interactive Step Pills — responsive grid/wrap so zero horizontal overflow at 390px */}
      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
        {WIZARD_STEPS.map((step) => {
          const isCurrent = step.index === currentStep;
          const isCompleted = step.index < currentStep;
          const isLaunchStep = step.index === 6;

          return (
            <button
              key={step.id}
              type="button"
              disabled={isLaunchStep}
              onClick={() => !isLaunchStep && onSelectStep(step.index)}
              className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-medium transition ${
                isCurrent
                  ? 'border-violet-600 bg-violet-700 text-white shadow-sm'
                  : isCompleted
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                    : isLaunchStep
                      ? 'cursor-default border-violet-200/70 bg-violet-50/50 text-[#7d67a1]'
                      : 'border-violet-200 bg-white/70 text-[#4c3770] hover:border-violet-400 hover:bg-violet-50'
              }`}
              title={uiLanguage === 'ta' ? step.taTitle : step.enTitle}
            >
              {isCompleted ? (
                <Check className="h-3 w-3 shrink-0 text-emerald-700" />
              ) : (
                <span className="font-mono text-[10px] opacity-80">{step.index + 1}.</span>
              )}
              <span className="truncate">
                {uiLanguage === 'ta' ? step.taShort : step.enShort}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
