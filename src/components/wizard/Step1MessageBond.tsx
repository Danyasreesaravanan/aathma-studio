import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  FileText,
  FolderOpen,
  Heart,
  Lock,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type {
  OccasionType,
  PurposeType,
  RelationshipType,
  UILanguage,
  VideoDraftDTO,
} from '../../../shared/types';
import type { getI18n } from '../../../shared/i18n';
import type { MandatoryFieldKey } from './wizardConstants';

interface Step1MessageBondProps {
  t: ReturnType<typeof getI18n>;
  uiLanguage: UILanguage;
  videoTitle: string;
  onChangeVideoTitle: (v: string) => void;
  originalMessage: string;
  onChangeOriginalMessage: (v: string) => void;
  messageSha256: string;
  recipientName: string;
  onChangeRecipientName: (v: string) => void;
  relationshipCategory: RelationshipType | '';
  onChangeRelationshipCategory: (v: RelationshipType | '') => void;
  customRelationship: string;
  onChangeCustomRelationship: (v: string) => void;
  purposeCategory: PurposeType | '';
  onChangePurposeCategory: (v: PurposeType | '') => void;
  customPurpose: string;
  onChangeCustomPurpose: (v: string) => void;
  occasionCategory: OccasionType | '';
  onChangeOccasionCategory: (v: OccasionType | '') => void;
  customOccasion: string;
  onChangeCustomOccasion: (v: string) => void;
  relationships: RelationshipType[];
  purposes: PurposeType[];
  occasions: OccasionType[];
  savedDrafts: VideoDraftDTO[];
  onLoadDraft: (draft: VideoDraftDTO) => void;
  onDeleteDraft: (draftId: string) => void;
  missingFields?: MandatoryFieldKey[];
}

