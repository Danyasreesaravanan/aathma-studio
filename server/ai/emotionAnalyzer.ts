import crypto from 'node:crypto';
import { config } from '../config';
import { segmentOriginalMessage } from '../../shared/messageIntegrity';
import type {
  AnimationCategory,
  AnimationStyle,
  CameraShotType,
  CharacterActionType,
  CharacterAppearanceSpec,
  CharacterIdentityDNA,
  CharacterVisualStyle,
  ColorPaletteId,
  EmotionAnalysis,
  EmotionCategory,
  EmotionScore,
  FacialExpressionType,
  InstructionFeasibilityReport,
  LightingMood,
  MusicTrackId,
  NarrativeStoryStructure,
  SceneActorRole,
  SceneBeat,
  SceneTransitionType,
  SceneVisualSettings,
  TypographyConfig,
  VideoFormat,
  VideoInputPayload,
  VisualEnvironment,
  WeatherEffectType,
} from '../../shared/types';

interface LexiconRule {
  emotion: EmotionCategory;
  patterns: RegExp[];
  weight: number;
}

const EMOTION_LEXICON: LexiconRule[] = [
  {
    emotion: 'love_romance',
    weight: 1.35,
    patterns: [
      /\b(love|beloved|darling|sweetheart|soulmate|forever|adore|cherish|romance|romantic|heart|kiss|hug|marry|propose|proposal|engagement|ring|husband|wife|boyfriend|girlfriend|partner|crush|my everything|be mine|will you)\b/gi,
      /\b(kadhal|kaadhal|anbe|uyire|uyir|chellam|en uyir|kalyanam|en kadhal|love panren|un mela|kalyanam pannikiriya)\b/gi,
      /(காதல்|அன்பே|உயிரே|செல்லம்|என் உயிர்|நேசம்|இதயம்|திருமணம்)/gu,
      /[❤️💕💖💗💓💞💘💝😍🥰😘💑💍🌹🫶🥹🩷]/gu,
    ],
  },
  {
    emotion: 'missing_someone',
    weight: 1.3,
    patterns: [
      /\b(miss you|missing you|miss u|far away|distance|miles apart|come back|waiting for you|wish you were here|longing|remember when|without you|return soon)\b/gi,
      /\b(miss panren|romba miss|thooram|ninaikiren|ninaivu|varuvaya|kooda illa|unna romba)\b/gi,
      /(பிரிவு|ஏக்கம்|நினைவு|தூரம்|காத்திருக்கிறேன்|உன்னை பார்க்கணும்|இல்லாமல்)/gu,
      /[🥺🫂✈️🌙💭]/gu,
    ],
  },
  {
    emotion: 'gratitude',
    weight: 1.25,
    patterns: [
      /\b(thank you|thanks|grateful|gratitude|thankful|appreciate|blessed|stood by me|always there|owe you|indebted|kindness|support|sacrificed|taught me)\b/gi,
      /\b(nandri|romba nandri|thanks da|thanks ma|udavi|aravanaippu)\b/gi,
      /(நன்றி|மனமார்ந்த நன்றி|உதவி|அரவணைப்பு|தியாகம்|கடமைப்பட்டுள்ளேன்)/gu,
      /[🙏💐🌟💛]/gu,
    ],
  },
  {
    emotion: 'apology',
    weight: 1.4,
    patterns: [
      /\b(sorry|apologize|apology|my fault|my mistake|regret|forgive me|i was wrong|hurt you|let you down|shouldn't have|ashamed|make it right)\b/gi,
      /\b(sorry da|mannichidu|mannichu|thappu|en thappu|varuthapadu|mannikkavum)\b/gi,
      /(மன்னித்துவிடு|மன்னிக்கவும்|மன்னிப்பு|என் தவறு|வருந்துகிறேன்|தப்பு)/gu,
      /[😔🙏💔🥀]/gu,
    ],
  },
  {
    emotion: 'forgiveness',
    weight: 1.25,
    patterns: [
      /\b(forgive|forgiven|let go|fresh start|clean slate|past is behind|heal together|move forward|accept my|make peace|reconcile)\b/gi,
      /\b(mannichen|paravala|viduda|sernthu|samadhanam)\b/gi,
      /(மன்னித்தேன்|சமாதானம்|மறப்போம்|புதிய தொடக்கம்|பரவாயில்லை)/gu,
      /[🕊️🤝🤍🌿]/gu,
    ],
  },
  {
    emotion: 'sadness',
    weight: 1.2,
    patterns: [
      /\b(sad|crying|cry|tears|weeping|heavy heart|hurts|pain|ache|grief|sorrow|lost|broken|goodbye|farewell|hard time|suffering)\b/gi,
      /\b(azhugai|kashtam|valikudhu|vali|kanneer|sogam|manasu kashtam)\b/gi,
      /(வருத்தம்|கண்ணீர்|வலி|சோகம்|அழுகை|கஷ்டம்|மனம் வலிக்கிறது)/gu,
      /[😢😭💧🌧️🖤]/gu,
    ],
  },
  {
    emotion: 'loneliness',
    weight: 1.25,
    patterns: [
      /\b(alone|lonely|loneliness|isolated|empty room|nobody|silence|solitude|by myself|no one understands|darkness)\b/gi,
      /\b(thanimai|thaniyaga|yaarum illa|verumai)\b/gi,
      /(தனிமை|தனியாக|யாரும் இல்லை|வெறுமை|மௌனம்)/gu,
      /[🌑🕯️🌧️]/gu,
    ],
  },
  {
    emotion: 'heartbreak',
    weight: 1.35,
    patterns: [
      /\b(heartbreak|heartbroken|shattered|betrayed|left me|walked away|unrequited|moving on|never loved|broken promise|apart forever)\b/gi,
      /\b(manasu udanchu|kaadhal tholvi|pirinjitom|vittutu poita)\b/gi,
      /(இதயம் உடைந்தது|காதல் தோல்வி|பிரிந்துவிட்டோம்|நம்பிக்கை துரோகம்|உடைந்த மனம்)/gu,
      /[💔🥀😭]/gu,
    ],
  },
  {
    emotion: 'anger',
    weight: 1.25,
    patterns: [
      /\b(angry|anger|furious|frustrated|unfair|disappointed|lied|betrayal|fed up|enough|hurt me|why did you|mad at)\b/gi,
      /\b(kovam|kobam|veruppu|yen ipdi|nyayama)\b/gi,
      /(கோபம்|ஆத்திரம்|ஏமாற்றம்|வெறுப்பு|நியாயமா)/gu,
      /[😠😡💢⚡]/gu,
    ],
  },
  {
    emotion: 'hope',
    weight: 1.2,
    patterns: [
      /\b(hope|brighter|tomorrow|sunshine after|new dawn|heal|better days|believe|light ahead|wait for|keep going|rise again|rainbow)\b/gi,
      /\b(nambikkai|nalladhe nadakum|vidiyum|puthiya naal)\b/gi,
      /(நம்பிக்கை|விடியல்|நல்லதே நடக்கும்|புதிய நாள்|வெளிச்சம்)/gu,
      /[🌅✨🌈🕊️🌱]/gu,
    ],
  },
  {
    emotion: 'motivation',
    weight: 1.25,
    patterns: [
      /\b(proud of you|you can do|strength|strong|courage|achieve|dream big|never give up|resilient|keep fighting|shine|unstoppable|believe in yourself|conquer)\b/gi,
      /\b(mudiyum|dhairiyam|vetri|perumai|unnal mudiyum|saasithu)\b/gi,
      /(முடியும்|தைரியம்|வெற்றி|பெருமை|உன்னால் முடியும்|சாதனை|முயற்சி)/gu,
      /[🔥💪🚀🏆⭐]/gu,
    ],
  },
  {
    emotion: 'nostalgia',
    weight: 1.2,
    patterns: [
      /\b(remember|memories|childhood|old days|back then|used to|years ago|school|college|time flies|look back|those evenings|golden days)\b/gi,
      /\b(ninaivugal|pazhaya|chinna vayasu|appo|college days|school days)\b/gi,
      /(நினைவுகள்|பழைய நாட்கள்|சிறுவயது|அந்த நாட்கள்|பசுமையான)/gu,
      /[🕰️📸🍃🌅]/gu,
    ],
  },
  {
    emotion: 'friendship',
    weight: 1.25,
    patterns: [
      /\b(best friend|friend|friendship|buddy|bro|sis|partner in crime|laughs|always got my back|brother from|sister from|mate|pal)\b/gi,
      /\b(nanba|nanban|thozhi|thozhan|machan|machi|da|di|natpu)\b/gi,
      /(நட்பு|நண்பன்|நண்பா|தோழி|தோழன்|உயிர் நண்பன்)/gu,
      /[🤝🫂🍻✨💛]/gu,
    ],
  },
  {
    emotion: 'peace',
    weight: 1.15,
    patterns: [
      /\b(peace|calm|serene|quiet|tranquil|breathe|gentle|stillness|rest|comfort|warmth|safe|solace|blessing)\b/gi,
      /\b(amaidhi|nimmathi|santham|menmai)\b/gi,
      /(அமைதி|நிம்மதி|சாந்தம்|ஆறுதல்|மென்மை)/gu,
      /[🕊️🌊🌿🌙🤍]/gu,
    ],
  },
  {
    emotion: 'happiness',
    weight: 1.2,
    patterns: [
      /\b(happy|joy|joyful|delight|smile|laugh|wonderful|amazing|bright|sunshine|cheerful|glad|lucky to have)\b/gi,
      /\b(santhosham|magizhchi|sirippu|inbam|romba nalla)\b/gi,
      /(சந்தோஷம்|மகிழ்ச்சி|சிரிப்பு|இன்பம்|மகிழ்வோடு)/gu,
      /[😊😄😁🥳🌸✨]/gu,
    ],
  },
  {
    emotion: 'celebration',
    weight: 1.35,
    patterns: [
      /\b(happy birthday|birthday|anniversary|congratulations|congrats|celebrate|celebration|milestone|wedding|graduation|cheers|party|special day|wishes)\b/gi,
      /\b(pirandhanaal|vazhthukkal|vaazhthukkal|kalyana naal|celebrate)\b/gi,
      /(பிறந்தநாள்|வாழ்த்துக்கள்|திருமண நாள்|கொண்டாட்டம்|நல்வாழ்த்துக்கள்)/gu,
      /[🎂🎉🎊🎈🥂🎁🎆]/gu,
    ],
  },
];

const NEGATION_TOKENS = /\b(not|never|no|don't|dont|doesn't|didn't|won't|can't|cannot|without|stop|illai|illa|vendaam|இல்லை|வேண்டாம்|மாட்டேன்)\b/i;

function detectScripts(text: string): Array<'english' | 'tamil' | 'tanglish' | 'emoji'> {
  const scripts: Array<'english' | 'tamil' | 'tanglish' | 'emoji'> = [];
  if (/[\u0B80-\u0BFF]/.test(text)) scripts.push('tamil');
  if (/[a-zA-Z]/.test(text)) scripts.push('english');
  if (
    /\b(nanba|nanban|kadhal|kaadhal|anbe|uyire|amma|appa|machan|machi|nandri|mannichidu|santhosham|pirandhanaal|vaazhthukkal|miss panren|romba|da|di|thozhi|thanimai|nambikkai)\b/i.test(
      text
    )
  ) {
    scripts.push('tanglish');
  }
  if (/[\p{Extended_Pictographic}]/u.test(text)) scripts.push('emoji');
  return scripts.length > 0 ? scripts : ['english'];
}

function getRelationshipDynamic(input: VideoInputPayload): EmotionAnalysis['relationshipDynamic'] {
  const rel = `${input.relationshipCategory} ${input.relationship}`.toLowerCase();
  if (/lover|partner|husband|wife|boyfriend|girlfriend|spouse|fiance|crush|காதல|கணவன்|மனைவி/.test(rel)) {
    return 'romantic_intimacy';
  }
  if (/best friend|friend|buddy|pal|nanban|thozhi|நண்ப/.test(rel)) {
    return 'platonic_companionship';
  }
  if (/mother|father|brother|sister|son|daughter|relative|amma|appa|mom|dad|parent|family|அம்மா|அப்பா|சகோதர|மகன்|மகள்/.test(rel)) {
    return 'familial_warmth';
  }
  if (/teacher|mentor|colleague|guru|boss|professor|ஆசிரியர்|பணியாளர்/.test(rel)) {
    return 'respectful_gratitude';
  }
  if (/missing|far|distance/.test(`${input.purpose} ${input.occasion}`.toLowerCase())) {
    return 'distant_longing';
  }
  if (/birthday|anniversary|celebrat|graduation|festival/.test(`${input.purpose} ${input.occasion}`.toLowerCase())) {
    return 'celebratory_bond';
  }
  return 'romantic_intimacy';
}

function applyContextualClauseAnalysis(input: VideoInputPayload): Record<EmotionCategory, number> {
  const scores: Record<EmotionCategory, number> = {
    love_romance: 0,
    missing_someone: 0,
    happiness: 0,
    sadness: 0,
    loneliness: 0,
    heartbreak: 0,
    anger: 0,
    gratitude: 0,
    apology: 0,
    forgiveness: 0,
    hope: 0,
    motivation: 0,
    nostalgia: 0,
    friendship: 0,
    peace: 0,
    celebration: 0,
    mixed_emotions: 0,
  };

  // Split into sentence/clause units for polarity & negation awareness (analysis only; never alters stored text!)
  const clauses = input.originalMessage
    .split(/[.!?\n,;—–]+/)
    .map((c) => c.trim())
    .filter(Boolean);

  clauses.forEach((clause, idx) => {
    const isLaterClause = idx >= Math.floor(clauses.length * 0.5);
    const recencyMultiplier = isLaterClause ? 1.2 : 1.0;

    for (const rule of EMOTION_LEXICON) {
      let hits = 0;
      for (const rx of rule.patterns) {
        const matches = clause.match(rx);
        if (matches) hits += matches.length;
      }
      if (hits === 0) continue;

      // Contextual negation check (e.g., "never lonely", "don't be sad", "not angry anymore")
      const hasNegation = NEGATION_TOKENS.test(clause);
      if (hasNegation) {
        if (rule.emotion === 'loneliness' && /(never|not|no longer).{0,18}(alone|lonely)/i.test(clause)) {
          scores.love_romance += 1.0 * recencyMultiplier;
          scores.peace += 0.9 * recencyMultiplier;
          continue;
        }
        if (rule.emotion === 'sadness' && /(don't|dont|never|stop|no).{0,18}(cry|sad|tears)/i.test(clause)) {
          scores.hope += 1.1 * recencyMultiplier;
          scores.peace += 0.8 * recencyMultiplier;
          continue;
        }
        if (rule.emotion === 'anger' && /(not|no longer|never).{0,18}(angry|mad)/i.test(clause)) {
          scores.forgiveness += 1.2 * recencyMultiplier;
          scores.peace += 0.8 * recencyMultiplier;
          continue;
        }
      }

      scores[rule.emotion] += hits * rule.weight * recencyMultiplier;
    }
  });

  // Factor Purpose + Occasion + Relationship context heavily (real context, not raw keyword matching)
  const metaText = `${input.purposeCategory} ${input.purpose} ${input.occasionCategory} ${input.occasion} ${input.optional.extraPersonalContext || ''}`.toLowerCase();

  if (/birthday|anniversary|graduation|milestone|festival|celebrat/.test(metaText)) {
    scores.celebration += 2.1;
    scores.happiness += 1.3;
  }
  if (/love confession|valentine|anniversary|romantic|propos|engage|marry/.test(metaText)) {
    scores.love_romance += 2.5;
  }
  if (/missing|long distance/.test(metaText)) {
    scores.missing_someone += 2.4;
    scores.nostalgia += 1.0;
  }
  if (/apology|reconciliation/.test(metaText)) {
    scores.apology += 2.5;
    scores.hope += 0.9;
  }
  if (/thank you|gratitude|appreciation|mother|father/.test(metaText)) {
    scores.gratitude += 2.4;
  }
  if (/motivation/.test(metaText)) {
    scores.motivation += 2.4;
    scores.hope += 1.2;
  }
  if (/farewell|new chapter/.test(metaText)) {
    scores.nostalgia += 1.7;
    scores.missing_someone += 1.2;
    scores.hope += 1.0;
  }
  if (/friendship/.test(metaText)) {
    scores.friendship += 2.4;
    scores.happiness += 1.0;
  }

  // Relationship inflection
  const rel = getRelationshipDynamic(input);
  if (rel === 'romantic_intimacy') scores.love_romance += 1.2;
  if (rel === 'platonic_companionship') scores.friendship += 1.4;
  if (rel === 'familial_warmth') {
    scores.gratitude += 0.9;
    scores.peace += 0.6;
  }
  if (rel === 'respectful_gratitude') {
    scores.gratitude += 1.5;
    scores.motivation += 0.6;
  }

  // Optional personal context nuance
  const opt = `${input.optional.appearanceOrCharacter || ''} ${input.optional.extraPersonalContext || ''}`.toLowerCase();
  if (/rain|ocean|sea|beach|stars|moon/.test(opt)) {
    scores.nostalgia += 0.5;
    scores.peace += 0.5;
  }

  return scores;
}

function computeCreativeSeed(input: VideoInputPayload): number {
  const digest = crypto
    .createHash('sha256')
    .update(`${input.originalMessage}|${input.recipientName}|${input.relationship}|${input.occasion}|${Date.now() % 97}`)
    .digest();
  return digest.readUInt32BE(0) + crypto.randomInt(0, 100000);
}

function chooseStoryStructure(
  primary: EmotionCategory,
  dynamic: EmotionAnalysis['relationshipDynamic'],
  input: VideoInputPayload,
  seed: number
): NarrativeStoryStructure {
  if (input.optional.preferredStoryStructure && input.optional.preferredStoryStructure !== 'auto') {
    return input.optional.preferredStoryStructure;
  }
  const fullContext = `${input.purpose} ${input.occasion} ${input.originalMessage} ${input.optional.extraPersonalContext || ''}`.toLowerCase();
  if (/dream|magic|fantasy|kingdom|castle|princess|prince|wonderland|fairytale|future|space|galaxy|ai|sci/.test(fullContext)) {
    return 'fantasy_odyssey';
  }
  if (/propos|marry|sorry|apolog|miss|distant|years|far away|goodbye|farewell/.test(fullContext)) {
    return seed % 2 === 0 ? 'short_film_arc' : 'character_journey';
  }
  if (primary === 'celebration' || primary === 'happiness' || dynamic === 'celebratory_bond') {
    return seed % 2 === 0 ? 'cinematic_montage' : 'short_film_arc';
  }
  if (primary === 'gratitude' || primary === 'peace' || primary === 'nostalgia') {
    return seed % 2 === 0 ? 'visual_poetry' : 'character_journey';
  }
  const pool: NarrativeStoryStructure[] = ['short_film_arc', 'visual_poetry', 'character_journey', 'cinematic_montage'];
  return pool[seed % pool.length];
}

function collectOptionalMemoryText(input: VideoInputPayload): string {
  const opt = input.optional || {};
  return [
    opt.appearanceOrCharacter,
    opt.extraPersonalContext,
    opt.personalMemories,
    opt.specialMoments,
    opt.favouritePlaces,
    opt.importantDates,
    opt.personalNicknames,
    opt.sharedExperiences,
    opt.recipientSpecialDetails,
  ]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .join(' ');
}

function chooseVisualDirection(
  primary: EmotionCategory,
  secondary: EmotionCategory | null,
  dynamic: EmotionAnalysis['relationshipDynamic'],
  input: VideoInputPayload,
  variantSeed: number
): {
  environment: VisualEnvironment;
  style: AnimationStyle;
  palette: ColorPaletteId;
  lighting: LightingMood;
  music: MusicTrackId;
  arc: EmotionAnalysis['emotionalArc'];
  conceptNote: string;
} {
  const optText = collectOptionalMemoryText(input).toLowerCase();
  const preferredStyle =
    input.optional.preferredVisualStyle && input.optional.preferredVisualStyle !== 'auto'
      ? input.optional.preferredVisualStyle
      : null;

  let environment: VisualEnvironment = 'cherry_blossom_breeze';
  let style: AnimationStyle = preferredStyle || 'cinematic_watercolor';
  let palette: ColorPaletteId = 'rose_amber';
  let lighting: LightingMood = 'candlelight_warm';
  let music: MusicTrackId = 'moonlit_piano';
  let arc: EmotionAnalysis['emotionalArc'] = 'steady_warm';
  let conceptNote = 'Custom multi-world animated storytelling tailored to your relationship and message.';

  const fullContext = `${optText} ${input.purpose} ${input.occasion} ${input.originalMessage}`.toLowerCase();
  const isProposal = /propos|marry|engagement|will you|spend my life|forever yours/.test(fullContext);

  const pickBySeed = <T,>(arr: T[], salt = 0): T => arr[(variantSeed + salt) % arr.length];

  if (primary === 'celebration' || primary === 'happiness') {
    environment = pickBySeed<VisualEnvironment>(['sunlit_beach', 'festive_sparkle', 'emerald_waterfall', 'cherry_blossom_breeze']);
    style = preferredStyle || pickBySeed<AnimationStyle>(['luminous_vector', 'celestial_glow', 'dreamy_heart_bokeh']);
    palette = pickBySeed<ColorPaletteId>(['sunlit_sky_azure', 'golden_honey', 'spring_pastel_bloom', 'peach_blossom']);
    lighting = palette === 'sunlit_sky_azure' ? 'golden_hour' : 'festive_radiant';
    music = pickBySeed<MusicTrackId>(['starlight_celebration', 'golden_dawn_acoustic', 'grand_cinema_orchestra']);
    arc = 'joyful_crescendo';
    conceptNote = 'Radiant daylight & festive horizons celebrating warm joy and milestone energy.';
  } else if (primary === 'love_romance') {
    environment = isProposal
      ? pickBySeed<VisualEnvironment>(['cherry_blossom_breeze', 'lantern_dusk', 'fantasy_kingdom', 'candlelight_garden'])
      : dynamic === 'romantic_intimacy'
        ? pickBySeed<VisualEnvironment>(['sunlit_beach', 'cherry_blossom_breeze', 'rainy_neon_street', 'starry_shoreline', 'candlelight_garden', 'fantasy_kingdom'])
        : pickBySeed<VisualEnvironment>(['cherry_blossom_breeze', 'golden_meadow', 'emerald_waterfall']);
    style = preferredStyle || pickBySeed<AnimationStyle>(['cinematic_watercolor', 'celestial_glow', 'petal_storm_romance', 'dreamy_heart_bokeh']);
    palette = pickBySeed<ColorPaletteId>(['rose_amber', 'spring_pastel_bloom', 'peach_blossom', 'crimson_sunset', 'sunlit_sky_azure']);
    lighting = palette === 'spring_pastel_bloom' || palette === 'sunlit_sky_azure' ? 'golden_hour' : 'candlelight_warm';
    music = pickBySeed<MusicTrackId>(['velvet_romance', 'eternal_proposal_harp', 'grand_cinema_orchestra']);
    arc = isProposal ? 'joyful_crescendo' : 'steady_warm';
    conceptNote = 'Expressive romantic visual journey moving smoothly across scenery, close-up expressions, and light transitions.';
  } else if (primary === 'missing_someone' || primary === 'nostalgia') {
    environment = pickBySeed<VisualEnvironment>(['rainy_neon_street', 'rainy_window', 'cozy_indoor_window', 'starry_shoreline']);
    style = preferredStyle || pickBySeed<AnimationStyle>(['studio_dusk', 'velvet_film_grain', 'cinematic_watercolor']);
    palette = pickBySeed<ColorPaletteId>(['midnight_sapphire', 'hearth_amber_home', 'violet_twilight']);
    lighting = environment === 'cozy_indoor_window' ? 'candlelight_warm' : 'moonlit_silver';
    music = pickBySeed<MusicTrackId>(['moonlit_piano', 'lofi_twilight_chill', 'sacred_dusk_violin']);
    arc = 'bittersweet_lift';
    conceptNote = 'Quiet longing across distance transforming through memory light into a warm reunion.';
  } else if (primary === 'sadness' || primary === 'loneliness' || primary === 'heartbreak') {
    environment = pickBySeed<VisualEnvironment>(['rainy_neon_street', 'rainy_window', 'cozy_indoor_window', 'monsoon_rooftop']);
    style = preferredStyle || pickBySeed<AnimationStyle>(['studio_dusk', 'velvet_film_grain']);
    palette = pickBySeed<ColorPaletteId>(['violet_twilight', 'midnight_sapphire', 'hearth_amber_home']);
    lighting = 'soft_rain_overcast';
    music = 'rain_ocean_sanctuary';
    arc = secondary === 'hope' || secondary === 'love_romance' ? 'bittersweet_lift' : 'melancholic_deep';
    conceptNote = 'Reflective rain atmosphere softening gently into comforting presence and warmth.';
  } else if (primary === 'apology' || primary === 'forgiveness' || primary === 'anger') {
    environment = primary === 'anger' ? 'rainy_neon_street' : pickBySeed<VisualEnvironment>(['monsoon_rooftop', 'emerald_waterfall', 'cherry_blossom_breeze']);
    style = preferredStyle || 'minimalist_gold';
    palette = primary === 'anger' ? 'crimson_sunset' : pickBySeed<ColorPaletteId>(['spring_pastel_bloom', 'violet_twilight']);
    lighting = 'candlelight_warm';
    music = 'sacred_dusk_violin';
    arc = 'apology_to_hope';
    conceptNote = 'Storm mist clearing smoothly into falling petals and sincere reconciliation.';
  } else if (primary === 'gratitude' || primary === 'peace') {
    environment =
      dynamic === 'familial_warmth'
        ? pickBySeed<VisualEnvironment>(['cozy_indoor_window', 'mountain_temple_dawn', 'golden_meadow'])
        : dynamic === 'respectful_gratitude'
          ? pickBySeed<VisualEnvironment>(['mountain_temple_dawn', 'aurora_summit'])
          : dynamic === 'romantic_intimacy'
            ? pickBySeed<VisualEnvironment>(['cherry_blossom_breeze', 'candlelight_garden', 'starry_shoreline'])
            : pickBySeed<VisualEnvironment>(['sunlit_beach', 'emerald_waterfall', 'golden_meadow']);
    style = preferredStyle || 'cinematic_watercolor';
    palette =
      environment === 'cozy_indoor_window'
        ? 'hearth_amber_home'
        : pickBySeed<ColorPaletteId>(['sunlit_sky_azure', 'emerald_mist', 'golden_honey', 'spring_pastel_bloom']);
    lighting = environment === 'cozy_indoor_window' ? 'candlelight_warm' : 'golden_hour';
    music = dynamic === 'romantic_intimacy' ? 'velvet_romance' : 'golden_dawn_acoustic';
    arc = 'calm_reflective';
    conceptNote = 'Serene natural cascades and warm light celebrating heartfelt gratitude and peace.';
  } else if (primary === 'motivation' || primary === 'hope') {
    environment = pickBySeed<VisualEnvironment>(['futuristic_skyline', 'emerald_waterfall', 'aurora_summit', 'sunlit_beach']);
    style = preferredStyle || pickBySeed<AnimationStyle>(['celestial_glow', 'luminous_vector']);
    palette = environment === 'futuristic_skyline' ? 'cyber_neon_indigo' : pickBySeed<ColorPaletteId>(['sunlit_sky_azure', 'golden_honey']);
    lighting = environment === 'futuristic_skyline' ? 'neon_twilight_flare' : 'golden_hour';
    music = pickBySeed<MusicTrackId>(['golden_dawn_acoustic', 'grand_cinema_orchestra']);
    arc = 'joyful_crescendo';
    conceptNote = 'Ascending vistas and luminous horizons channeling courage, clarity, and forward momentum.';
  } else if (primary === 'friendship') {
    environment = pickBySeed<VisualEnvironment>(['sunlit_beach', 'rainy_neon_street', 'golden_meadow', 'emerald_waterfall']);
    style = preferredStyle || 'luminous_vector';
    palette = environment === 'rainy_neon_street' ? 'cyber_neon_indigo' : pickBySeed<ColorPaletteId>(['sunlit_sky_azure', 'crimson_sunset', 'spring_pastel_bloom']);
    lighting = environment === 'rainy_neon_street' ? 'neon_twilight_flare' : 'golden_hour';
    music = pickBySeed<MusicTrackId>(['golden_dawn_acoustic', 'starlight_celebration', 'lofi_twilight_chill']);
    arc = 'steady_warm';
    conceptNote = 'Playful adventure through open beaches, city lights, and loyal camaraderie.';
  } else if (primary === 'mixed_emotions') {
    environment = pickBySeed<VisualEnvironment>(['rainy_window', 'emerald_waterfall', 'cozy_indoor_window', 'fantasy_kingdom']);
    style = preferredStyle || 'studio_dusk';
    palette = pickBySeed<ColorPaletteId>(['spring_pastel_bloom', 'violet_twilight', 'hearth_amber_home']);
    lighting = 'candlelight_warm';
    music = 'sacred_dusk_violin';
    arc = 'bittersweet_lift';
    conceptNote = 'Layered bittersweet visuals shifting from quiet reflection into luminous hope.';
  }

  // Personal context overrides when user explicitly describes scenery
  if (/waterfall|stream|cascade|valley/.test(fullContext)) {
    environment = 'emerald_waterfall';
    palette = 'sunlit_sky_azure';
  } else if (/city|street|neon|traffic|drive|cafe|urban/.test(fullContext)) {
    environment = 'rainy_neon_street';
    palette = 'cyber_neon_indigo';
  } else if (/castle|kingdom|fantasy|fairy|magic|wonderland/.test(fullContext)) {
    environment = 'fantasy_kingdom';
    palette = 'spring_pastel_bloom';
  } else if (/future|cyber|sci-fi|hologram|galaxy|orbit/.test(fullContext)) {
    environment = 'futuristic_skyline';
    palette = 'cyber_neon_indigo';
  } else if (/home|indoor|room|fireplace|hearth|couch|sofa/.test(fullContext)) {
    environment = 'cozy_indoor_window';
    palette = 'hearth_amber_home';
  } else if (/beach|ocean|sea|shore|marina|waves/.test(fullContext)) {
    environment = /night|moon|star/.test(fullContext) ? 'starry_shoreline' : 'sunlit_beach';
    if (environment === 'sunlit_beach') palette = 'sunlit_sky_azure';
  } else if (/rain|monsoon|umbrella|window/.test(optText)) environment = 'rainy_window';
  else if (/lantern|sky|festival|lights/.test(optText)) environment = 'lantern_dusk';
  else if (/mountain|aurora|summit|hilltop/.test(optText)) environment = 'aurora_summit';
  else if (/flower|cherry|sakura|blossom|garden|spring|rose/.test(optText)) environment = 'cherry_blossom_breeze';
  else if (/meadow|field|sunset|nature|birds/.test(optText)) environment = 'golden_meadow';
  else if (/firework|party|rooftop|sparkle/.test(optText)) environment = 'festive_sparkle';

  // Differentiate identical message for romantic partner vs best friend vs parent/teacher!
  if (dynamic === 'platonic_companionship' && (environment === 'starry_shoreline' || environment === 'candlelight_garden')) {
    environment = pickBySeed<VisualEnvironment>(['sunlit_beach', 'golden_meadow', 'emerald_waterfall']);
    palette = 'sunlit_sky_azure';
    lighting = 'golden_hour';
    if (music === 'velvet_romance') music = 'golden_dawn_acoustic';
  }
  if (dynamic === 'familial_warmth' && palette === 'rose_amber') {
    palette = environment === 'cozy_indoor_window' ? 'hearth_amber_home' : 'golden_honey';
  }
  if (dynamic === 'respectful_gratitude') {
    style = preferredStyle || 'minimalist_gold';
    if (palette === 'rose_amber') palette = 'emerald_mist';
  }

  // Map expanded style presets into cohesive base environment/lighting/animation mood defaults when user picks 'auto' sub-settings
  if (preferredStyle === 'fantasy_animation') {
    environment = input.optional.preferredEnvironment && input.optional.preferredEnvironment !== 'auto'
      ? input.optional.preferredEnvironment
      : 'fantasy_kingdom';
  } else if (preferredStyle === 'watercolor_animation') {
    environment = input.optional.preferredEnvironment && input.optional.preferredEnvironment !== 'auto'
      ? input.optional.preferredEnvironment
      : 'cherry_blossom_breeze';
  } else if (preferredStyle === 'traditional_indian_art') {
    environment = input.optional.preferredEnvironment && input.optional.preferredEnvironment !== 'auto'
      ? input.optional.preferredEnvironment
      : 'mountain_temple_dawn';
  }

  // Honor explicit visual preferences chosen by the user
  if (input.optional.preferredEnvironment && input.optional.preferredEnvironment !== 'auto') {
    environment = input.optional.preferredEnvironment;
  }
  if (input.optional.preferredPalette && input.optional.preferredPalette !== 'auto') {
    palette = input.optional.preferredPalette;
  }
  if (input.optional.preferredLighting && input.optional.preferredLighting !== 'auto') {
    lighting = input.optional.preferredLighting;
  }

  return { environment, style, palette, lighting, music, arc, conceptNote };
}

function pickFreshLine(pool: string[], exclude?: string): string {
  const filtered = exclude ? pool.filter((line) => line !== exclude) : pool;
  const candidates = filtered.length > 0 ? filtered : pool;
  return candidates[crypto.randomInt(candidates.length)];
}

function generateWelcomeAndClosing(
  input: VideoInputPayload,
  primary: EmotionCategory,
  dynamic: EmotionAnalysis['relationshipDynamic'],
  opts?: { excludeClosingEn?: string; excludeClosingTa?: string }
): {
  welcomeEn: string;
  welcomeTa: string;
  closingEn: string;
  closingTa: string;
} {
  const name = input.recipientName.trim();
  const occ = input.occasion.trim();
  const metaLower = `${input.purpose} ${input.occasion} ${input.originalMessage}`.toLowerCase();
  const isProposal = /propos|marry|engagement|will you|forever yours|spend my life|kalyanam|💍/.test(metaLower);

  let welcomeEnPool = [
    `A quiet moment crafted with deep care for ${name} — ${occ}.`,
    `Someone gathered their truest words into a living keepsake for you, ${name}.`,
    `Step inside a memory woven softly just for ${name} on ${occ}.`,
  ];
  let welcomeTaPool = [
    `${name} அவர்களுக்காக அன்புடன் உருவாக்கப்பட்ட ஒரு சிறப்பான தருணம் — ${occ}.`,
    `${name}, உங்கள் இதயத்திற்காக மட்டுமே அன்பால் நெய்யப்பட்ட ஒரு அழகான நினைவுப் பரிசு.`,
    `இந்த ${occ} தருணத்தில் ${name}-க்காக காத்திருக்கும் உயிரோட்டமான வாழ்த்துப் பயணம்.`,
  ];
  let closingEnPool = [
    `Carried across every frame with enduring care for ${name}.`,
    `May these words stay bright inside every tomorrow, ${name}.`,
    `Always cherished in thought, today and beyond, ${name}.`,
    `Held with warmth that never fades, ${name}.`,
    `A quiet echo of how deeply you matter, ${name}.`,
  ];
  let closingTaPool = [
    `${name} அவர்களுக்கான அன்பும் நினைவுகளும் என்றும் நிலைத்திருக்கும்.`,
    `எல்லா நாட்களிலும் இந்த வார்த்தைகளின் அன்பு உங்களோடு ஒளிரட்டும், ${name}.`,
    `நேரம் கடந்து செல்லும் போதும் மாறாத அன்புடன், ${name}.`,
    `என்றென்றும் இதயத்தில் பசுமையாக வாழும் அன்புப் பரிசு, ${name}.`,
  ];

  if (isProposal) {
    welcomeEnPool = [
      `Dear ${name}, someone is gathering every ounce of love to ask you something unforgettable.`,
      `${name}, open gently — inside waits a question meant for a lifetime.`,
      `Tonight belongs to our hearts, ${name} — press play for something sacred waiting inside.`,
      `For ${name} — every heartbeat in this little film leads to one breathless question.`,
    ];
    welcomeTaPool = [
      `அன்புள்ள ${name}, வாழ்க்கையின் மிக அழகான கேள்வியுடன் ஒரு இதயம் உள்ளே காத்திருக்கிறது.`,
      `${name}, காலம் முழுவதும் உடன் நடக்க விரும்பும் ஒரு அன்பின் அழைப்பு உள்ளே உள்ளது.`,
      `என் உயிரான ${name}-க்கு, இதயத்தின் ஆழத்திலிருந்து உருவான ஒரு காதல் தருணம்.`,
    ];
    closingEnPool = [
      `One question, two hearts, and a whole lifetime waiting for your answer, ${name}.`,
      `No ring could shine brighter than choosing every tomorrow with you, ${name}.`,
      `Walk beside me through every sunrise yet to come, ${name}.`,
      `My hand, my heart, and my forever wait quietly right here for you, ${name}.`,
      `Wherever life leads next, I only want to arrive there holding your hand, ${name}.`,
      `Say yes to a thousand ordinary mornings made magical together, ${name}.`,
    ];
    closingTaPool = [
      `என் கைகோர்த்து வாழ்நாள் முழுவதும் என்னோடு நடந்து வருவாயா, ${name}?`,
      `ஆயிரம் கனவுகளும் ஒரே பதிலுக்காக உன்னிடம் காத்திருக்கின்றன, ${name}.`,
      `காலம் முழுவதும் உன் அருகில் வாழ்வதே என் ஒரே ஆசை, ${name}.`,
      `இதயம் துடிக்கும் வரை உன் பெயரே என் வாழ்வின் இசையாகட்டும், ${name}.`,
      `இன்று முதல் எல்லா நாளைகளும் நமக்காக மலரட்டும், ${name}.`,
    ];
  } else if (primary === 'love_romance' && dynamic === 'romantic_intimacy') {
    welcomeEnPool = [
      `For ${name}, on this ${occ} — someone poured their heart into every word waiting inside.`,
      `A quiet love letter animated just for ${name}.`,
      `Pause the world for a minute, ${name} — this belongs only to the two of us.`,
      `For ${name} — glowing softly beneath every frame is love meant only for you.`,
    ];
    welcomeTaPool = [
      `அன்புள்ள ${name} அவர்களுக்கு, இந்த ${occ} தருணத்தில் — இதயத்திலிருந்து உருவான வார்த்தைகள் உள்ளே காத்திருக்கின்றன.`,
      `${name}, வார்த்தைகளில் அடங்காத என் அன்பின் அனிமேஷன் வடிவம் உங்களுக்காக.`,
      `நம் அன்பின் அழகைச் சொல்லும் ஒரு சிறிய திரையரங்கம் உங்களுக்காக, ${name}.`,
    ];
    closingEnPool = [
      `Some feelings belong to a lifetime, quietly glowing just for you, ${name}.`,
      `Every season feels softer knowing you are my favorite chapter, ${name}.`,
      `In every crowded room and silent sky, my heart still reaches for you, ${name}.`,
      `You are the quiet miracle inside all my ordinary days, ${name}.`,
      `Loved beyond distance, beyond time, and beyond every syllable, ${name}.`,
      `May you always feel how endlessly adored you are, ${name}.`,
    ];
    closingTaPool = [
      `${name}, சில அன்புகள் காலத்தைத் தாண்டி இதயத்தில் ஒளிவீசிக்கொண்டே இருக்கும்.`,
      `என் எல்லா சிரிப்புக்கும் அமைதிக்கும் நீயே காரணம், ${name}.`,
      `வானம் மாறினாலும் என் மனதில் உன் இடம் எப்போதும் மாறாது, ${name}.`,
      `ஒவ்வொரு நாளும் உன்னோடு இருப்பதே மிகப்பெரிய வரம், ${name}.`,
      `வார்த்தைகளால் அளவிட முடியாத அன்போடு என்றென்றும் உன்னோடு, ${name}.`,
    ];
  } else if (primary === 'missing_someone' || primary === 'nostalgia') {
    welcomeEnPool = [
      `Even across distance and time, ${name}, you remain close in thought on this ${occ}.`,
      `Miles cannot quiet how much you are remembered today, ${name}.`,
      `A gentle lantern sent across the distance just for you, ${name}.`,
    ];
    welcomeTaPool = [
      `தூரமும் நேரமும் பிரித்தாலும், ${name}, இந்த ${occ} தருணத்தில் என் நினைவுகளில் நீங்களே நிறைந்திருக்கிறீர்கள்.`,
      `கண்கள் காணா தூரத்தில் இருந்தாலும், மனதின் மிக அருகில் நீங்களே இருக்கிறீர்கள், ${name}.`,
    ];
    closingEnPool = [
      `No distance dims a bond that lives quietly inside every memory, ${name}.`,
      `Until we meet under the same sky again, keep glowing gently, ${name}.`,
      `Wherever you are tonight, a part of home is always waiting with you, ${name}.`,
      `Time moves swiftly, yet every memory we share stays golden, ${name}.`,
      `Miles apart in space, never a heartbeat apart in spirit, ${name}.`,
    ];
    closingTaPool = [
      `எவ்வளவு தூரமிருந்தாலும், உண்மையான நினைவுகள் எப்போதும் அருகிலேயே இருக்கும், ${name}.`,
      `நாம் மீண்டும் சந்திக்கும் நாள் வரை இந்த நினைவுகள் துணை நிற்கட்டும், ${name}.`,
      `காலம் ஓடினாலும் நாம் பகிர்ந்த தருணங்கள் என்றும் பொன்னானவை, ${name}.`,
      `தூரம் நம்மைப் பிரித்தாலும் அன்பு எப்போதும் இணைத்தே வைக்கும், ${name}.`,
    ];
  } else if (primary === 'apology' || primary === 'forgiveness') {
    welcomeEnPool = [
      `Dear ${name}, someone is reaching out honestly with humility and care.`,
      `${name}, please open this quiet message spoken straight from a humble heart.`,
      `An honest olive branch waiting gently for you, ${name}.`,
    ];
    welcomeTaPool = [
      `அன்புள்ள ${name}, உண்மையான மனவருத்தத்துடனும் அன்புடனும் ஒரு செய்தி உங்களுக்காக காத்திருக்கிறது.`,
      `மனதின் ஆழத்திலிருந்து நேர்மையோடு கேட்கும் ஒரு அமைதியான மன்னிப்பு, ${name}.`,
    ];
    closingEnPool = [
      `With sincere humility and hope for peace between our hearts, ${name}.`,
      `Healing begins gently wherever honesty meets grace, ${name}.`,
      `Thank you for listening — may tomorrow feel softer for both of us, ${name}.`,
      `No pride stands taller than how deeply I value us, ${name}.`,
      `Holding out patience, respect, and quiet care whenever you are ready, ${name}.`,
    ];
    closingTaPool = [
      `உண்மையான மன்னிப்பும் அமைதியான புதிய தொடக்கமும் மலரட்டும், ${name}.`,
      `மனக் கசப்புகள் நீங்கி மீண்டும் அன்பின் ஒளி பிறக்கட்டும், ${name}.`,
      `உன் அமைதிக்காகவும் நம் உறவிற்காகவும் மனதாரக் காத்திருக்கிறேன், ${name}.`,
      `தவறுகளைத் தாண்டி அன்பு எப்போதும் வெல்லட்டும், ${name}.`,
    ];
  } else if (primary === 'celebration' || primary === 'happiness') {
    welcomeEnPool = [
      `Happy ${occ}, ${name}! A glowing animated keepsake has been prepared just for you.`,
      `Celebration time, ${name}! Open your personalized starry surprise inside.`,
      `Cheers to you on ${occ}, ${name} — let’s celebrate every bright moment!`,
    ];
    welcomeTaPool = [
      `இனிய ${occ} வாழ்த்துக்கள், ${name}! உங்களுக்காகவே உருவாக்கப்பட்ட வண்ணமயமான நினைவுப் பரிசு உள்ளே காத்திருக்கிறது.`,
      `மகிழ்ச்சி நிறைந்த ${occ} நல்வாழ்த்துக்கள், ${name}! உள்ளே ஒரு அழகான சர்ப்ரைஸ் காத்திருக்கிறது.`,
    ];
    closingEnPool = [
      `May this chapter bring you radiant joy, warmth, and unforgettable light, ${name}.`,
      `Here is to another year of laughter, courage, and glowing dreams, ${name}!`,
      `Keep sparkling brighter with every season that arrives, ${name}.`,
      `May your heart always stay as vibrant as today’s celebration, ${name}.`,
      `Wishing you endless reasons to smile from ear to ear, ${name}.`,
    ];
    closingTaPool = [
      `உங்கள் வாழ்க்கையின் ஒவ்வொரு நாளும் ஒளியாலும் மகிழ்ச்சியாலும் நிறையட்டும், ${name}.`,
      `இந்த இனிய நாள் போலவே உங்கள் எதிர்காலமும் வண்ணமயமாக மலரட்டும், ${name}!`,
      `எல்லா கனவுகளும் நனவாகி சிரிப்போடு வாழ மனமார்ந்த வாழ்த்துக்கள், ${name}.`,
      `வெற்றியும் சந்தோஷமும் என்றும் உங்கள் பக்கம் நிற்கட்டும், ${name}.`,
    ];
  } else if (primary === 'gratitude') {
    welcomeEnPool = [
      `Dear ${name}, a heartfelt tribute of gratitude awaits you for ${occ}.`,
      `${name}, open this quiet token of deep appreciation made just for you.`,
    ];
    welcomeTaPool = [
      `மதிப்பிற்குரிய ${name}, உங்கள் அன்பிற்கும் உதவிக்கும் நன்றி சொல்லும் ஒரு நெகிழ்வான காட்சி காத்திருக்கிறது.`,
      `${name}, உங்கள் தியாகத்திற்கும் அன்பிற்கும் என் மனமார்ந்த நன்றிப் பரிசு உள்ளே உள்ளது.`,
    ];
    closingEnPool = [
      `Thank you for being a quiet pillar of light and kindness, ${name}.`,
      `Your kindness left fingerprints on every good step I take, ${name}.`,
      `Words rarely capture gratitude this deep — thank you for everything, ${name}.`,
      `Grateful today and always for your steady warmth and grace, ${name}.`,
    ];
    closingTaPool = [
      `உங்கள் அன்பிற்கும் வழிகாட்டுதலுக்கும் என்றென்றும் மனமார்ந்த நன்றி, ${name}.`,
      `என் வாழ்வின் சிறந்த வழிகாட்டியாக இருந்ததற்கு கோடி நன்றிகள், ${name}.`,
      `உங்கள் கருணையும் அரவணைப்பும் என்றும் மறக்க முடியாதவை, ${name}.`,
    ];
  } else if (primary === 'friendship') {
    welcomeEnPool = [
      `Hey ${name}, here’s an animated celebration of a friendship that truly matters.`,
      `To a friend like family, ${name} — hit play for a tribute straight from the heart!`,
    ];
    welcomeTaPool = [
      `ஹே ${name}, நம் அழகான நட்பைக் கொண்டாடும் ஒரு சிறப்பான அனிமேஷன் பரிசு உங்களுக்காக!`,
      `உயிர் நண்பா ${name}, நம் நட்பின் நினைவுகளைப் போற்றும் சின்னப் பரிசு உள்ளே உள்ளது!`,
    ];
    closingEnPool = [
      `True friends turn ordinary days into lifelong golden memories, ${name}.`,
      `No matter where life takes us next, our friendship stays unshakeable, ${name}.`,
      `Grateful every single day for a bond that feels like home, ${name}.`,
      `Forever teammates through chaos, laughter, and late-night talks, ${name}!`,
    ];
    closingTaPool = [
      `உண்மையான நட்பு சாதாரண நாட்களையும் பொன்னான நினைவுகளாக மாற்றும், ${name}.`,
      `எத்தனை வருடங்கள் ஆனாலும் நம் நட்பின் சிரிப்பும் பிணைப்பும் மாறாது, ${name}!`,
      `எல்லா நேரங்களிலும் தோள் கொடுக்கும் உன்னத நட்பிற்கு நன்றி, ${name}.`,
    ];
  } else if (primary === 'sadness' || primary === 'loneliness' || primary === 'heartbreak') {
    welcomeEnPool = [
      `Dear ${name}, these words carry unspoken emotion, honesty, and quiet reflection.`,
      `${name}, let this gentle light sit beside your heart for a few quiet moments.`,
    ];
    welcomeTaPool = [
      `அன்புள்ள ${name}, வார்த்தைகளில் அடங்காத ஆழமான உணர்வுகள் உள்ளே பகிரப்பட்டுள்ளன.`,
      `${name}, மனம் அமைதியடையச் செய்யும் மென்மையான உணர்வுகள் உள்ளே காத்திருக்கின்றன.`,
    ];
    closingEnPool = [
      `Even in the quietest night, hope waits gently beyond the horizon, ${name}.`,
      `You do not walk through dark weather alone — gentle dawns are still coming, ${name}.`,
      `Be tender with your heart tonight; healing grows softly in small steps, ${name}.`,
      `Even bruised skies still learn how to paint sunrise gold again, ${name}.`,
    ];
    closingTaPool = [
      `இருண்ட இரவிற்குப் பிறகும் அமைதியான விடியல் நிச்சயம் உண்டு, ${name}.`,
      `கண்ணீருக்குப் பின்னால் நிச்சயம் ஒரு அமைதியான புன்னகை காத்திருக்கிறது, ${name}.`,
      `மனம் தளராதே — மழை முடிந்ததும் வானம் மீண்டும் ஒளிரும், ${name}.`,
    ];
  } else if (primary === 'motivation' || primary === 'hope') {
    welcomeEnPool = [
      `${name}, open this reminder of your strength, light, and everything ahead of you.`,
      `Keep believing, ${name} — something bright and encouraging awaits inside.`,
    ];
    welcomeTaPool = [
      `${name}, உங்கள் வலிமையையும் எதிர்கால நம்பிக்கையையும் நினைவூட்டும் ஒரு உற்சாகப் பரிசு உள்ளே உள்ளது.`,
      `துணிச்சலோடு முன்னேறுங்கள் ${name} — உங்களுக்கான ஊக்கப் பரிசு உள்ளே காத்திருக்கிறது!`,
    ];
    closingEnPool = [
      `Keep shining forward — your quiet courage is stronger than any storm, ${name}.`,
      `Every small courageous step builds the horizon you dream of, ${name}.`,
      `Stand tall and trust your light — your finest chapters are yet ahead, ${name}.`,
      `The mountain only looks steep until you see how far you’ve climbed, ${name}.`,
    ];
    closingTaPool = [
      `முன்னேறிச் செல்லுங்கள் — உங்கள் நம்பிக்கையும் துணிவும் எந்தப் புயலையும் வெல்லும், ${name}.`,
      `உங்கள் உழைப்பும் நம்பிக்கையும் நிச்சயம் சிகரம் தொடும், ${name}!`,
      `புதிய விடியல் உங்களுக்காகக் காத்திருக்கிறது — தொடர்ந்து ஒளிருங்கள், ${name}.`,
    ];
  }

  return {
    welcomeEn: pickFreshLine(welcomeEnPool),
    welcomeTa: pickFreshLine(welcomeTaPool),
    closingEn: pickFreshLine(closingEnPool, opts?.excludeClosingEn),
    closingTa: pickFreshLine(closingTaPool, opts?.excludeClosingTa),
  };
}

async function tryOptionalLocalOllama(
  input: VideoInputPayload,
  heuristic: EmotionAnalysis
): Promise<Partial<EmotionAnalysis> | null> {
  if (!config.ollamaModel) return null;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const prompt = `Analyze the emotional context of this personal message (DO NOT rewrite or repeat the message as altered text).
Recipient: ${input.recipientName} (${input.relationship})
Purpose: ${input.purpose}
Occasion: ${input.occasion}
Message: """${input.originalMessage}"""
Return strictly JSON with keys: contextSummaryEn, welcomeMessageEn, closingLineEn (one short heartfelt closing line separate from the message).`;

    const res = await fetch(`${config.ollamaUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: config.ollamaModel, prompt, stream: false, format: 'json' }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return null;
    const data = (await res.json()) as { response?: string };
    if (!data.response) return null;
    const parsed = JSON.parse(data.response) as {
      contextSummaryEn?: string;
      welcomeMessageEn?: string;
      closingLineEn?: string;
    };
    return {
      contextSummaryEn: parsed.contextSummaryEn || heuristic.contextSummaryEn,
      welcomeMessageEn: parsed.welcomeMessageEn || heuristic.welcomeMessageEn,
      closingLineEn: parsed.closingLineEn || heuristic.closingLineEn,
      engineSource: 'ollama_local',
    };
  } catch {
    return null;
  }
}

function chooseTypographyDirection(
  input: VideoInputPayload,
  primary: EmotionCategory,
  dynamic: EmotionAnalysis['relationshipDynamic']
): TypographyConfig {
  const opt = input.optional.preferredTypography || {};
  let fontStyle: TypographyConfig['fontStyle'] = 'elegant_cinema';
  if (primary === 'love_romance') fontStyle = dynamic === 'romantic_intimacy' ? 'romantic_serif' : 'elegant_cinema';
  else if (primary === 'friendship' || primary === 'celebration' || primary === 'happiness') fontStyle = 'modern_clean';
  else if (primary === 'missing_someone' || primary === 'nostalgia' || primary === 'apology') fontStyle = 'handwritten_script';
  else if (primary === 'motivation') fontStyle = 'bold_expressive';

  let colorTheme: TypographyConfig['colorTheme'] = 'auto_palette';
  if (primary === 'love_romance') colorTheme = 'rose_petal_gradient';
  else if (primary === 'celebration' || primary === 'gratitude' || primary === 'motivation') colorTheme = 'warm_gold_glow';
  else if (primary === 'missing_someone' || primary === 'peace') colorTheme = 'ice_silver_glow';

  let textAnimation: TypographyConfig['textAnimation'] = 'cinematic_fade';
  if (primary === 'love_romance' || primary === 'apology') textAnimation = 'soft_glow_bloom';
  else if (primary === 'friendship' || primary === 'celebration') textAnimation = 'line_slide_reveal';
  else if (primary === 'nostalgia' || primary === 'missing_someone') textAnimation = 'letter_by_letter';

  return {
    fontStyle: opt.fontStyle || fontStyle,
    fontSizeScale: opt.fontSizeScale || 'large',
    colorTheme: opt.colorTheme || colorTheme,
    textAnimation: opt.textAnimation || textAnimation,
  };
}

function buildCharacterIdentityDNA(
  input: VideoInputPayload,
  primary: EmotionCategory,
  dynamic: EmotionAnalysis['relationshipDynamic'],
  seed: number
): CharacterIdentityDNA {
  const appText = (input.optional.appearanceOrCharacter || '').toLowerCase();
  const ageText = (input.optional.recipientAge || '').toLowerCase();
  const extraText = (input.optional.extraPersonalContext || '').toLowerCase();
  const actionText = (input.optional.customActionInstructions || '').toLowerCase();
  const msgText = (input.originalMessage || '').toLowerCase();
  const rel = `${input.relationshipCategory} ${input.relationship}`.toLowerCase();
  const fullHintText = `${rel} ${appText} ${extraText} ${actionText} ${msgText}`;

  const senderGenderOpt = input.optional.senderGender || 'unspecified';
  const recipientGenderOpt = input.optional.recipientGender || 'unspecified';

  const twoGirlsHint =
    /\b(2\s*girls?|two\s*girls?|both\s*girls?|two\s*women|both\s*women|two\s*sisters?|both\s*sisters?|girls?\s*only|female\s*friends?|mother\s*(?:and|&|\+)\s*daughter|akka\s*(?:and|&)?\s*thangachi)\b|இரண்டு\s*பெண்கள்|இரு\s*பெண்கள்|அக்கா\s*தங்கை|தோழிகள்|ரெண்டு\s*பொண்ணு/.test(
      fullHintText
    );
  const twoBoysHint =
    /\b(2\s*boys?|two\s*boys?|both\s*boys?|two\s*men|both\s*men|two\s*brothers?|both\s*brothers?|boys?\s*only|guys?\s*only|male\s*friends?|father\s*(?:and|&|\+)\s*son|dad\s*(?:and|&|\+)\s*son|anna\s*(?:and|&)?\s*thambi)\b|இரண்டு\s*ஆண்கள்|இரு\s*ஆண்கள்|அண்ணன்\s*தம்பி|நண்பர்கள்|ரெண்டு\s*பசங்க/.test(
      fullHintText
    );

  const recipientFemCues =
    /\b(girl|woman|wife|girlfriend|mother|mom|amma|sister|daughter|akka|thangachi|bestie|she|her|saree|dress|braid|long hair)\b|மகள்|அம்மா|சகோதரி|மனைவி|காதலி|தோழி/.test(
      `${rel} ${appText}`
    );
  const recipientMascCues =
    /\b(boy|man|husband|boyfriend|father|dad|appa|brother|son|anna|thambi|he|him|beard|mustache)\b|மகன்|அப்பா|சகோதரன்|கணவன்|காதலன்|நண்பன்/.test(
      `${rel} ${appText}`
    );

  const recipientGenderPres: CharacterAppearanceSpec['genderPresentation'] =
    recipientGenderOpt === 'female'
      ? 'feminine'
      : recipientGenderOpt === 'male'
        ? 'masculine'
        : recipientGenderOpt === 'non_binary'
          ? 'neutral'
          : twoGirlsHint
            ? 'feminine'
            : twoBoysHint
              ? 'masculine'
              : recipientFemCues && !recipientMascCues
                ? 'feminine'
                : recipientMascCues && !recipientFemCues
                  ? 'masculine'
                  : 'neutral';

  const senderFemCues =
    /\b(i am (?:a )?(?:girl|woman|sister|mother|daughter|her sister|his sister)|your sister|your daughter|your mom|your amma|your wife|your girlfriend|my saree|my dress)\b|உன்\s*தங்கை|உன்\s*அக்கா|உன்\s*மகள்/.test(
      fullHintText
    );
  const senderMascCues =
    /\b(i am (?:a )?(?:boy|man|brother|father|son|her brother|his brother)|your brother|your son|your dad|your appa|your husband|your boyfriend)\b|உன்\s*அண்ணன்|உன்\s*தம்பி|உன்\s*மகன்/.test(
      fullHintText
    );

  let senderGenderPres: CharacterAppearanceSpec['genderPresentation'];
  if (senderGenderOpt === 'female') {
    senderGenderPres = 'feminine';
  } else if (senderGenderOpt === 'male') {
    senderGenderPres = 'masculine';
  } else if (senderGenderOpt === 'non_binary') {
    senderGenderPres = 'neutral';
  } else if (twoGirlsHint && recipientGenderPres !== 'masculine') {
    senderGenderPres = 'feminine';
  } else if (twoBoysHint && recipientGenderPres !== 'feminine') {
    senderGenderPres = 'masculine';
  } else if (senderFemCues && !senderMascCues) {
    senderGenderPres = 'feminine';
  } else if (senderMascCues && !senderFemCues) {
    senderGenderPres = 'masculine';
  } else if (dynamic === 'romantic_intimacy') {
    senderGenderPres =
      recipientGenderPres === 'feminine'
        ? 'masculine'
        : recipientGenderPres === 'masculine'
          ? 'feminine'
          : 'masculine';
  } else if (dynamic === 'platonic_companionship') {
    // Match peer friendship naturally (2 girls when female friend selected, 2 boys when male friend selected, unless cross-gender explicitly set)
    senderGenderPres =
      recipientGenderPres === 'feminine'
        ? 'feminine'
        : recipientGenderPres === 'masculine'
          ? 'masculine'
          : /\bmachan\b|\bda\b|\bbro\b|\bman\b/.test(fullHintText)
            ? 'masculine'
            : /\bdi\b|\bbestie\b|\bgirl\b/.test(fullHintText)
              ? 'feminine'
              : 'neutral';
  } else if (/sister/.test(rel)) {
    senderGenderPres = 'feminine';
  } else if (/brother/.test(rel)) {
    senderGenderPres = 'masculine';
  } else if (/mother|mom|amma/.test(rel)) {
    senderGenderPres = /\b(son|boy)\b|மகன்/.test(fullHintText) ? 'masculine' : 'feminine';
  } else if (/father|dad|appa/.test(rel)) {
    senderGenderPres = /\b(daughter|girl)\b|மகள்/.test(fullHintText) ? 'feminine' : 'masculine';
  } else {
    senderGenderPres = recipientGenderPres === 'neutral' ? 'neutral' : recipientGenderPres;
  }

  const samePair = senderGenderPres === recipientGenderPres;
  const isFestive = primary === 'celebration' || primary === 'happiness';
  const masculineTones = ['#1e293b', '#1c1917', '#312e81', '#0f766e'];
  const feminineTones = isFestive
    ? ['#be185d', '#b45309', '#4338ca', '#9f1239']
    : ['#881337', '#312e81', '#0f766e', '#7c2d12'];

  const senderHair: CharacterAppearanceSpec['hairStyle'] =
    senderGenderPres === 'feminine'
      ? 'long_flowing'
      : senderGenderPres === 'masculine'
        ? 'side_parted'
        : 'short_tapered';

  const recipientHair: CharacterAppearanceSpec['hairStyle'] = /braid/.test(appText)
    ? 'braided_waves'
    : /curl|bob/.test(appText)
      ? 'curly_bob'
      : recipientGenderPres === 'feminine'
        ? samePair
          ? 'braided_waves'
          : 'long_flowing'
        : recipientGenderPres === 'masculine'
          ? 'messy_waves'
          : 'curly_bob';

  const senderHairColor = senderGenderPres === 'feminine' ? '#2c1915' : '#141115';
  const recipientHairColor =
    recipientGenderPres === 'feminine' ? (samePair ? '#4a2b1c' : '#3a2218') : samePair ? '#241b19' : '#161217';

  const senderOutfitPrimary =
    senderGenderPres === 'feminine'
      ? feminineTones[seed % feminineTones.length]
      : masculineTones[seed % masculineTones.length];
  const recipientOutfitPrimary =
    recipientGenderPres === 'feminine'
      ? feminineTones[(seed + (samePair ? 2 : 1)) % feminineTones.length]
      : masculineTones[(seed + (samePair ? 2 : 1)) % masculineTones.length];

  const senderOutfit: CharacterAppearanceSpec['outfitStyle'] =
    senderGenderPres === 'feminine'
      ? /saree|kurti|traditional/.test(fullHintText)
        ? 'traditional_saree'
        : 'flowing_dress'
      : senderGenderPres === 'masculine'
        ? isFestive
          ? 'festive_kurta'
          : 'tailored_coat'
        : 'casual_knit';

  const recipientOutfit: CharacterAppearanceSpec['outfitStyle'] = /saree|kurti|traditional/.test(appText)
    ? 'traditional_saree'
    : /kurta|ethnic/.test(appText)
      ? 'festive_kurta'
      : /hoodie/.test(appText)
        ? 'hoodie_casual'
        : recipientGenderPres === 'feminine'
          ? 'flowing_dress'
          : recipientGenderPres === 'masculine'
            ? isFestive || samePair
              ? 'casual_knit'
              : 'tailored_coat'
            : 'casual_knit';

  const recipientIsParent = /\b(father|dad|appa|mother|mom|amma)\b|அப்பா|அம்மா/.test(rel);
  const recipientIsChild = /\b(son|daughter|child|kid|baby)\b|மகன்|மகள்/.test(`${ageText} ${rel}`);
  const childScale = recipientIsChild || /little|teen/.test(ageText) ? 0.8 : 0.96;

  const senderAgeScale = recipientIsParent
    ? 0.92
    : recipientIsChild
      ? 1.03
      : senderGenderPres === 'feminine' && recipientGenderPres === 'masculine'
        ? 0.96
        : senderGenderPres === 'masculine' && recipientGenderPres === 'feminine'
          ? 1.03
          : 1.0;

  const recipientAgeScale = recipientIsParent
    ? 1.04
    : senderGenderPres === 'feminine' && recipientGenderPres === 'masculine'
      ? 1.03
      : childScale;

  const defaultDNA: CharacterIdentityDNA = {
    consistencySeed: seed,
    sender: {
      role: 'sender',
      genderPresentation: senderGenderPres,
      skinToneHex: '#e0ab89',
      skinShadowHex: '#b87d5b',
      hairStyle: senderHair,
      hairColorHex: senderHairColor,
      outfitStyle: senderOutfit,
      outfitPrimaryHex: senderOutfitPrimary,
      outfitAccentHex: '#e5c17d',
      eyeColorHex: '#231618',
      hasGlasses: false,
      ageScale: senderAgeScale,
    },
    recipient: {
      role: 'recipient',
      genderPresentation: recipientGenderPres,
      skinToneHex: samePair ? '#ebb898' : '#e5b291',
      skinShadowHex: '#bc815e',
      hairStyle: recipientHair,
      hairColorHex: recipientHairColor,
      outfitStyle: recipientOutfit,
      outfitPrimaryHex: recipientOutfitPrimary,
      outfitAccentHex: samePair ? '#bae6fd' : '#f5d0c5',
      eyeColorHex: '#231618',
      hasGlasses: /glass|spectacle|specs/.test(appText),
      ageScale: recipientAgeScale,
    },
  };

  const customSender = input.optional.customCharacterDNA?.sender;
  const customRecipient = input.optional.customCharacterDNA?.recipient;
  return {
    consistencySeed: seed,
    sender: customSender ? { ...defaultDNA.sender, ...customSender, role: 'sender' } : defaultDNA.sender,
    recipient: customRecipient
      ? { ...defaultDNA.recipient, ...customRecipient, role: 'recipient' }
      : defaultDNA.recipient,
  };
}

function splitIncidentClauses(rawText: string): string[] {
  const quotes: string[] = [];
  const masked = rawText.replace(/(["'“‘])([\s\S]*?)\1/g, (match) => {
    const idx = quotes.length;
    quotes.push(match);
    return `__QUOTE_${idx}__`;
  });

  const normalized = masked
    .replace(/\bScene\s*\d+\s*[:.-]?\s*/gi, '\n')
    .replace(/(?:^|\n)\s*\d+\s*[.)]\s+/g, '\n')
    .replace(/^\s*(?:mudhal\s*la|modhal\s*la|muthalla|modhala|aaramathula|first\s*la|starting\s*la)\b[\s,:-]*/i, '')
    .replace(
      /\s*(?:->|;|,\s*then\s+|,\s*next\s+|then\s+|next\s+|after that\s+|later\s+|finally\s+|and then\s+|and finally\s+|(?:,\s*|\s+)(?:adhukapram|adhukku\s*apram|adhukappuram|athukapram|appuram|apram|apro|aduthu|athuthu|pinnadi|pinbu|udane|odane|kadaisiya|kadaisila|kadisiya|last\s*la|end\s*la|mudiyum\s*bodhu)\b[\s,:-]*|பிறகு\s+|அடுத்து\s+|அதுக்கப்புறம்\s+|உடனே\s+|கடைசியாக\s+)/gi,
      '\n'
    )
    .replace(/\s+and\s+(?=(?:they|he|she|one|rendu\s+perum|avanga)\s+(?:run|hug|walk|hold|kiss|dance|sit|pat|smile|laugh|cry))/gi, '\n')
    .replace(
      /,\s*(?=(?:aval|ava|avan|avar|avanga|naan|rendu\s+perum|irandu\s+perum|iruvarum|appa|amma|magal|magan|anna|thambi|akka|thangachi)\b)/gi,
      '\n'
    )
    .replace(/([.!?])\s+/g, '$1\n');

  return normalized
    .split(/\r?\n+/)
    .map((line) => line.replace(/__QUOTE_(\d+)__/g, (_, idx) => quotes[Number(idx)] || '').trim())
    .filter((line) => line.length >= 2);
}

function normalizeBeatTiming(beats: SceneBeat[]): SceneBeat[] {
  const count = Math.max(1, beats.length);
  return beats.map((b, idx) => ({
    ...b,
    sceneIndex: idx,
    phase: idx === 0 ? 'beginning' : idx === count - 1 ? 'ending' : idx === count - 2 ? 'climax' : 'middle',
    startFraction: Number((idx / count).toFixed(4)),
    endFraction: Number(((idx + 1) / count).toFixed(4)),
  }));
}

function parseCustomIncidentDescription(
  input: VideoInputPayload,
  defaultDirection: {
    environment: VisualEnvironment;
    lighting: LightingMood;
  },
  seed: number,
  dna?: CharacterIdentityDNA
): { beats: SceneBeat[]; report: InstructionFeasibilityReport } {
  const raw = (input.optional.customActionInstructions || '').trim();
  const baseVoiceNote =
    'Dialogue quotes appear as speaker captions with animated lip articulation; neural voice cloning/TTS audio synthesis is unavailable within ₹0.';

  if (!raw) {
    return {
      beats: [],
      report: {
        hasCustomInstructions: false,
        interpretedSummary: 'Automatic creative direction based on message, relationship, and occasion.',
        isAmbiguous: false,
        supportedCount: 0,
        warnings: [],
        voiceLipSyncNote: baseVoiceNote,
      },
    };
  }

  const clauses = splitIncidentClauses(raw).slice(0, 8);
  const recipientLower = input.recipientName.trim().toLowerCase();
  const warnings: string[] = [];
  const warningSet = new Set<string>();
  const addWarning = (msg: string) => {
    if (!warningSet.has(msg)) {
      warningSet.add(msg);
      warnings.push(msg);
    }
  };

  let runningEnv: VisualEnvironment = defaultDirection.environment;
  let runningLighting: LightingMood = defaultDirection.lighting;
  let runningWeather: WeatherEffectType =
    defaultDirection.environment === 'rainy_window' ||
    defaultDirection.environment === 'rainy_neon_street' ||
    defaultDirection.environment === 'monsoon_rooftop'
      ? 'rain_puddles'
      : 'fireflies';

  const beats: SceneBeat[] = clauses.map((clause, idx) => {
    const low = clause.toLowerCase();

    // Extract quoted or spoken dialogue cleanly without modifying user text (supports EN + Tamil + Tanglish "nu solran/kekkura")
    let dialogueText: string | undefined;
    let dialogueSpeaker: 'sender' | 'recipient' | undefined;
    const quotedMatch = clause.match(/["“‘']([^"”’']{2,140})["”’']/);
    if (quotedMatch) {
      dialogueText = quotedMatch[1].trim();
    } else {
      const sayMatch = clause.match(
        /(?:\bsays?\b|\bspeaks?\b|\btells?\b|\bwhispered\b|\bsolra\b|\bsolran\b|\bsolranga\b|\bsonna\b|\bsonnanga\b|\bpesura\b|\bpesuran\b|\bkekkura\b|\bkekkuran\b|\bசொல்கி(?:றாள்|றான்|றார்)|கூறுகி(?:றாள்|றான்|றார்))\s*[:,-]?\s*(.+)$/i
      );
      if (sayMatch && sayMatch[1] && !/^(?:nu|nnu|apdinu|endru)\b/i.test(sayMatch[1].trim())) {
        dialogueText = sayMatch[1].trim().slice(0, 140);
      }
    }

    const senderPres = dna?.sender.genderPresentation || 'neutral';
    const recipientPres = dna?.recipient.genderPresentation || 'neutral';
    const relLow = `${input.relationshipCategory} ${input.relationship}`.toLowerCase();

    const recipientNamedPattern =
      recipientLower.length >= 2
        ? new RegExp(
            `^\\s*${recipientLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}|${recipientLower}.*(?:pats|hugs|smiles|cries|runs|walks|says|asks|looks|solra|solran|solranga|sirikkira|katti|thadavi|paar)`,
            'i'
          ).test(low)
        : false;

    // Context-aware feminine/masculine Tanglish pronoun mapping
    const hasFemActorTanglish =
      /\b(aval|ava|magal|thangachi|akka|amma|manaivi|kaadhali)\b\s+(?:vanthu|vandhu|pat|thadav|thatt|katti|anai|sirich|sirikkir|alug|azhu|odi|nadandh|nadak|thirumb|sol|sonna|pes|kek|paar|paak)/i.test(
        low
      ) ||
      /["”’']\s*(?:nu|nnu|apdinu)\s+(?:aval|ava|magal|amma|thangachi|akka)\b/i.test(low) ||
      /\b(aval|ava)\s+["“‘']/.test(low) ||
      /அவள்|அவ/.test(low);
    const hasMascActorTanglish =
      /\b(avan|avar|avaru|magan|thambi|anna|appa|kanavan|kaadhalan)\b\s+(?:vanthu|vandhu|pat|thadav|thatt|katti|anai|sirich|sirikkir|alug|azhu|odi|nadandh|nadak|thirumb|sol|sonna|pes|kek|paar|paak)/i.test(
        low
      ) ||
      /["”’']\s*(?:nu|nnu|apdinu)\s+(?:avan|avar|avaru|appa|magan|anna|thambi)\b/i.test(low) ||
      /\b(avan|avar)\s+["“‘']/.test(low) ||
      /அவன்|அவர்/.test(low);

    const mentionsParentRecipient =
      /\b(appa|father|dad|amma|mother|mom)\b|அப்பா|அம்மா/.test(relLow) &&
      /\b(appa|father|dad|amma|mother|mom|avar|avanga)\b/.test(low);
    const mentionsChildSender =
      /\b(appa|father|dad|amma|mother|mom)\b/.test(relLow) && /\b(magal|daughter|magan|son)\b/.test(low);

    let inferredFemIsRecipient = recipientPres === 'feminine' && senderPres !== 'feminine';
    if (senderPres === 'feminine' && recipientPres !== 'feminine') inferredFemIsRecipient = false;
    let inferredMascIsRecipient = recipientPres === 'masculine' && senderPres !== 'masculine';
    if (senderPres === 'masculine' && recipientPres !== 'masculine') inferredMascIsRecipient = false;

    const mentionsRecipientAsActor =
      recipientNamedPattern ||
      mentionsParentRecipient ||
      /\b(recipient|she|her|he|him|partner)\b\s+(?:pats|strokes|hugs|wipes|speaks|says|said|cries|smiles|looks|kneels|waves)/i.test(
        low
      ) ||
      (hasFemActorTanglish && inferredFemIsRecipient) ||
      (hasMascActorTanglish && inferredMascIsRecipient) ||
      /பெறுநர்/.test(low);
    const mentionsSenderAsActor =
      mentionsChildSender ||
      /\b(i|me|my|naan|naa|sender|character 1)\b\s*(?:pat|pats|hug|wipe|speak|say|said|kneel|give|hold|smile|run|walk|solren|pesuren|kekkuren|thadavi|katti|alug|nadak|odi)?/i.test(
        low
      ) ||
      /\bpat(?:s|ting)?\s+(?:the other|their|his|her)\s+head/i.test(low) ||
      (hasFemActorTanglish && !inferredFemIsRecipient && senderPres === 'feminine') ||
      (hasMascActorTanglish && !inferredMascIsRecipient && senderPres === 'masculine') ||
      /நான்|ஒருவர்/.test(low);
    const mentionsBoth =
      /\b(both|they|each other|together|two characters|rendu\s+perum|irandu\s+perum|iruvarum|onna|onnah)\b|இருவரும்|ஒருவரை ஒருவர்/.test(
        low
      );

    let actorRole: SceneActorRole = 'both';
    if (!mentionsBoth) {
      if (mentionsRecipientAsActor && !mentionsSenderAsActor) {
        actorRole = 'recipient_to_sender';
      } else if (mentionsSenderAsActor) {
        actorRole = 'sender_to_recipient';
      }
    }

    if (dialogueText) {
      const explicitRecipientSpeech =
        (recipientLower.length >= 2 && new RegExp(`${recipientLower}.*(?:says|said|speaks|asks|whispers|solra|solran|solranga|kekkura)`, 'i').test(low)) ||
        /\b(she|he|recipient|partner)\b\s+(?:says|said|speaks|asks|whispers)/i.test(low) ||
        /\b(appa|amma|recipient|partner|avar)\b.*(?:solra|solran|solranga|kekkura|sonna)/i.test(low) ||
        (hasFemActorTanglish && inferredFemIsRecipient) ||
        (hasMascActorTanglish && inferredMascIsRecipient) ||
        /பெறுநர்/.test(low);
      dialogueSpeaker = explicitRecipientSpeech || actorRole === 'recipient_to_sender' ? 'recipient' : 'sender';
    }

    // Action understanding (EN + Tamil + rich conversational Tanglish)
    let action: CharacterActionType = 'standing_gaze';
    if (
      /\b(pat|pats|patting|caress|stroke)\b.*(?:head|hair)|(?:head|hair).*pat|thalai(?:ya|yai|la)?.*(?:thadav|thatt|neev|thottu)|thala.*thadav|தலைய|தடவி/.test(
        low
      )
    ) {
      action = 'patting_head';
      if (actorRole === 'both') actorRole = 'sender_to_recipient';
    } else if (/kneel|ring|propos|mandi\s*pott|mutti\s*pott|modhiram|mothiram|kalyanam\s*pann|மண்டியி|மோதிரம்/.test(low)) {
      action = 'kneeling_proposal';
    } else if (/\bkiss|forehead kiss|mutham|muththam|neththi.*mutham|nethi.*kiss|kannathula.*kiss|முத்த/.test(low)) {
      action = 'romantic_kiss';
    } else if (/\b(run|running|rush|sprint|odi\s*va|odi\s*var|odi\s*po|odura|oduran|oduranga)\b|ஓடி/.test(low)) {
      action = 'running_towards';
    } else if (
      /\b(hug|hugging|embrace|cuddle|hold tight)\b|katti\s*pidi|kattipidi|anaich|anai|irukkama.*pidi|maarbu.*saanj|அணை|கட்டிப்பிடி/.test(
        low
      )
    ) {
      action = 'hugging';
    } else if (/\b(cry|crying|tears|sob|wipe)\b|azhu|alug|aluv|azhudh|azhuv|kanneer|kan\s*kalang|thudaik|அழு|கண்ணீர்/.test(low)) {
      action = 'crying_comfort';
      if (actorRole === 'both') actorRole = 'sender_to_recipient';
    } else if (/shoulder|comfort|console|thol\s*mela|thol.*saanj|thol.*kai|aarudhal|aaruthal|thairiyam|தோள்|ஆறுதல்/.test(low)) {
      action = 'comfort_shoulder';
    } else if (/hold.*hand|holding hands|kai\s*pidi|kaiya\s*pidi|kai\s*korth|கை\s*கோர்|கைபிடி/.test(low)) {
      action = 'holding_hands';
    } else if (/\b(sit|seated|bench|couch|sofa)\b|okkanth|ukkar|otkan|amar|உட்கார்|அமர்/.test(low)) {
      action = 'sitting_together';
    } else if (/\b(danc|sway|waltz|twirl)\b|aadur|aadura|aaduran|aaduranga|aattam|aadi|ஆடு|நடனம்/.test(low)) {
      action = 'dancing_sway';
    } else if (/look back|walk away|leave|thirumbi\s*paar|thirumbi\s*paak|thirumbi\s*nad|poitu\s*thirumb|திரும்பி\s*பார்|பிரி/.test(low)) {
      action = 'looking_back';
    } else if (/turn around|turn back|\bthirumb/.test(low)) {
      action = 'turning_around';
    } else if (/^.*\b(notice|spot|spot each|realize)\b|கவனி/.test(low)) {
      action = 'looking_at_partner';
    } else if (/\b(wave|cheer|celebrat|high five|clap)\b|kai\s*aat|tata|kondaad|cake\s*cut|wish\s*pan|கை அசை|கொண்டா/.test(low)) {
      action = 'waving_celebrating';
    } else if (
      dialogueText ||
      /\b(talk|speak|chat|ask|reply|whisper|pesur|pesura|pesuran|pesuranga|pesi|solra|solran|solranga|solren|kekkura|kekkuran)\b|பேசு|பேச|சொல்/.test(
        low
      )
    ) {
      action = 'talking_dialogue';
    } else if (/\b(look|gaze|stare|eye contact)\b|kanna\s*paar|paakkur|paakura|paakuran|paakuranga|paathu|rasikkir|பார்/.test(low)) {
      action = 'looking_at_partner';
    } else if (/\b(walk|approach|enter|stroll|step)\b|nadandhu|nadanthu|nadakur|nadakuran|nadakuranga|நடந்து|நட/.test(low)) {
      action = 'walking_in';
    }

    // Expression understanding (EN + Tamil + Tanglish)
    let expression: FacialExpressionType = 'smiling';
    if (/surpris|shock|amaz|wow|stun|aacharyam|aachariyam|asandhu|ஆச்சரிய|திகை/.test(low)) {
      expression = 'touched_amazed';
    } else if (/laugh|giggle|chuckle|burst.*joy|sirikkir|sirichi|sirichitu|sirippu|sirikira|sirikiran|sirikiranga|சிரி/.test(low)) {
      expression = 'laughing';
    } else if (/cry|tear|sad|sob|pain|hurt|azhu|alug|kanneer|sogam|kavalai|varutham|அழு|கண்ணீர்|சோகம்/.test(low)) {
      expression = 'teary_sad';
    } else if (/close.*eye|bliss|relief|kann?\s*moodi|nimmadhi|nimmathi|கண் மூடி|நிம்மதி/.test(low)) {
      expression = 'blissful_closed';
    } else if (/pat|calm|gentle|peace|amaidhi|saantham|medhuva|aarudhal|அமைதி|சாந்த/.test(low)) {
      expression = 'peaceful_calm';
    } else if (/tender|warm|blush|affection|anbu|paasam|kaadhal|vetkam|அன்பு|பாசம்/.test(low)) {
      expression = 'tender_gaze';
    }

    // Environment & Weather inference per clause (EN + Tamil + Tanglish)
    const prevEnv = runningEnv;
    if (/rain|rainy|storm|drizzle|monsoon|\bmazhai\b|mazhaiy|\bthooral\b|மழை/.test(low)) {
      runningEnv = /street|city|neon|road|theru|kadai|நகர|வீதி/.test(low) ? 'rainy_neon_street' : 'rainy_window';
      runningLighting = 'soft_rain_overcast';
    } else if (/beach|waves|ocean|sea|shore|kadarkarai|\bkadal\b|\balai\b|கடற்கரை|கடல்/.test(low)) {
      runningEnv = /night|star|moon|raathiri|iravu|nila|இரவு|நிலா/.test(low) ? 'starry_shoreline' : 'sunlit_beach';
      runningLighting = runningEnv === 'sunlit_beach' ? 'golden_hour' : 'moonlit_silver';
    } else if (/waterfall|cascade|stream|\baruvi\b|அருவி/.test(low)) {
      runningEnv = 'emerald_waterfall';
      runningLighting = 'golden_hour';
    } else if (/garden|flowers|petals|blossom|poonga|thottam|\bpoo\b|roja|malligai|பூ|தோட்டம்/.test(low)) {
      runningEnv = /candle|night|evening|vilakku|deepam/.test(low) ? 'candlelight_garden' : 'cherry_blossom_breeze';
      runningLighting = 'candlelight_warm';
    } else if (/home|indoor|room|couch|sofa|window|veedu|veetla|\barai\b|jannal|வீடு|அறை/.test(low)) {
      runningEnv = 'cozy_indoor_window';
      runningLighting = 'candlelight_warm';
    } else if (/temple|kovil|koil|vidiyal|கோவில்/.test(low)) {
      runningEnv = 'mountain_temple_dawn';
      runningLighting = 'golden_hour';
    } else if (/castle|kingdom|fantasy|magic|dream|kanavu/.test(low)) {
      runningEnv = 'fantasy_kingdom';
      runningLighting = 'prism_rainbow_mist';
    } else if (/sunrise|dawn|morning|sunlight|meadow|kaalai|kalaila|sooriyan|காலை/.test(low)) {
      runningEnv = 'golden_meadow';
      runningLighting = 'golden_hour';
    } else if (/star|night|moon|sky|galaxy|natchathiram|\bnila\b|vaanam|raathiri|iravu|வானம்|நட்சத்திரம்/.test(low)) {
      runningEnv = 'starry_shoreline';
      runningLighting = 'moonlit_silver';
    }

    if (/rain|storm|drizzle|\bmazhai\b|mazhaiy|\bthooral\b|மழை/.test(low)) runningWeather = 'rain_puddles';
    else if (/snow|winter|pani|பனி/.test(low)) runningWeather = 'snowflakes';
    else if (/petal|blossom|flower|\bpoo\b|பூ/.test(low)) runningWeather = 'sakura_petals';
    else if (/firework|sparkle|celebrat|vedikai|pattasu|பட்டாசு/.test(low)) runningWeather = 'fireworks';
    else if (/lantern|vilakku|deepam|விளக்கு/.test(low)) runningWeather = 'floating_lanterns';
    else if (/star|night|moon|natchathiram|\bnila\b/.test(low)) runningWeather = 'stars_glow';
    else if (/sun|day|beach|cloud|kaalai|kalaila/.test(low)) runningWeather = 'clouds_godrays';
    const weatherEffect: WeatherEffectType = runningWeather;

    let cameraShot: CameraShotType =
      action === 'patting_head' || action === 'crying_comfort' || action === 'talking_dialogue'
        ? 'emotional_closeup'
        : action === 'running_towards' || action === 'looking_back'
          ? 'follow_character'
          : action === 'walking_in'
            ? 'wide_establishing'
            : action === 'hugging' || action === 'romantic_kiss'
              ? 'dolly_push_in'
              : 'medium_two_shot';

    if (/extreme close|tight close|eyes close|romba kitta/.test(low)) cameraShot = 'extreme_closeup';
    else if (/close\s?-?\s?up|closeup|kitta kaat|kitta va|mugam/.test(low)) cameraShot = 'emotional_closeup';
    else if (/wide shot|wide view|panorama|dooram|thooram/.test(low)) cameraShot = 'wide_establishing';
    else if (/orbit|circle around|suthi kaat/.test(low)) cameraShot = 'gentle_orbit';
    else if (/follow|tracking|pinadi po/.test(low)) cameraShot = 'follow_character';
    else if (/zoom in|push in/.test(low)) cameraShot = 'dolly_push_in';

    let transitionIn: SceneTransitionType =
      idx === 0 ? 'smooth_dissolve' : pickConnectedTransition(prevEnv, runningEnv, seed + idx);
    if (/rain.*blossom|rain.*flower|mazhai.*poo/.test(low)) transitionIn = 'rain_to_blossoms';
    else if (/portal|step into/.test(low)) transitionIn = 'portal_walkthrough';

    // Feasibility checks (never silently pretend impossible photoreal props render cleanly)
    if (/\b(car|bike|motorcycle|train|airplane|helicopter|bus|drive|driving|vandi|flight)\b|கார்|பைக்/.test(low)) {
      addWarning('Vehicles (car/bike/train) cannot be rendered in custom 3D motion on ₹0 Canvas/WebGL; characters walk/run smoothly in the requested setting instead.');
    }
    if (/\b(crowd|100 people|audience|party of 10|multiple friends|kootam|niraiya per|ellorum)\b|கூட்டம்/.test(low)) {
      addWarning('Large crowds (more than 2 articulated characters) are not rigged in ₹0 Canvas/WebGL; focus centers on the two main characters.');
    }
    if (/\b(dog|cat|puppy|horse|bird|pet)\b|நாய்|பூனை/.test(low)) {
      addWarning('Articulated animal characters cannot be animated at ₹0; emotional focus remains on the human pair.');
    }
    if (/\b(sword fight|explosion|burn|firestorm|underwater swim)\b/.test(low)) {
      addWarning('Complex physics stunts (explosions/combats/underwater swimming) are simplified into stylized particle/lighting choreography.');
    }

    return {
      sceneIndex: idx,
      phase: idx === 0 ? 'beginning' : idx === clauses.length - 1 ? 'ending' : idx === clauses.length - 2 ? 'climax' : 'middle',
      startFraction: Number((idx / clauses.length).toFixed(4)),
      endFraction: Number(((idx + 1) / clauses.length).toFixed(4)),
      environment: runningEnv,
      lighting: runningLighting,
      cameraShot,
      characterAction: action,
      expression,
      weatherEffect,
      transitionIn,
      actorRole,
      dialogueSpeaker,
      dialogueText,
      sourceClause: clause,
      storyCaptionHint: clause.slice(0, 96),
    };
  });

  const allUnmapped =
    clauses.length === 1 &&
    raw.split(/\s+/).length < 5 &&
    beats[0].characterAction === 'standing_gaze' &&
    !beats[0].dialogueText;

  if (dialogueTextExists(beats)) {
    addWarning(baseVoiceNote);
  }

  return {
    beats,
    report: {
      hasCustomInstructions: true,
      interpretedSummary: `Parsed ${beats.length} ordered incident scene${beats.length > 1 ? 's' : ''}: ${beats
        .map((b, i) => `S${i + 1} (${b.characterAction.replace(/_/g, ' ')})`)
        .join(' → ')}.`,
      isAmbiguous: allUnmapped,
      clarificationPrompt: allUnmapped
        ? 'Your scene instruction is quite brief ("' + raw + '"). Try specifying step-by-step actions (first, then, finally), expressions, or quoted dialogue for richer choreography.'
        : undefined,
      supportedCount: beats.length,
      warnings,
      voiceLipSyncNote: baseVoiceNote,
    },
  };
}

function dialogueTextExists(beats: SceneBeat[]): boolean {
  return beats.some((b) => Boolean(b.dialogueText));
}

function pickConnectedTransition(
  prevEnv: VisualEnvironment,
  nextEnv: VisualEnvironment,
  seed: number
): SceneTransitionType {
  if ((prevEnv === 'rainy_window' || prevEnv === 'rainy_neon_street' || prevEnv === 'monsoon_rooftop') &&
      (nextEnv === 'cherry_blossom_breeze' || nextEnv === 'candlelight_garden' || nextEnv === 'golden_meadow')) {
    return 'rain_to_blossoms';
  }
  if (prevEnv === 'cosmic_nebula_dream' || prevEnv === 'starry_shoreline' || prevEnv === 'aurora_summit') {
    return seed % 2 === 0 ? 'stars_to_particles' : 'golden_dissolve';
  }
  if (nextEnv === 'fantasy_kingdom' || nextEnv === 'futuristic_skyline' || nextEnv === 'candlelight_garden') {
    return 'portal_walkthrough';
  }
  if (nextEnv === 'sunlit_beach' || nextEnv === 'emerald_waterfall' || nextEnv === 'golden_meadow') {
    return 'light_iris_reveal';
  }
  const pool: SceneTransitionType[] = ['petal_sweep', 'golden_dissolve', 'light_iris_reveal', 'smooth_dissolve'];
  return pool[seed % pool.length];
}

function buildMultiSceneStoryboard(
  input: VideoInputPayload,
  primary: EmotionCategory,
  dynamic: EmotionAnalysis['relationshipDynamic'],
  direction: {
    environment: VisualEnvironment;
    lighting: LightingMood;
    arc: EmotionAnalysis['emotionalArc'];
  },
  storyStructure: NarrativeStoryStructure,
  seed: number
): SceneBeat[] {
  const fullContext = `${input.purpose} ${input.occasion} ${input.originalMessage} ${input.optional.extraPersonalContext || ''}`.toLowerCase();
  const isProposal = /propos|marry|engagement|will you|spend my life|forever yours|kalyanam|💍/.test(fullContext);
  const pick = <T,>(arr: T[], off = 0): T => arr[(seed + off) % arr.length];

  if (isProposal) {
    const env0 = pick<VisualEnvironment>(['cherry_blossom_breeze', 'sunlit_beach', 'emerald_waterfall'], 1);
    const env1 = direction.environment;
    const env2 = pick<VisualEnvironment>(['candlelight_garden', 'fantasy_kingdom', 'lantern_dusk'], 2);
    const env3 = pick<VisualEnvironment>(['starry_shoreline', 'aurora_summit', 'lantern_dusk'], 3);
    return [
      {
        sceneIndex: 0,
        phase: 'beginning',
        startFraction: 0,
        endFraction: 0.25,
        environment: env0,
        lighting: 'golden_hour',
        cameraShot: pick<CameraShotType>(['wide_establishing', 'follow_character'], 0),
        characterAction: pick<CharacterActionType>(['walking_in', 'running_towards'], 0),
        expression: 'tender_gaze',
        weatherEffect: env0 === 'cherry_blossom_breeze' ? 'sakura_petals' : 'clouds_godrays',
        transitionIn: 'smooth_dissolve',
        storyCaptionHint: 'Meeting amidst glowing sunlit scenery',
      },
      {
        sceneIndex: 1,
        phase: 'middle',
        startFraction: 0.25,
        endFraction: 0.64,
        environment: env1,
        lighting: 'candlelight_warm',
        cameraShot: 'dolly_push_in',
        characterAction: 'kneeling_proposal',
        expression: 'touched_amazed',
        weatherEffect: 'floating_lanterns',
        transitionIn: pickConnectedTransition(env0, env1, seed + 1),
        storyCaptionHint: 'One-knee proposal presenting the shimmering ring box',
      },
      {
        sceneIndex: 2,
        phase: 'climax',
        startFraction: 0.64,
        endFraction: 0.86,
        environment: env2,
        lighting: 'firefly_ambient',
        cameraShot: pick<CameraShotType>(['emotional_closeup', 'extreme_closeup'], 2),
        characterAction: 'romantic_kiss',
        expression: 'blissful_closed',
        weatherEffect: 'golden_embers',
        transitionIn: pickConnectedTransition(env1, env2, seed + 2),
        storyCaptionHint: 'Intimate embrace and kiss under luminous lights',
      },
      {
        sceneIndex: 3,
        phase: 'ending',
        startFraction: 0.86,
        endFraction: 1.0,
        environment: env3,
        lighting: 'candlelight_warm',
        cameraShot: 'gentle_orbit',
        characterAction: 'hugging',
        expression: 'smiling',
        weatherEffect: 'stars_glow',
        transitionIn: pickConnectedTransition(env2, env3, seed + 3),
        storyCaptionHint: 'Embracing happily beneath eternal twilight skies',
      },
    ];
  }

  if (storyStructure === 'fantasy_odyssey') {
    const e0 = direction.environment === 'futuristic_skyline' ? 'futuristic_skyline' : 'cozy_indoor_window';
    const e1 = 'fantasy_kingdom';
    const e2 = pick<VisualEnvironment>(['emerald_waterfall', 'cosmic_nebula_dream', 'cherry_blossom_breeze'], 2);
    const e3 = pick<VisualEnvironment>(['lantern_dusk', 'aurora_summit', 'sunlit_beach'], 3);
    const climaxAct: CharacterActionType =
      dynamic === 'romantic_intimacy' ? 'dancing_sway' : 'hugging';
    return [
      {
        sceneIndex: 0,
        phase: 'beginning',
        startFraction: 0,
        endFraction: 0.26,
        environment: e0,
        lighting: e0 === 'cozy_indoor_window' ? 'candlelight_warm' : 'neon_twilight_flare',
        cameraShot: 'wide_establishing',
        characterAction: 'standing_gaze',
        expression: 'touched_amazed',
        weatherEffect: 'fireflies',
        transitionIn: 'smooth_dissolve',
        storyCaptionHint: 'Opening world before stepping through a dream portal',
      },
      {
        sceneIndex: 1,
        phase: 'middle',
        startFraction: 0.26,
        endFraction: 0.58,
        environment: e1,
        lighting: 'prism_rainbow_mist',
        cameraShot: 'follow_character',
        characterAction: pick<CharacterActionType>(['walking_in', 'running_towards'], 1),
        expression: 'smiling',
        weatherEffect: 'golden_embers',
        transitionIn: 'portal_walkthrough',
        storyCaptionHint: 'Stepping together into a glowing fantasy horizon',
      },
      {
        sceneIndex: 2,
        phase: 'climax',
        startFraction: 0.58,
        endFraction: 0.85,
        environment: e2,
        lighting: 'festive_radiant',
        cameraShot: pick<CameraShotType>(['emotional_closeup', 'extreme_closeup'], 2),
        characterAction: climaxAct,
        expression: 'blissful_closed',
        weatherEffect: e2 === 'cherry_blossom_breeze' ? 'sakura_petals' : 'stars_glow',
        transitionIn: pickConnectedTransition(e1, e2, seed + 2),
        storyCaptionHint: 'Peak magical moment surrounded by radiant atmosphere',
      },
      {
        sceneIndex: 3,
        phase: 'ending',
        startFraction: 0.85,
        endFraction: 1.0,
        environment: e3,
        lighting: 'golden_hour',
        cameraShot: 'gentle_orbit',
        characterAction: 'holding_hands',
        expression: 'smiling',
        weatherEffect: 'floating_lanterns',
        transitionIn: pickConnectedTransition(e2, e3, seed + 3),
        storyCaptionHint: 'Peaceful fantasy journey reaching its glowing finale',
      },
    ];
  }

  if (dynamic === 'romantic_intimacy') {
    const worlds = pick<[VisualEnvironment, VisualEnvironment, VisualEnvironment, VisualEnvironment]>(
      [
        ['sunlit_beach', direction.environment, 'candlelight_garden', 'lantern_dusk'],
        ['rainy_neon_street', 'cherry_blossom_breeze', direction.environment, 'starry_shoreline'],
        ['cozy_indoor_window', 'emerald_waterfall', 'cherry_blossom_breeze', 'aurora_summit'],
      ],
      1
    );
    return [
      {
        sceneIndex: 0,
        phase: 'beginning',
        startFraction: 0,
        endFraction: 0.26,
        environment: worlds[0],
        lighting: worlds[0] === 'rainy_neon_street' ? 'neon_twilight_flare' : 'golden_hour',
        cameraShot: pick<CameraShotType>(['tracking_side', 'follow_character'], 0),
        characterAction: pick<CharacterActionType>(['walking_in', 'holding_hands'], 0),
        expression: 'smiling',
        weatherEffect: worlds[0] === 'rainy_neon_street' ? 'rain_puddles' : 'clouds_godrays',
        transitionIn: 'smooth_dissolve',
        storyCaptionHint: 'Opening scene setting the shared atmosphere',
      },
      {
        sceneIndex: 1,
        phase: 'middle',
        startFraction: 0.26,
        endFraction: 0.58,
        environment: worlds[1],
        lighting: direction.lighting,
        cameraShot: pick<CameraShotType>(['medium_two_shot', 'dolly_push_in'], 1),
        characterAction: pick<CharacterActionType>(['sitting_together', 'dancing_sway', 'holding_hands'], 1),
        expression: 'tender_gaze',
        weatherEffect: worlds[1] === 'cherry_blossom_breeze' ? 'sakura_petals' : 'fireflies',
        transitionIn: pickConnectedTransition(worlds[0], worlds[1], seed + 1),
        storyCaptionHint: 'Deepening closeness with natural shared moments',
      },
      {
        sceneIndex: 2,
        phase: 'climax',
        startFraction: 0.58,
        endFraction: 0.85,
        environment: worlds[2],
        lighting: 'candlelight_warm',
        cameraShot: pick<CameraShotType>(['emotional_closeup', 'extreme_closeup'], 2),
        characterAction: 'romantic_kiss',
        expression: 'blissful_closed',
        weatherEffect: 'golden_embers',
        transitionIn: pickConnectedTransition(worlds[1], worlds[2], seed + 2),
        storyCaptionHint: 'Intimate close-up kiss lit by soft golden warmth',
      },
      {
        sceneIndex: 3,
        phase: 'ending',
        startFraction: 0.85,
        endFraction: 1.0,
        environment: worlds[3],
        lighting: 'candlelight_warm',
        cameraShot: 'gentle_orbit',
        characterAction: 'hugging',
        expression: 'smiling',
        weatherEffect: worlds[3] === 'lantern_dusk' ? 'floating_lanterns' : 'stars_glow',
        transitionIn: pickConnectedTransition(worlds[2], worlds[3], seed + 3),
        storyCaptionHint: 'Tender closing embrace carrying the message forward',
      },
    ];
  }

  if (primary === 'missing_someone' || dynamic === 'distant_longing' || primary === 'sadness' || primary === 'loneliness' || primary === 'heartbreak') {
    const startEnv = pick<VisualEnvironment>(['rainy_neon_street', 'rainy_window', 'cozy_indoor_window'], 0);
    const midEnv = pick<VisualEnvironment>(['starry_shoreline', 'monsoon_rooftop', 'emerald_waterfall'], 1);
    const climaxEnv = pick<VisualEnvironment>(['cherry_blossom_breeze', 'lantern_dusk', 'candlelight_garden'], 2);
    const endEnv = pick<VisualEnvironment>(['sunlit_beach', 'golden_meadow', 'aurora_summit'], 3);

    return [
      {
        sceneIndex: 0,
        phase: 'beginning',
        startFraction: 0,
        endFraction: 0.28,
        environment: startEnv,
        lighting: startEnv === 'cozy_indoor_window' ? 'candlelight_warm' : 'soft_rain_overcast',
        cameraShot: 'wide_establishing',
        characterAction: primary === 'sadness' || primary === 'heartbreak' ? 'crying_comfort' : 'standing_gaze',
        expression: 'teary_sad',
        weatherEffect: startEnv === 'cozy_indoor_window' ? 'snowflakes' : 'rain_puddles',
        transitionIn: 'smooth_dissolve',
        storyCaptionHint: 'Reflective longing and gentle comfort',
      },
      {
        sceneIndex: 1,
        phase: 'middle',
        startFraction: 0.28,
        endFraction: 0.62,
        environment: midEnv,
        lighting: 'moonlit_silver',
        cameraShot: 'follow_character',
        characterAction: 'running_towards',
        expression: 'touched_amazed',
        weatherEffect: midEnv === 'emerald_waterfall' ? 'fireflies' : 'stars_glow',
        transitionIn: pickConnectedTransition(startEnv, midEnv, seed + 1),
        storyCaptionHint: 'Running across distance toward a longed-for reunion',
      },
      {
        sceneIndex: 2,
        phase: 'climax',
        startFraction: 0.62,
        endFraction: 0.86,
        environment: climaxEnv,
        lighting: 'candlelight_warm',
        cameraShot: pick<CameraShotType>(['emotional_closeup', 'extreme_closeup'], 2),
        characterAction: 'hugging',
        expression: 'touched_amazed',
        weatherEffect: climaxEnv === 'cherry_blossom_breeze' ? 'sakura_petals' : 'floating_lanterns',
        transitionIn: pickConnectedTransition(midEnv, climaxEnv, seed + 2),
        storyCaptionHint: 'Heartfelt reunion embrace melting distance away',
      },
      {
        sceneIndex: 3,
        phase: 'ending',
        startFraction: 0.86,
        endFraction: 1.0,
        environment: endEnv,
        lighting: 'golden_hour',
        cameraShot: 'pan_horizon',
        characterAction: 'comfort_shoulder',
        expression: 'smiling',
        weatherEffect: 'clouds_godrays',
        transitionIn: pickConnectedTransition(climaxEnv, endEnv, seed + 3),
        storyCaptionHint: 'Bright dawn hope and quiet togetherness',
      },
    ];
  }

  if (primary === 'celebration' || primary === 'happiness' || dynamic === 'platonic_companionship' || dynamic === 'celebratory_bond') {
    const sets = pick<[VisualEnvironment, VisualEnvironment, VisualEnvironment, VisualEnvironment]>(
      [
        ['sunlit_beach', 'emerald_waterfall', 'festive_sparkle', 'lantern_dusk'],
        ['golden_meadow', 'cherry_blossom_breeze', 'festive_sparkle', 'aurora_summit'],
        ['rainy_neon_street', 'futuristic_skyline', 'festive_sparkle', 'sunlit_beach'],
      ],
      2
    );
    return [
      {
        sceneIndex: 0,
        phase: 'beginning',
        startFraction: 0,
        endFraction: 0.27,
        environment: sets[0],
        lighting: 'golden_hour',
        cameraShot: pick<CameraShotType>(['tracking_side', 'follow_character'], 0),
        characterAction: pick<CharacterActionType>(['running_towards', 'walking_in'], 0),
        expression: 'laughing',
        weatherEffect: 'clouds_godrays',
        transitionIn: 'smooth_dissolve',
        storyCaptionHint: 'Vibrant sunlit opening filled with friendship and excitement',
      },
      {
        sceneIndex: 1,
        phase: 'middle',
        startFraction: 0.27,
        endFraction: 0.61,
        environment: sets[1],
        lighting: 'festive_radiant',
        cameraShot: 'medium_two_shot',
        characterAction: 'dancing_sway',
        expression: 'laughing',
        weatherEffect: sets[1] === 'cherry_blossom_breeze' ? 'sakura_petals' : 'fireflies',
        transitionIn: pickConnectedTransition(sets[0], sets[1], seed + 1),
        storyCaptionHint: 'Lively dance & celebration together',
      },
      {
        sceneIndex: 2,
        phase: 'climax',
        startFraction: 0.61,
        endFraction: 0.85,
        environment: sets[2],
        lighting: 'festive_radiant',
        cameraShot: pick<CameraShotType>(['emotional_closeup', 'extreme_closeup'], 2),
        characterAction: 'hugging',
        expression: 'smiling',
        weatherEffect: 'fireworks',
        transitionIn: pickConnectedTransition(sets[1], sets[2], seed + 2),
        storyCaptionHint: 'Warm celebratory hug beneath glowing fireworks',
      },
      {
        sceneIndex: 3,
        phase: 'ending',
        startFraction: 0.85,
        endFraction: 1.0,
        environment: sets[3],
        lighting: 'golden_hour',
        cameraShot: 'low_angle_hero',
        characterAction: 'waving_celebrating',
        expression: 'laughing',
        weatherEffect: 'golden_embers',
        transitionIn: pickConnectedTransition(sets[2], sets[3], seed + 3),
        storyCaptionHint: 'Joyful wave beneath expansive radiant sky',
      },
    ];
  }

  // Apology, Gratitude, Motivation, Family Warmth, Mixed Emotions
  const variedSets = pick<[VisualEnvironment, VisualEnvironment, VisualEnvironment, VisualEnvironment]>(
    [
      [primary === 'apology' ? 'monsoon_rooftop' : 'cozy_indoor_window', 'cherry_blossom_breeze', 'emerald_waterfall', 'sunlit_beach'],
      ['rainy_window', 'mountain_temple_dawn', 'lantern_dusk', 'aurora_summit'],
      ['cozy_indoor_window', 'golden_meadow', 'candlelight_garden', 'futuristic_skyline'],
    ],
    3
  );
  return [
    {
      sceneIndex: 0,
      phase: 'beginning',
      startFraction: 0,
      endFraction: 0.28,
      environment: variedSets[0],
      lighting: primary === 'apology' ? 'soft_rain_overcast' : 'candlelight_warm',
      cameraShot: 'wide_establishing',
      characterAction: primary === 'apology' ? 'crying_comfort' : 'turning_around',
      expression: primary === 'apology' ? 'teary_sad' : 'peaceful_calm',
      weatherEffect: primary === 'apology' ? 'rain_puddles' : 'fireflies',
      transitionIn: 'smooth_dissolve',
      storyCaptionHint: 'Establishing heartfelt emotion and atmosphere',
    },
    {
      sceneIndex: 1,
      phase: 'middle',
      startFraction: 0.28,
      endFraction: 0.62,
      environment: variedSets[1],
      lighting: 'golden_hour',
      cameraShot: 'dolly_push_in',
      characterAction: pick<CharacterActionType>(['sitting_together', 'holding_hands'], 1),
      expression: 'touched_amazed',
      weatherEffect: 'sakura_petals',
      transitionIn: pickConnectedTransition(variedSets[0], variedSets[1], seed + 1),
      storyCaptionHint: 'Honest conversation warming into hope',
    },
    {
      sceneIndex: 2,
      phase: 'climax',
      startFraction: 0.62,
      endFraction: 0.86,
      environment: variedSets[2],
      lighting: 'candlelight_warm',
      cameraShot: pick<CameraShotType>(['emotional_closeup', 'extreme_closeup'], 2),
      characterAction: 'hugging',
      expression: 'smiling',
      weatherEffect: 'floating_lanterns',
      transitionIn: pickConnectedTransition(variedSets[1], variedSets[2], seed + 2),
      storyCaptionHint: 'Warm healing embrace filled with gratitude and peace',
    },
    {
      sceneIndex: 3,
      phase: 'ending',
      startFraction: 0.86,
      endFraction: 1.0,
      environment: variedSets[3],
      lighting: 'golden_hour',
      cameraShot: 'gentle_orbit',
      characterAction: 'comfort_shoulder',
      expression: 'peaceful_calm',
      weatherEffect: variedSets[3] === 'sunlit_beach' ? 'clouds_godrays' : 'stars_glow',
      transitionIn: pickConnectedTransition(variedSets[2], variedSets[3], seed + 3),
      storyCaptionHint: 'Hopeful bright horizon closing the story',
    },
  ];
}

export async function analyzeEmotionalContext(
  input: VideoInputPayload,
  opts?: { excludeClosingEn?: string; excludeClosingTa?: string }
): Promise<EmotionAnalysis> {
  const rawScores = applyContextualClauseAnalysis(input);
  const sorted = (Object.entries(rawScores) as Array<[EmotionCategory, number]>)
    .filter(([k]) => k !== 'mixed_emotions')
    .sort((a, b) => b[1] - a[1]);

  let primaryEmotion: EmotionCategory = sorted[0][1] > 0 ? sorted[0][0] : 'love_romance';
  let secondaryEmotion: EmotionCategory | null = sorted[1][1] >= 1.0 ? sorted[1][0] : null;

  // Detect genuine mixed emotions (e.g. sadness/missing + love/hope/gratitude closely balanced)
  const topScore = sorted[0][1];
  const secondScore = sorted[1][1];
  const isMixed =
    topScore > 0 &&
    secondScore > 0 &&
    secondScore >= topScore * 0.72 &&
    ((['sadness', 'heartbreak', 'anger', 'missing_someone'].includes(primaryEmotion) &&
      ['love_romance', 'hope', 'gratitude', 'forgiveness', 'happiness'].includes(sorted[1][0])) ||
      (['love_romance', 'nostalgia', 'apology'].includes(primaryEmotion) &&
        ['sadness', 'missing_someone', 'hope'].includes(sorted[1][0])));

  if (isMixed && sorted.filter(([, s]) => s >= topScore * 0.65).length >= 3) {
    secondaryEmotion = primaryEmotion;
    primaryEmotion = 'mixed_emotions';
  }

  const totalSignal = sorted.reduce((acc, [, v]) => acc + v, 0);
  const exclamations = (input.originalMessage.match(/[!！]/g) || []).length;
  const emojis = (input.originalMessage.match(/[\p{Extended_Pictographic}]/gu) || []).length;
  const intensity = Math.min(1.0, Math.max(0.35, 0.35 + totalSignal * 0.08 + exclamations * 0.04 + emojis * 0.03));

  const dynamic = getRelationshipDynamic(input);
  const creativeSeed = computeCreativeSeed(input);
  const storyStructure = chooseStoryStructure(primaryEmotion, dynamic, input, creativeSeed);
  const direction = chooseVisualDirection(primaryEmotion, secondaryEmotion, dynamic, input, creativeSeed);
  const detectedScripts = detectScripts(input.originalMessage);

  // Intelligent duration selection based on segments, word count, and emotional pacing
  const segments = segmentOriginalMessage(input.originalMessage);
  const charCount = Array.from(input.originalMessage).length;
  const segmentTime = segments.reduce((sum, seg) => sum + Math.max(2.6, Math.min(5.2, 2.0 + Array.from(seg.raw).length * 0.038)), 0);
  const recommendedDurationSeconds = Math.round(Math.min(48, Math.max(14, 3.2 + segmentTime + 4.4 + (charCount > 240 ? 2 : 0))));

  const recommendedFormat: VideoFormat =
    input.optional.platformPreset === 'instagram_reels' ||
    input.optional.platformPreset === 'instagram_stories' ||
    input.optional.platformPreset === 'whatsapp_status'
      ? '9:16'
      : input.optional.platformPreset === 'youtube' || input.optional.platformPreset === 'facebook'
        ? '16:9'
        : dynamic === 'romantic_intimacy' || input.purposeCategory === 'Love confession'
          ? '9:16'
          : '16:9';

  const { welcomeEn, welcomeTa, closingEn, closingTa } = generateWelcomeAndClosing(
    input,
    primaryEmotion,
    dynamic,
    opts
  );

  // Select Animation Category, Character Visual Style (prioritizing photorealistic MakeHuman 3D VRM humans), Identity DNA & Storyboard
  const recommendedAnimationCategory: AnimationCategory =
    input.optional.preferredAnimationCategory && input.optional.preferredAnimationCategory !== 'auto'
      ? input.optional.preferredAnimationCategory
      : '3d_animation';

  const recommendedCharacterStyle: CharacterVisualStyle =
    input.optional.preferredCharacterStyle && input.optional.preferredCharacterStyle !== 'auto'
      ? input.optional.preferredCharacterStyle
      : recommendedAnimationCategory === '2d_cinematic'
        ? 'illustrated_2d'
        : 'realistic_cinematic';

  const recommendedTypography = chooseTypographyDirection(input, primaryEmotion, dynamic);
  const characterSeed = crypto.randomInt(1000, 999999);
  const characterDNA = buildCharacterIdentityDNA(input, primaryEmotion, dynamic, characterSeed);
  const { beats: customBeats, report: instructionReport } = parseCustomIncidentDescription(
    input,
    direction,
    creativeSeed,
    characterDNA
  );
  const storyboard =
    input.optional.customStoryboardOverride && input.optional.customStoryboardOverride.length > 0
      ? normalizeBeatTiming(input.optional.customStoryboardOverride)
      : customBeats.length > 0
        ? customBeats
        : buildMultiSceneStoryboard(input, primaryEmotion, dynamic, direction, storyStructure, creativeSeed);

  if (customBeats.length > 0 || (input.optional.customStoryboardOverride && input.optional.customStoryboardOverride.length > 0)) {
    direction.environment = storyboard[0].environment;
    direction.lighting = storyboard[0].lighting;
  }

  const secondaryDescEn = secondaryEmotion ? ` blended with undertones of ${secondaryEmotion.replace(/_/g, ' ')}` : '';
  const contextSummaryEn = `Emotional reading detects ${primaryEmotion.replace(/_/g, ' ')}${secondaryDescEn} expressed through ${dynamic.replace(/_/g, ' ')} for ${input.recipientName} (${input.occasion}). Directed as a ${storyStructure.replace(/_/g, ' ')} in ${recommendedAnimationCategory.replace(/_/g, ' ')} across ${storyboard.length} unique scenes.`;
  const contextSummaryTa = `${input.recipientName} அவர்களுக்கான ${input.occasion} செய்தியில் ஆழமான உணர்வுப் பின்னணியும் உறவின் நெருக்கமும் கண்டறியப்பட்டு, ${storyboard.length} தனித்துவ தொடர் காட்சிகளுடன் அனிமேஷன் கதைக்களம் அமைக்கப்பட்டுள்ளது.`;

  const allScores: EmotionScore[] = sorted.slice(0, 6).map(([emotion, score]) => ({
    emotion,
    score: Number(score.toFixed(2)),
  }));

  const heuristic: EmotionAnalysis = {
    primaryEmotion,
    secondaryEmotion,
    allScores,
    isMixed,
    emotionalArc: direction.arc,
    intensity: Number(intensity.toFixed(2)),
    detectedScripts,
    relationshipDynamic: dynamic,
    contextSummaryEn,
    contextSummaryTa,
    recommendedEnvironment: direction.environment,
    recommendedAnimationStyle: direction.style,
    recommendedPalette: direction.palette,
    recommendedLighting: direction.lighting,
    recommendedMusic: direction.music,
    recommendedAnimationCategory,
    recommendedCharacterStyle,
    recommendedStoryStructure: storyStructure,
    creativeConceptNote: direction.conceptNote,
    recommendedTypography,
    characterDNA,
    storyboard,
    instructionReport,
    recommendedFormat,
    recommendedQuality: '1080p',
    recommendedDurationSeconds,
    welcomeMessageEn: welcomeEn,
    welcomeMessageTa: welcomeTa,
    closingLineEn: closingEn,
    closingLineTa: closingTa,
    engineSource: 'built_in_contextual_nlp',
  };

  const ollamaOverride = await tryOptionalLocalOllama(input, heuristic);
  if (ollamaOverride) {
    return { ...heuristic, ...ollamaOverride };
  }
  return heuristic;
}

export function buildDefaultVisualSettings(
  input: VideoInputPayload,
  analysis: EmotionAnalysis,
  seed?: number
): SceneVisualSettings {
  const musicFadeInSec =
    typeof input.musicFadeInSec === 'number' ? Math.max(0, Math.min(5, input.musicFadeInSec)) : 1.0;
  const musicFadeOutSec =
    typeof input.musicFadeOutSec === 'number' ? Math.max(0, Math.min(6, input.musicFadeOutSec)) : 2.0;
  const sfxVolume =
    typeof input.sfxVolume === 'number' ? Math.max(0, Math.min(1.5, input.sfxVolume)) : 1.0;

  return {
    format: input.format && input.format !== 'auto' ? input.format : analysis.recommendedFormat,
    quality: input.quality && input.quality !== 'auto' ? input.quality : analysis.recommendedQuality,
    durationSeconds:
      typeof input.durationSeconds === 'number' && input.durationSeconds >= 8 && input.durationSeconds <= 90
        ? Math.round(input.durationSeconds)
        : analysis.recommendedDurationSeconds,
    fps: 30,
    environment: analysis.recommendedEnvironment,
    animationStyle: analysis.recommendedAnimationStyle,
    palette: analysis.recommendedPalette,
    lighting: analysis.recommendedLighting,
    musicTrack: input.musicTrack && input.musicTrack !== 'auto' ? input.musicTrack : analysis.recommendedMusic,
    musicVolume: typeof input.musicVolume === 'number' ? Math.max(0, Math.min(1, input.musicVolume)) : 0.72,
    musicFadeInSec,
    musicFadeOutSec,
    includeSfx: input.includeSfx !== false,
    sfxVolume,
    seed: seed ?? Math.floor(Math.random() * 999999) + 1,
    animationCategory: analysis.recommendedAnimationCategory || '3d_animation',
    characterStyle: analysis.recommendedCharacterStyle || 'realistic_cinematic',
    storyStructure: analysis.recommendedStoryStructure || 'short_film_arc',
    typography: analysis.recommendedTypography,
    characterDNA: analysis.characterDNA,
    storyboard:
      input.optional.customStoryboardOverride && input.optional.customStoryboardOverride.length > 0
        ? normalizeBeatTiming(input.optional.customStoryboardOverride)
        : analysis.storyboard,
    voiceNarration: input.optional.voiceNarration,
    backgroundConfig: input.optional.backgroundConfig,
    musicConfig: input.optional.musicConfig,
  };
}

/**
 * Regenerates a single SceneBeat variation without modifying other scenes, character DNA,
 * or the user's original message.
 */
export function regenerateSingleSceneBeat(params: {
  input: VideoInputPayload;
  existingBeat: SceneBeat;
  sceneIndex: number;
  variantSeed?: number;
}): SceneBeat {
  const seed = (params.variantSeed ?? Math.floor(Math.random() * 99999)) + params.sceneIndex * 37;
  const pickAlt = <T,>(arr: T[], current: T): T => {
    const filtered = arr.filter((x) => x !== current);
    const pool = filtered.length > 0 ? filtered : arr;
    return pool[seed % pool.length];
  };

  const envPool: VisualEnvironment[] = [
    'cherry_blossom_breeze',
    'lantern_dusk',
    'starry_shoreline',
    'candlelight_garden',
    'golden_meadow',
    'sunlit_beach',
    'rainy_neon_street',
    'cozy_indoor_window',
    'emerald_waterfall',
    'fantasy_kingdom',
    'aurora_summit',
  ];
  const cameraPool: CameraShotType[] = [
    'wide_establishing',
    'medium_two_shot',
    'dolly_push_in',
    'emotional_closeup',
    'tracking_side',
    'gentle_orbit',
    'follow_character',
  ];
  const actionPool: CharacterActionType[] = [
    'walking_in',
    'looking_at_partner',
    'holding_hands',
    'hugging',
    'patting_head',
    'dancing_sway',
    'sitting_together',
    'comfort_shoulder',
    'standing_gaze',
  ];
  const exprPool: FacialExpressionType[] = [
    'smiling',
    'tender_gaze',
    'touched_amazed',
    'blissful_closed',
    'peaceful_calm',
    'laughing',
  ];
  const lightingPool: LightingMood[] = [
    'candlelight_warm',
    'golden_hour',
    'moonlit_silver',
    'firefly_ambient',
    'festive_radiant',
    'soft_rain_overcast',
  ];
  const weatherPool: WeatherEffectType[] = [
    'sakura_petals',
    'floating_lanterns',
    'fireflies',
    'stars_glow',
    'golden_embers',
    'clouds_godrays',
    'rain_puddles',
  ];

  const nextEnv = pickAlt(envPool, params.existingBeat.environment);
  return {
    ...params.existingBeat,
    sceneIndex: params.sceneIndex,
    environment: nextEnv,
    lighting: pickAlt(lightingPool, params.existingBeat.lighting),
    cameraShot: pickAlt(cameraPool, params.existingBeat.cameraShot),
    characterAction: pickAlt(actionPool, params.existingBeat.characterAction),
    expression: pickAlt(exprPool, params.existingBeat.expression),
    weatherEffect: pickAlt(weatherPool, params.existingBeat.weatherEffect),
    transitionIn: pickConnectedTransition(params.existingBeat.environment, nextEnv, seed),
  };
}
