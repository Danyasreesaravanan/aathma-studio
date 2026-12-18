import { config } from '../config';
import { segmentOriginalMessage } from '../../shared/messageIntegrity';
import type {
  AnimationStyle,
  ColorPaletteId,
  EmotionAnalysis,
  EmotionCategory,
  EmotionScore,
  LightingMood,
  MusicTrackId,
  SceneVisualSettings,
  VideoFormat,
  VideoInputPayload,
  VisualEnvironment,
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

  if (/birthday|anniversary|graduation|festival|celebrat/.test(metaText)) {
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
  if (/thank you|gratitude|appreciation/.test(metaText)) {
    scores.gratitude += 2.4;
  }
  if (/motivation/.test(metaText)) {
    scores.motivation += 2.4;
    scores.hope += 1.2;
  }
  if (/farewell/.test(metaText)) {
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

function chooseVisualDirection(
  primary: EmotionCategory,
  secondary: EmotionCategory | null,
  dynamic: EmotionAnalysis['relationshipDynamic'],
  input: VideoInputPayload
): {
  environment: VisualEnvironment;
  style: AnimationStyle;
  palette: ColorPaletteId;
  lighting: LightingMood;
  music: MusicTrackId;
  arc: EmotionAnalysis['emotionalArc'];
} {
  const optText = `${input.optional.appearanceOrCharacter || ''} ${input.optional.extraPersonalContext || ''}`.toLowerCase();
  const preferredStyle =
    input.optional.preferredVisualStyle && input.optional.preferredVisualStyle !== 'auto'
      ? input.optional.preferredVisualStyle
      : null;

  let environment: VisualEnvironment = 'lantern_dusk';
  let style: AnimationStyle = preferredStyle || 'cinematic_watercolor';
  let palette: ColorPaletteId = 'rose_amber';
  let lighting: LightingMood = 'candlelight_warm';
  let music: MusicTrackId = 'moonlit_piano';
  let arc: EmotionAnalysis['emotionalArc'] = 'steady_warm';

  const fullContext = `${optText} ${input.purpose} ${input.occasion} ${input.originalMessage}`.toLowerCase();
  const isProposal = /propos|marry|engagement|will you|spend my life|forever yours/.test(fullContext);

  if (primary === 'celebration' || primary === 'happiness') {
    environment = dynamic === 'platonic_companionship' ? 'festive_sparkle' : 'lantern_dusk';
    style = preferredStyle || 'luminous_vector';
    palette = 'golden_honey';
    lighting = 'festive_radiant';
    music = 'starlight_celebration';
    arc = 'joyful_crescendo';
  } else if (primary === 'love_romance') {
    environment = isProposal
      ? 'lantern_dusk'
      : dynamic === 'romantic_intimacy'
        ? 'starry_shoreline'
        : 'cherry_blossom_breeze';
    style = preferredStyle || (isProposal ? 'celestial_glow' : 'cinematic_watercolor');
    palette = isProposal ? 'rose_amber' : 'rose_amber';
    lighting = 'candlelight_warm';
    music = 'velvet_romance';
    arc = isProposal ? 'joyful_crescendo' : 'steady_warm';
  } else if (primary === 'missing_someone' || primary === 'nostalgia') {
    environment = dynamic === 'romantic_intimacy' ? 'starry_shoreline' : 'rainy_window';
    style = preferredStyle || 'studio_dusk';
    palette = 'midnight_sapphire';
    lighting = 'moonlit_silver';
    music = 'moonlit_piano';
    arc = 'bittersweet_lift';
  } else if (primary === 'sadness' || primary === 'loneliness' || primary === 'heartbreak') {
    environment = 'rainy_window';
    style = preferredStyle || 'studio_dusk';
    palette = 'violet_twilight';
    lighting = 'soft_rain_overcast';
    music = 'rain_ocean_sanctuary';
    arc = secondary === 'hope' || secondary === 'love_romance' ? 'bittersweet_lift' : 'melancholic_deep';
  } else if (primary === 'apology' || primary === 'forgiveness' || primary === 'anger') {
    environment = primary === 'anger' ? 'rainy_window' : 'cherry_blossom_breeze';
    style = preferredStyle || 'minimalist_gold';
    palette = primary === 'anger' ? 'crimson_sunset' : 'violet_twilight';
    lighting = 'candlelight_warm';
    music = 'sacred_dusk_violin';
    arc = 'apology_to_hope';
  } else if (primary === 'gratitude' || primary === 'peace') {
    environment =
      dynamic === 'romantic_intimacy'
        ? 'starry_shoreline'
        : dynamic === 'respectful_gratitude'
          ? 'aurora_summit'
          : dynamic === 'familial_warmth'
            ? 'lantern_dusk'
            : 'golden_meadow';
    style = preferredStyle || 'cinematic_watercolor';
    palette = dynamic === 'romantic_intimacy' ? 'rose_amber' : 'emerald_mist';
    lighting = dynamic === 'romantic_intimacy' ? 'candlelight_warm' : 'golden_hour';
    music = dynamic === 'romantic_intimacy' ? 'velvet_romance' : 'golden_dawn_acoustic';
    arc = 'calm_reflective';
  } else if (primary === 'motivation' || primary === 'hope') {
    environment = dynamic === 'romantic_intimacy' ? 'lantern_dusk' : 'aurora_summit';
    style = preferredStyle || 'celestial_glow';
    palette = dynamic === 'romantic_intimacy' ? 'rose_amber' : 'golden_honey';
    lighting = 'golden_hour';
    music = 'golden_dawn_acoustic';
    arc = 'joyful_crescendo';
  } else if (primary === 'friendship') {
    environment = 'golden_meadow';
    style = preferredStyle || 'luminous_vector';
    palette = 'crimson_sunset';
    lighting = 'golden_hour';
    music = 'golden_dawn_acoustic';
    arc = 'steady_warm';
  } else if (primary === 'mixed_emotions') {
    environment = 'lantern_dusk';
    style = preferredStyle || 'studio_dusk';
    palette = 'violet_twilight';
    lighting = 'candlelight_warm';
    music = 'sacred_dusk_violin';
    arc = 'bittersweet_lift';
  }

  // Personal context overrides when user explicitly describes scenery
  if (/beach|ocean|sea|shore|marina|waves/.test(optText)) environment = 'starry_shoreline';
  else if (/rain|monsoon|umbrella|window/.test(optText)) environment = 'rainy_window';
  else if (/lantern|sky|festival|lights/.test(optText)) environment = 'lantern_dusk';
  else if (/mountain|aurora|summit|hilltop/.test(optText)) environment = 'aurora_summit';
  else if (/flower|cherry|sakura|blossom|garden|spring|rose/.test(optText)) environment = 'cherry_blossom_breeze';
  else if (/meadow|field|sunset|nature|birds/.test(optText)) environment = 'golden_meadow';
  else if (/firework|party|rooftop|sparkle/.test(optText)) environment = 'festive_sparkle';

  // Differentiate identical message for romantic partner vs best friend vs parent/teacher!
  if (dynamic === 'platonic_companionship' && (environment === 'starry_shoreline' || environment === 'cherry_blossom_breeze')) {
    environment = 'golden_meadow';
    palette = 'golden_honey';
    lighting = 'golden_hour';
    if (music === 'velvet_romance') music = 'golden_dawn_acoustic';
  }
  if (dynamic === 'romantic_intimacy' && environment === 'golden_meadow') {
    environment = 'starry_shoreline';
    palette = 'rose_amber';
    lighting = 'candlelight_warm';
    if (music === 'golden_dawn_acoustic') music = 'velvet_romance';
  }
  if (dynamic === 'familial_warmth' && palette === 'rose_amber') {
    palette = 'golden_honey';
    environment = 'lantern_dusk';
  }
  if (dynamic === 'respectful_gratitude') {
    style = preferredStyle || 'minimalist_gold';
    if (palette === 'rose_amber') palette = 'midnight_sapphire';
  }

  return { environment, style, palette, lighting, music, arc };
}

function generateWelcomeAndClosing(
  input: VideoInputPayload,
  primary: EmotionCategory,
  dynamic: EmotionAnalysis['relationshipDynamic']
): {
  welcomeEn: string;
  welcomeTa: string;
  closingEn: string;
  closingTa: string;
} {
  const name = input.recipientName.trim();
  const occ = input.occasion.trim();

  let welcomeEn = `A quiet moment crafted with deep care for ${name} — ${occ}.`;
  let welcomeTa = `${name} அவர்களுக்காக அன்புடன் உருவாக்கப்பட்ட ஒரு சிறப்பான தருணம் — ${occ}.`;
  let closingEn = `Carried across every frame with enduring care for ${name}.`;
  let closingTa = `${name} அவர்களுக்கான அன்பும் நினைவுகளும் என்றும் நிலைத்திருக்கும்.`;

  if (primary === 'love_romance' && dynamic === 'romantic_intimacy') {
    welcomeEn = `For ${name}, on this ${occ} — someone poured their heart into every word waiting inside.`;
    welcomeTa = `அன்புள்ள ${name} அவர்களுக்கு, இந்த ${occ} தருணத்தில் — இதயத்திலிருந்து உருவான வார்த்தைகள் உள்ளே காத்திருக்கின்றன.`;
    closingEn = `Some feelings belong to a lifetime, quietly glowing just for you, ${name}.`;
    closingTa = `${name}, சில அன்புகள் காலத்தைத் தாண்டி இதயத்தில் ஒளிவீசிக்கொண்டே இருக்கும்.`;
  } else if (primary === 'missing_someone' || primary === 'nostalgia') {
    welcomeEn = `Even across distance and time, ${name}, you remain close in thought on this ${occ}.`;
    welcomeTa = `தூரமும் நேரமும் பிரித்தாலும், ${name}, இந்த ${occ} தருணத்தில் என் நினைவுகளில் நீங்களே நிறைந்திருக்கிறீர்கள்.`;
    closingEn = `No distance dims a bond that lives quietly inside every memory, ${name}.`;
    closingTa = `எவ்வளவு தூரமிருந்தாலும், உண்மையான நினைவுகள் எப்போதும் அருகிலேயே இருக்கும், ${name}.`;
  } else if (primary === 'apology' || primary === 'forgiveness') {
    welcomeEn = `Dear ${name}, someone is reaching out honestly with humility and care.`;
    welcomeTa = `அன்புள்ள ${name}, உண்மையான மனவருத்தத்துடனும் அன்புடனும் ஒரு செய்தி உங்களுக்காக காத்திருக்கிறது.`;
    closingEn = `With sincere humility and hope for peace between our hearts, ${name}.`;
    closingTa = `உண்மையான மன்னிப்பும் அமைதியான புதிய தொடக்கமும் மலரட்டும், ${name}.`;
  } else if (primary === 'celebration' || primary === 'happiness') {
    welcomeEn = `Happy ${occ}, ${name}! A glowing animated keepsake has been prepared just for you.`;
    welcomeTa = `இனிய ${occ} வாழ்த்துக்கள், ${name}! உங்களுக்காகவே உருவாக்கப்பட்ட வண்ணமயமான நினைவுப் பரிசு உள்ளே காத்திருக்கிறது.`;
    closingEn = `May this chapter bring you radiant joy, warmth, and unforgettable light, ${name}.`;
    closingTa = `உங்கள் வாழ்க்கையின் ஒவ்வொரு நாளும் ஒளியாலும் மகிழ்ச்சியாலும் நிறையட்டும், ${name}.`;
  } else if (primary === 'gratitude') {
    welcomeEn = `Dear ${name}, a heartfelt tribute of gratitude awaits you for ${occ}.`;
    welcomeTa = `மதிப்பிற்குரிய ${name}, உங்கள் அன்பிற்கும் உதவிக்கும் நன்றி சொல்லும் ஒரு நெகிழ்வான காட்சி காத்திருக்கிறது.`;
    closingEn = `Thank you for being a quiet pillar of light and kindness, ${name}.`;
    closingTa = `உங்கள் அன்பிற்கும் வழிகாட்டுதலுக்கும் என்றென்றும் மனமார்ந்த நன்றி, ${name}.`;
  } else if (primary === 'friendship') {
    welcomeEn = `Hey ${name}, here’s an animated celebration of a friendship that truly matters.`;
    welcomeTa = `ஹே ${name}, நம் அழகான நட்பைக் கொண்டாடும் ஒரு சிறப்பான அனிமேஷன் பரிசு உங்களுக்காக!`;
    closingEn = `True friends turn ordinary days into lifelong golden memories, ${name}.`;
    closingTa = `உண்மையான நட்பு சாதாரண நாட்களையும் பொன்னான நினைவுகளாக மாற்றும், ${name}.`;
  } else if (primary === 'sadness' || primary === 'loneliness' || primary === 'heartbreak') {
    welcomeEn = `Dear ${name}, these words carry unspoken emotion, honesty, and quiet reflection.`;
    welcomeTa = `அன்புள்ள ${name}, வார்த்தைகளில் அடங்காத ஆழமான உணர்வுகள் உள்ளே பகிரப்பட்டுள்ளன.`;
    closingEn = `Even in the quietest night, hope waits gently beyond the horizon, ${name}.`;
    closingTa = `இருண்ட இரவிற்குப் பிறகும் அமைதியான விடியல் நிச்சயம் உண்டு, ${name}.`;
  } else if (primary === 'motivation' || primary === 'hope') {
    welcomeEn = `${name}, open this reminder of your strength, light, and everything ahead of you.`;
    welcomeTa = `${name}, உங்கள் வலிமையையும் எதிர்கால நம்பிக்கையையும் நினைவூட்டும் ஒரு உற்சாகப் பரிசு உள்ளே உள்ளது.`;
    closingEn = `Keep shining forward — your quiet courage is stronger than any storm, ${name}.`;
    closingTa = `முன்னேறிச் செல்லுங்கள் — உங்கள் நம்பிக்கையும் துணிவும் எந்தப் புயலையும் வெல்லும், ${name}.`;
  }

  return { welcomeEn, welcomeTa, closingEn, closingTa };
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

export async function analyzeEmotionalContext(input: VideoInputPayload): Promise<EmotionAnalysis> {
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
  const direction = chooseVisualDirection(primaryEmotion, secondaryEmotion, dynamic, input);
  const detectedScripts = detectScripts(input.originalMessage);

  // Intelligent duration selection based on segments, word count, and emotional pacing
  const segments = segmentOriginalMessage(input.originalMessage);
  const charCount = Array.from(input.originalMessage).length;
  const segmentTime = segments.reduce((sum, seg) => sum + Math.max(2.6, Math.min(5.2, 2.0 + Array.from(seg.raw).length * 0.038)), 0);
  const recommendedDurationSeconds = Math.round(Math.min(48, Math.max(14, 3.2 + segmentTime + 4.4 + (charCount > 240 ? 2 : 0))));

  const recommendedFormat: VideoFormat =
    dynamic === 'romantic_intimacy' || input.purposeCategory === 'Love confession' ? '9:16' : '16:9';

  const { welcomeEn, welcomeTa, closingEn, closingTa } = generateWelcomeAndClosing(input, primaryEmotion, dynamic);

  const secondaryDescEn = secondaryEmotion ? ` blended with undertones of ${secondaryEmotion.replace(/_/g, ' ')}` : '';
  const contextSummaryEn = `Emotional reading detects ${primaryEmotion.replace(/_/g, ' ')}${secondaryDescEn} expressed through ${dynamic.replace(/_/g, ' ')} for ${input.recipientName} (${input.occasion}). Visual choreography pairs ${direction.environment.replace(/_/g, ' ')} with ${direction.lighting.replace(/_/g, ' ')} lighting.`;
  const contextSummaryTa = `${input.recipientName} அவர்களுக்கான ${input.occasion} செய்தியில் ஆழமான உணர்வுப் பின்னணியும் உறவின் நெருக்கமும் கண்டறியப்பட்டு, அதற்கேற்ற அனிமேஷன் சூழலும் ஒளியமைப்பும் தேர்ந்தெடுக்கப்பட்டுள்ளன.`;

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
    includeSfx: input.includeSfx !== false,
    seed: seed ?? Math.floor(Math.random() * 999999) + 1,
  };
}