export const Step1MessageBond: React.FC<Step1MessageBondProps> = ({
  t,
  uiLanguage,
  videoTitle,
  onChangeVideoTitle,
  originalMessage,
  onChangeOriginalMessage,
  messageSha256,
  recipientName,
  onChangeRecipientName,
  relationshipCategory,
  onChangeRelationshipCategory,
  customRelationship,
  onChangeCustomRelationship,
  purposeCategory,
  onChangePurposeCategory,
  customPurpose,
  onChangeCustomPurpose,
  occasionCategory,
  onChangeOccasionCategory,
  customOccasion,
  onChangeCustomOccasion,
  relationships,
  purposes,
  occasions,
  savedDrafts,
  onLoadDraft,
  onDeleteDraft,
  missingFields = [],
}) => {
  const [showMessagePreview, setShowMessagePreview] = useState(false);
  const hasErr = (k: MandatoryFieldKey) => missingFields.includes(k);

  const lineCount = originalMessage.length > 0 ? originalMessage.split('\n').length : 0;
  const charCount = Array.from(originalMessage).length;
  const wordCount = originalMessage.trim().length > 0
    ? originalMessage.trim().split(/\s+/).length
    : 0;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-violet-300/70 bg-white/85 p-5 shadow-xl shadow-violet-900/10 backdrop-blur-xl sm:p-7">
      {savedDrafts.length > 0 && (
        <div className="mb-5 rounded-2xl border border-violet-300/80 bg-violet-50/80 p-3.5">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-violet-900">
            <FolderOpen className="h-3.5 w-3.5 text-violet-700" />
            <span>
              {uiLanguage === 'ta'
                ? `சேமித்த வரைவுகள் (${savedDrafts.length}) — தொடர தேர்ந்தெடுக்கவும்`
                : `Continue from Saved Draft (${savedDrafts.length})`}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {savedDrafts.slice(0, 5).map((d) => (
              <div
                key={d.id}
                className="flex items-center gap-1 rounded-xl border border-violet-300 bg-white px-2.5 py-1.5 text-xs shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => onLoadDraft(d)}
                  className="font-semibold text-violet-900 hover:text-violet-700"
                >
                  {d.title || d.input.recipientName || 'Untitled Draft'} · Step {d.stepIndex + 1}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteDraft(d.id)}
                  className="ml-1 rounded p-0.5 text-violet-500 hover:bg-rose-50 hover:text-rose-700"
                  title="Delete draft"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Heart className="h-4 w-4 text-violet-700" />
          <h2 className="text-base font-semibold text-[#261642]">{t.create.stepRequired}</h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-800">
          <Lock className="h-3 w-3" />
          <span>100% Verbatim Message Lock</span>
        </span>
      </div>

      <div className="space-y-5">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#523c78]">
            {uiLanguage === 'ta'
              ? 'வீடியோ தலைப்பு (விருப்பத்தேர்வு — My Videos தொகுப்பிற்காக)'
              : 'Project / Video Title (Optional — for your Library)'}
          </label>
          <input
            type="text"
            value={videoTitle}
            onChange={(e) => onChangeVideoTitle(e.target.value)}
            placeholder={
              uiLanguage === 'ta'
                ? 'உ.ம்: அம்மா பிறந்தநாள் வாழ்த்து, என் காதல் கடிதம்...'
                : 'e.g., Amma Birthday Surprise, Midnight Anniversary Film...'
            }
            className="w-full rounded-xl border border-violet-300/80 bg-white px-4 py-2.5 text-sm text-[#261642] placeholder-[#8a75ad] focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
          />
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-medium text-[#261642]">{t.create.originalMessageLabel}</label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowMessagePreview((p) => !p)}
                className="inline-flex items-center gap-1 rounded-lg border border-violet-300 bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-900 hover:bg-violet-100"
              >
                {showMessagePreview ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                <span>
                  {showMessagePreview
                    ? uiLanguage === 'ta'
                      ? 'முன்னோட்டத்தை மறை'
                      : 'Hide Preview'
                    : uiLanguage === 'ta'
                      ? 'செய்தி முன்னோட்டம்'
                      : 'Message Preview'}
                </span>
              </button>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                {t.create.originalMessageRuleNote}
              </span>
            </div>
          </div>

          <textarea
            value={originalMessage}
            onChange={(e) => onChangeOriginalMessage(e.target.value)}
            rows={6}
            placeholder={t.create.originalMessagePlaceholder}
            aria-invalid={hasErr('originalMessage')}
            className={`w-full rounded-2xl border bg-white/95 px-4 py-3 text-sm leading-relaxed text-[#261642] placeholder-[#8a75ad] focus:outline-none focus:ring-2 ${
              hasErr('originalMessage')
                ? 'border-rose-500 ring-2 ring-rose-500/20 focus:border-rose-600'
                : 'border-violet-300/80 focus:border-violet-600 focus:ring-violet-500/20'
            }`}
          />

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6b5392]">
            <span>
              {charCount} chars · {wordCount} words · {lineCount} lines
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {messageSha256 && (
                <span
                  className="inline-flex items-center gap-1 rounded-md border border-violet-200 bg-violet-50 px-2 py-0.5 font-mono text-[10px] text-violet-900"
                  title={`SHA-256 fingerprint of your exact input: ${messageSha256}`}
                >
                  <FileText className="h-2.5 w-2.5" />
                  <span>SHA256: {messageSha256.slice(0, 12)}…</span>
                </span>
              )}
              <span>EN / தமிழ் / Tanglish / Emojis preserved verbatim</span>
            </div>
          </div>

          {showMessagePreview && (
            <div className="mt-3 rounded-2xl border border-violet-300 bg-gradient-to-br from-[#23123f] via-[#2f1854] to-[#1a0d30] p-4 text-white shadow-inner">
              <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-violet-200">
                <span>Verbatim Render Preview (Zero AI Edits)</span>
                <span>{charCount} chars</span>
              </div>
              <p className="whitespace-pre-wrap break-words font-serif text-sm leading-relaxed text-violet-50 sm:text-base">
                {originalMessage.length > 0 ? originalMessage : '(Your exact words will appear here untouched)'}
              </p>
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#261642]">
              {t.create.recipientNameLabel}
            </label>
            <input
              type="text"
              value={recipientName}
              onChange={(e) => onChangeRecipientName(e.target.value)}
              placeholder={t.create.recipientNamePlaceholder}
              aria-invalid={hasErr('recipientName')}
              className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-[#261642] placeholder-[#8a75ad] focus:outline-none focus:ring-2 ${
                hasErr('recipientName')
                  ? 'border-rose-500 ring-2 ring-rose-500/20 focus:border-rose-600'
                  : 'border-violet-300/80 focus:border-violet-600 focus:ring-violet-500/20'
              }`}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#261642]">
              {t.create.relationshipLabel}
            </label>
            <select
              value={relationshipCategory}
              onChange={(e) => onChangeRelationshipCategory(e.target.value as RelationshipType | '')}
              aria-invalid={hasErr('relationship')}
              className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-[#261642] focus:outline-none focus:ring-2 ${
                hasErr('relationship')
                  ? 'border-rose-500 ring-2 ring-rose-500/20 focus:border-rose-600'
                  : 'border-violet-300/80 focus:border-violet-600 focus:ring-violet-500/20'
              }`}
            >
              <option value="">Select relationship</option>
              {relationships.map((r) => (
                <option key={r} value={r}>
                  {t.relationships[r]}
                </option>
              ))}
            </select>
            {relationshipCategory === 'Custom' && (
              <input
                type="text"
                value={customRelationship}
                onChange={(e) => onChangeCustomRelationship(e.target.value)}
                placeholder="Type your custom relationship..."
                aria-invalid={hasErr('relationship')}
                className={`mt-2 w-full rounded-xl border bg-white px-3.5 py-2 text-xs text-[#261642] placeholder-[#8a75ad] ${
                  hasErr('relationship') ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-violet-400'
                }`}
              />
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#261642]">
              {t.create.purposeLabel}
            </label>
            <select
              value={purposeCategory}
              onChange={(e) => onChangePurposeCategory(e.target.value as PurposeType | '')}
              aria-invalid={hasErr('purpose')}
              className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-[#261642] focus:outline-none focus:ring-2 ${
                hasErr('purpose')
                  ? 'border-rose-500 ring-2 ring-rose-500/20 focus:border-rose-600'
                  : 'border-violet-300/80 focus:border-violet-600 focus:ring-violet-500/20'
              }`}
            >
              <option value="">Select reason or purpose</option>
              {purposes.map((p) => (
                <option key={p} value={p}>
                  {t.purposes[p]}
                </option>
              ))}
            </select>
            {purposeCategory === 'Custom' && (
              <input
                type="text"
                value={customPurpose}
                onChange={(e) => onChangeCustomPurpose(e.target.value)}
                placeholder="Type your custom purpose..."
                aria-invalid={hasErr('purpose')}
                className={`mt-2 w-full rounded-xl border bg-white px-3.5 py-2 text-xs text-[#261642] placeholder-[#8a75ad] ${
                  hasErr('purpose') ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-violet-400'
                }`}
              />
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#261642]">
              {t.create.occasionLabel}
            </label>
            <select
              value={occasionCategory}
              onChange={(e) => onChangeOccasionCategory(e.target.value as OccasionType | '')}
              aria-invalid={hasErr('occasion')}
              className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-[#261642] focus:outline-none focus:ring-2 ${
                hasErr('occasion')
                  ? 'border-rose-500 ring-2 ring-rose-500/20 focus:border-rose-600'
                  : 'border-violet-300/80 focus:border-violet-600 focus:ring-violet-500/20'
              }`}
            >
              <option value="">Select occasion</option>
              {occasions.map((o) => (
                <option key={o} value={o}>
                  {t.occasions[o]}
                </option>
              ))}
            </select>
            {occasionCategory === 'Custom' && (
              <input
                type="text"
                value={customOccasion}
                onChange={(e) => onChangeCustomOccasion(e.target.value)}
                placeholder="Type your custom occasion..."
                aria-invalid={hasErr('occasion')}
                className={`mt-2 w-full rounded-xl border bg-white px-3.5 py-2 text-xs text-[#261642] placeholder-[#8a75ad] ${
                  hasErr('occasion') ? 'border-rose-500 ring-2 ring-rose-500/20' : 'border-violet-400'
                }`}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
