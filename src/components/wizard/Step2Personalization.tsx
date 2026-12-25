import React from 'react';
import { Calendar, HeartHandshake, MapPin, RotateCcw, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import type { UILanguage } from '../../../shared/types';
import type { getI18n } from '../../../shared/i18n';

interface Step2PersonalizationProps {
  t: ReturnType<typeof getI18n>;
  uiLanguage: UILanguage;
  senderGender: 'unspecified' | 'female' | 'male' | 'non_binary';
  onChangeSenderGender: (v: 'unspecified' | 'female' | 'male' | 'non_binary') => void;
  recipientGender: 'unspecified' | 'female' | 'male' | 'non_binary';
  onChangeRecipientGender: (v: 'unspecified' | 'female' | 'male' | 'non_binary') => void;
  recipientAge: string;
  onChangeRecipientAge: (v: string) => void;
  appearanceOrCharacter: string;
  onChangeAppearanceOrCharacter: (v: string) => void;
  personalNicknames: string;
  onChangePersonalNicknames: (v: string) => void;
  importantDates: string;
  onChangeImportantDates: (v: string) => void;
  favouritePlaces: string;
  onChangeFavouritePlaces: (v: string) => void;
  personalMemories: string;
  onChangePersonalMemories: (v: string) => void;
  specialMoments: string;
  onChangeSpecialMoments: (v: string) => void;
  sharedExperiences: string;
  onChangeSharedExperiences: (v: string) => void;
  recipientSpecialDetails: string;
  onChangeRecipientSpecialDetails: (v: string) => void;
  extraPersonalContext: string;
  onChangeExtraPersonalContext: (v: string) => void;
  onResetPersonalization: () => void;
}

export const Step2Personalization: React.FC<Step2PersonalizationProps> = ({
  t,
  uiLanguage,
  senderGender,
  onChangeSenderGender,
  recipientGender,
  onChangeRecipientGender,
  recipientAge,
  onChangeRecipientAge,
  appearanceOrCharacter,
  onChangeAppearanceOrCharacter,
  personalNicknames,
  onChangePersonalNicknames,
  importantDates,
  onChangeImportantDates,
  favouritePlaces,
  onChangeFavouritePlaces,
  personalMemories,
  onChangePersonalMemories,
  specialMoments,
  onChangeSpecialMoments,
  sharedExperiences,
  onChangeSharedExperiences,
  recipientSpecialDetails,
  onChangeRecipientSpecialDetails,
  extraPersonalContext,
  onChangeExtraPersonalContext,
  onResetPersonalization,
}) => {
  return (
    <section className="rounded-3xl border border-violet-300/70 bg-white/85 p-5 shadow-xl shadow-violet-900/10 backdrop-blur-xl sm:p-7">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-violet-700" />
          <h2 className="text-base font-semibold text-[#261642]">
            {t.create.optionalHeading}
          </h2>
        </div>
        <button
          type="button"
          onClick={onResetPersonalization}
          className="inline-flex items-center gap-1 rounded-lg border border-violet-300 bg-white px-2.5 py-1 text-[11px] font-medium text-[#4a3470] hover:bg-violet-50"
        >
          <RotateCcw className="h-3 w-3" />
          <span>{uiLanguage === 'ta' ? 'இந்தப் பிரிவை மீட்டமை' : 'Reset Section'}</span>
        </button>
      </div>

      <div className="mb-5 flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs text-emerald-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
        <p>
          {uiLanguage === 'ta'
            ? 'இங்குள்ள அனைத்து தகவல்களும் விருப்பத்தேர்வு மட்டுமே. நீங்கள் உள்ளிடாத எந்தத் தனிப்பட்ட நினைவுகளையோ தேதிகளையோ AI தானாக உருவாக்காது.'
            : 'Every field below is 100% optional. AI uses only the genuine memories, places, dates, or nicknames you enter here and never invents fake personal facts.'}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-[#4c3770]">
            Sender Gender (You)
          </label>
          <select
            value={senderGender}
            onChange={(e) =>
              onChangeSenderGender(
                e.target.value as 'unspecified' | 'female' | 'male' | 'non_binary',
              )
            }
            className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2.5 text-sm text-[#261642]"
          >
            <option value="unspecified">Auto / Match Relationship</option>
            <option value="female">Female (Daughter / Girlfriend / Wife / Sister / Mother / Friend)</option>
            <option value="male">Male (Son / Boyfriend / Husband / Brother / Father / Friend)</option>
            <option value="non_binary">Non-binary / Expressive</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#4c3770]">
            Recipient Gender
          </label>
          <select
            value={recipientGender}
            onChange={(e) =>
              onChangeRecipientGender(
                e.target.value as 'unspecified' | 'female' | 'male' | 'non_binary',
              )
            }
            className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2.5 text-sm text-[#261642]"
          >
            <option value="unspecified">Auto / Match Relationship</option>
            <option value="female">Female (Mother / Wife / Girlfriend / Sister / Daughter / Friend)</option>
            <option value="male">Male (Father / Husband / Boyfriend / Brother / Son / Friend)</option>
            <option value="non_binary">Non-binary / Expressive</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#4c3770]">
            {t.create.ageLabel}
          </label>
          <input
            type="text"
            value={recipientAge}
            onChange={(e) => onChangeRecipientAge(e.target.value)}
            placeholder="e.g., 24, elder sister, grandmother..."
            className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2 text-sm text-[#261642] placeholder-[#8a75ad]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#4c3770]">
            {t.create.appearanceLabel}
          </label>
          <input
            type="text"
            value={appearanceOrCharacter}
            onChange={(e) => onChangeAppearanceOrCharacter(e.target.value)}
            placeholder="e.g., kind smile, curly hair, classic style..."
            className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2 text-sm text-[#261642] placeholder-[#8a75ad]"
          />
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[#4c3770]">
            <UserCheck className="h-3.5 w-3.5 text-violet-600" />
            <span>
              {uiLanguage === 'ta' ? 'அன்புப் பெயர்கள் / செல்லப் பெயர்' : 'Personal Nicknames (Optional)'}
            </span>
          </label>
          <input
            type="text"
            value={personalNicknames}
            onChange={(e) => onChangePersonalNicknames(e.target.value)}
            placeholder="e.g., Chellam, Kiddo, Thambi..."
            className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2 text-sm text-[#261642] placeholder-[#8a75ad]"
          />
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[#4c3770]">
            <Calendar className="h-3.5 w-3.5 text-violet-600" />
            <span>
              {uiLanguage === 'ta' ? 'முக்கிய தேதிகள்' : 'Important Dates (Optional)'}
            </span>
          </label>
          <input
            type="text"
            value={importantDates}
            onChange={(e) => onChangeImportantDates(e.target.value)}
            placeholder="e.g., Oct 14, First meet in Chennai 2021..."
            className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2 text-sm text-[#261642] placeholder-[#8a75ad]"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[#4c3770]">
            <MapPin className="h-3.5 w-3.5 text-violet-600" />
            <span>
              {uiLanguage === 'ta' ? 'பிடித்த இடங்கள்' : 'Favourite Places (Optional)'}
            </span>
          </label>
          <input
            type="text"
            value={favouritePlaces}
            onChange={(e) => onChangeFavouritePlaces(e.target.value)}
            placeholder="e.g., Marina beach dusk walk, college canteen steps, grandma's veranda..."
            className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2 text-sm text-[#261642] placeholder-[#8a75ad]"
          />
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[#4c3770]">
            <HeartHandshake className="h-3.5 w-3.5 text-violet-600" />
            <span>
              {uiLanguage === 'ta' ? 'தனிப்பட்ட நினைவுகள்' : 'Personal Memories (Optional)'}
            </span>
          </label>
          <textarea
            rows={2}
            value={personalMemories}
            onChange={(e) => onChangePersonalMemories(e.target.value)}
            placeholder="e.g., Late-night monsoon filter coffee, sharing umbrella after exams..."
            className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2 text-sm text-[#261642] placeholder-[#8a75ad]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#4c3770]">
            {uiLanguage === 'ta' ? 'சிறப்புத் தருணங்கள்' : 'Special Moments (Optional)'}
          </label>
          <textarea
            rows={2}
            value={specialMoments}
            onChange={(e) => onChangeSpecialMoments(e.target.value)}
            placeholder="e.g., First stage speech, waving at railway station platform..."
            className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2 text-sm text-[#261642] placeholder-[#8a75ad]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#4c3770]">
            {uiLanguage === 'ta' ? 'பகிர்ந்த அனுபவங்கள்' : 'Shared Experiences (Optional)'}
          </label>
          <textarea
            rows={2}
            value={sharedExperiences}
            onChange={(e) => onChangeSharedExperiences(e.target.value)}
            placeholder="e.g., Five years of building dreams side by side..."
            className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2 text-sm text-[#261642] placeholder-[#8a75ad]"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#4c3770]">
            {uiLanguage === 'ta'
              ? 'பெறுநரைப் பற்றிய சிறப்பு குறிப்பு'
              : 'Special Details About Recipient (Optional)'}
          </label>
          <textarea
            rows={2}
            value={recipientSpecialDetails}
            onChange={(e) => onChangeRecipientSpecialDetails(e.target.value)}
            placeholder="e.g., Loves jasmine flowers, always calm in every storm..."
            className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2 text-sm text-[#261642] placeholder-[#8a75ad]"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-[#4c3770]">
            {t.create.extraContextLabel}
          </label>
          <textarea
            value={extraPersonalContext}
            onChange={(e) => onChangeExtraPersonalContext(e.target.value)}
            rows={2}
            placeholder="Optional notes, atmosphere preference, or extra context..."
            className="w-full rounded-xl border border-violet-300/80 bg-white px-3.5 py-2 text-sm text-[#261642] placeholder-[#8a75ad]"
          />
        </div>
      </div>
    </section>
  );
};
