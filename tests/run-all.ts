import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import puppeteer from 'puppeteer-core';
import { config as srvConfig, detectChromiumExecutable } from '../server/config';
import { segmentOriginalMessage, verifySegmentsLossless } from '../shared/messageIntegrity';
import { analyzeEmotionalContext, buildDefaultVisualSettings, regenerateSingleSceneBeat } from '../server/ai/emotionAnalyzer';
import { synthesizeSoundtrackWav, synthesizeSoundtrackWavAsync } from '../server/audio/synthesizer';
import { validateAndProbeMusicBuffer, validateBackgroundImageBuffer } from '../server/media/customMediaService';
import { detectVoiceCapabilities, extractLipSyncEnvelopeFromWav, synthesizeNarrationWav } from '../server/audio/voiceSynthesizer';
import { sha256Text } from '../server/auth/security';
import { buildVideoQualityReport, hasValidMp4Header, measureFrameMotionDelta } from '../shared/qualityValidator';
import { buildHumanRecipeFromSpec } from '../shared/humanAvatarBuilder';
import { getDimensionsForFormatAndQuality } from '../shared/videoTiming';
import { validateWizardStep } from '../src/components/wizard/wizardConstants';
import type { PurposeType, OccasionType, VideoInputPayload } from '../shared/types';

async function testOriginalMessagePreservation() {
  console.log('1) Testing strict original message preservation & lossless segmentation...');
  const samples = [
    'Happy Birthday!! 🎂🎉\n\nMay every single dream you carry shine brighter this year...\nEven on tough days, remember Dr. Strange once said 3.14 things matter! ❤️',
    'வணக்கம் அன்பே! நீ இல்லாமல் ஒவ்வொரு நாளும் ஏக்கமாக இருக்கிறது...\nஎன்றும் உன் நினைவுடன் ❤️✨',
    'Machan!! Happy Birthday da 🎂🥳\nநீ எப்பவும் சந்தோஷமா இருக்கணும்... Never forget our college days at Marina beach!!',
    '   Leading spaces & trailing spaces   \nLine two without punctuation\nLine three!   ',
    'SingleWordNoPunctuation🔥',
  ];

  for (const msg of samples) {
    const segs = segmentOriginalMessage(msg);
    assert.ok(segs.length >= 1, 'Expected at least 1 segment');
    assert.equal(verifySegmentsLossless(msg, segs), true, 'Lossless invariant failed');
    assert.equal(
      segs.map((s) => s.raw).join(''),
      msg,
      'Concatenated raw slices must equal originalMessage code-unit for code-unit'
    );
    for (const s of segs) {
      assert.equal(s.display, s.raw, 'display must remain identical to raw');
    }
  }
  console.log('   ✓ Passed lossless English, Tamil, Tanglish, whitespace, and emoji preservation');
}

async function testContextualEmotionAnalysis() {
  console.log('2) Testing contextual emotion understanding & relationship differentiation...');

  const basePayload: VideoInputPayload = {
    originalMessage: 'You stood beside me when the nights felt endless. Thank you for never giving up on me.',
    recipientName: 'Arjun',
    relationship: 'Lover / Partner',
    relationshipCategory: 'Lover / Partner',
    purpose: 'Expressing feelings',
    purposeCategory: 'Expressing feelings',
    occasion: 'Just Because / Random Day',
    occasionCategory: 'Just Because / Random Day',
    optional: {},
    uiLanguage: 'en',
  };

  const romanticResult = await analyzeEmotionalContext(basePayload);
  const friendResult = await analyzeEmotionalContext({
    ...basePayload,
    relationship: 'Best friend',
    relationshipCategory: 'Best friend',
  });
  const teacherResult = await analyzeEmotionalContext({
    ...basePayload,
    relationship: 'Teacher',
    relationshipCategory: 'Teacher',
  });

  assert.notEqual(
    romanticResult.relationshipDynamic,
    friendResult.relationshipDynamic,
    'Romantic partner vs Best friend must have distinct relationshipDynamics'
  );
  assert.notEqual(
    romanticResult.recommendedEnvironment,
    friendResult.recommendedEnvironment,
    'Identical message for lover vs best friend should select different visual environments'
  );
  assert.equal(teacherResult.relationshipDynamic, 'respectful_gratitude');

  // Negation awareness test
  const negated = await analyzeEmotionalContext({
    ...basePayload,
    originalMessage: 'With you around, I am never lonely anymore. Don’t cry, brighter days are ahead!',
  });
  assert.notEqual(negated.primaryEmotion, 'loneliness', 'Negated "never lonely" must not trigger loneliness');

  // Tamil / Tanglish test
  const tamilMissing = await analyzeEmotionalContext({
    ...basePayload,
    originalMessage: 'உன்னை ரொம்ப miss panren... தூரத்தில் இருந்தாலும் என் நினைவில் நீயே ❤️🥺',
    purpose: 'Missing someone',
    purposeCategory: 'Missing someone',
    occasion: 'Long Distance / Missing You',
    occasionCategory: 'Long Distance / Missing You',
  });
  assert.equal(tamilMissing.primaryEmotion, 'missing_someone');
  assert.ok(tamilMissing.detectedScripts.includes('tamil'));
  assert.ok(tamilMissing.detectedScripts.includes('tanglish'));
  assert.ok(tamilMissing.detectedScripts.includes('emoji'));

  // Multi-emotion coverage (Romantic, Birthday, Friendship, Missing, Apology, Gratitude, Sadness, Motivation, Mixed emotions)
  const nineEmotions: Array<{ label: string; purpose: PurposeType; occasion: OccasionType; text: string }> = [
    { label: 'Romantic', purpose: 'Love confession', occasion: 'Valentine / Romantic Moment', text: 'Every heartbeat whispers your name, I love you endlessly ❤️🌹' },
    { label: 'Birthday', purpose: 'Birthday wish', occasion: 'Birthday', text: 'Happy Birthday superstar! 🎂🥳 May this year sparkle with joy!' },
    { label: 'Friendship', purpose: 'Friendship', occasion: 'Friendship Day', text: 'Through thick and thin, best friend forever! 🫂✨' },
    { label: 'Missing someone', purpose: 'Missing someone', occasion: 'Long Distance / Missing You', text: 'Counting the miles until I hold you close again 🥺🌙' },
    { label: 'Apology', purpose: 'Apology', occasion: 'Apology / Reconciliation', text: 'I am truly sorry for hurting you. Please forgive me.' },
    { label: 'Gratitude', purpose: 'Thank you', occasion: 'Gratitude / Appreciation', text: 'Thank you from the bottom of my heart for guiding me always 🙏' },
    { label: 'Sadness', purpose: 'Expressing feelings', occasion: 'Just Because / Random Day', text: 'My heart feels heavy and lonely tonight even with lights around.' },
    { label: 'Motivation', purpose: 'Motivation', occasion: 'Graduation / Milestone', text: 'You are stronger than every storm. Rise and shine! 🔥🌟' },
    { label: 'Mixed emotions', purpose: 'Farewell', occasion: 'Farewell / New Chapter', text: 'I will miss our laughs with tears in my eyes, yet I am so proud of your new journey!' },
  ];

  for (const item of nineEmotions) {
    const payload: VideoInputPayload = {
      ...basePayload,
      originalMessage: item.text,
      purpose: item.purpose,
      purposeCategory: item.purpose,
      occasion: item.occasion,
      occasionCategory: item.occasion,
      optional: {}, // Strictly verify omitting optional fields never crashes or fabricates details
    };
    const res = await analyzeEmotionalContext(payload);
    assert.ok(res.recommendedAnimationCategory, `${item.label} must recommend 2D/3D/hybrid category`);
    assert.ok(res.recommendedCharacterStyle, `${item.label} must recommend character visual style`);
    assert.ok(res.recommendedTypography?.fontStyle, `${item.label} must recommend typography config`);
    assert.ok(res.storyboard && res.storyboard.length >= 3, `${item.label} must plan multi-scene storyboard`);
    assert.equal(res.storyboard![0].startFraction, 0);
    assert.equal(res.storyboard![res.storyboard!.length - 1].endFraction, 1);
    assert.ok(res.characterDNA?.sender && res.characterDNA?.recipient, `${item.label} must create consistent CharacterIdentityDNA`);

    const builtSettings = buildDefaultVisualSettings(payload, res);
    assert.equal(builtSettings.animationCategory, res.recommendedAnimationCategory);
    assert.equal(builtSettings.characterDNA?.consistencySeed, res.characterDNA?.consistencySeed);
    assert.ok(res.recommendedStoryStructure, `${item.label} must select NarrativeStoryStructure`);
    assert.ok(res.creativeConceptNote && res.creativeConceptNote.length > 10, `${item.label} must explain creative direction`);
    assert.ok(res.storyboard!.some((b) => Boolean(b.transitionIn)), `${item.label} must include creative scene transitions`);
  }

  // Creative World Diversity & Non-Repetitive Direction Tests (Daylight, Beach, Waterfall, Fantasy, Neon Street, Indoor)
  const worldPrompts: Array<{ desc: string; input: VideoInputPayload; expectedEnvs: string[] }> = [
    {
      desc: 'Beach sunrise gratitude',
      input: {
        ...basePayload,
        originalMessage: 'Morning waves at the sunlit ocean beach reminded me how grateful I am for our laughter!',
        purpose: 'Thank you',
        purposeCategory: 'Thank you',
        occasion: 'Friendship Day',
        occasionCategory: 'Friendship Day',
        relationship: 'Best friend',
        relationshipCategory: 'Best friend',
      },
      expectedEnvs: ['sunlit_beach', 'golden_meadow', 'emerald_waterfall'],
    },
    {
      desc: 'Fantasy odyssey dream',
      input: {
        ...basePayload,
        originalMessage: 'Imagine walking across floating sky islands in a dream kingdom together under magic light!',
        purpose: 'Expressing feelings',
        purposeCategory: 'Expressing feelings',
        occasion: 'Just Because / Random Day',
        occasionCategory: 'Just Because / Random Day',
      },
      expectedEnvs: ['fantasy_kingdom', 'cosmic_nebula_dream', 'aurora_summit'],
    },
    {
      desc: 'Rainy street sorrow',
      input: {
        ...basePayload,
        originalMessage: 'Walking down the rainy city street under neon lights missing your voice tonight.',
        purpose: 'Apology',
        purposeCategory: 'Apology',
        occasion: 'Apology / Reconciliation',
        occasionCategory: 'Apology / Reconciliation',
      },
      expectedEnvs: ['rainy_neon_street', 'rainy_window', 'monsoon_rooftop'],
    },
    {
      desc: 'Cozy home family warmth',
      input: {
        ...basePayload,
        originalMessage: 'Sitting warm inside our cozy kitchen home drinking tea beside the window thank you Amma!',
        recipientName: 'Amma',
        relationship: 'Mother / Father',
        relationshipCategory: 'Mother / Father',
        purpose: 'Thank you',
        purposeCategory: 'Thank you',
        occasion: 'Mother’s / Father’s Day',
        occasionCategory: 'Mother’s / Father’s Day',
      },
      expectedEnvs: ['cozy_indoor_window', 'candlelight_garden', 'mountain_temple_dawn'],
    },
  ];

  const distinctWorlds = new Set<string>();
  const distinctStructures = new Set<string>();
  const distinctTransitions = new Set<string>();
  for (const wp of worldPrompts) {
    const analysis = await analyzeEmotionalContext(wp.input);
    distinctWorlds.add(analysis.recommendedEnvironment);
    if (analysis.recommendedStoryStructure) distinctStructures.add(analysis.recommendedStoryStructure);
    for (const beat of analysis.storyboard || []) {
      distinctWorlds.add(beat.environment);
      if (beat.transitionIn) distinctTransitions.add(beat.transitionIn);
    }
    assert.ok(
      wp.expectedEnvs.includes(analysis.recommendedEnvironment),
      `Expected one of [${wp.expectedEnvs.join(', ')}] for "${wp.desc}", got "${analysis.recommendedEnvironment}"`
    );
  }
  assert.ok(distinctWorlds.size >= 4, 'Creative engine must span multiple varied worlds rather than repeating stars/silhouettes');
  assert.ok(distinctStructures.size >= 2, 'Creative engine must adapt NarrativeStoryStructure across contexts');
  assert.ok(distinctTransitions.size >= 2, 'Storyboards must employ varied creative scene transitions');

  // Quality validator verification
  const frameA = new Uint8ClampedArray([10, 20, 30, 255, 10, 20, 30, 255]);
  const frameB = new Uint8ClampedArray([90, 120, 140, 255, 80, 110, 135, 255]);
  assert.ok(measureFrameMotionDelta(frameA, frameB) > 50, 'Different frames must show non-zero motion delta');
  assert.equal(hasValidMp4Header(new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32])), true);
  const qr = buildVideoQualityReport({
    originalMessageExactMatch: true,
    expectedSegmentsCount: 2,
    segmentsRenderedCount: 2,
    framesRendered: 60,
    nonEmptyMotionVerified: true,
    animationEngineUsed: '3d_webgl_composite',
    mp4SizeBytes: 120_000,
    mp4HeaderValid: true,
  });
  assert.equal(qr.passed, true);

  console.log('   ✓ Passed 9-emotion coverage, storyboard planning, character DNA, quality gate & relationship differentiation');
}

async function testCustomIncidentAndScenePlan() {
  console.log('2b) Testing Custom Action, Incident & Scene Instruction System (EN + Tamil + Tanglish + Override)...');

  const englishOriginal = 'You will always be my safest home ❤️';
  const enInput: VideoInputPayload = {
    originalMessage: englishOriginal,
    recipientName: 'Ananya',
    relationship: 'Best friend',
    relationshipCategory: 'Best friend',
    purpose: 'Missing someone',
    purposeCategory: 'Missing someone',
    occasion: 'Missing You',
    occasionCategory: 'Missing You',
    optional: {
      recipientGender: 'female',
      customActionInstructions:
        'First two friends walk towards each other on a rainy street. Next they notice each other and smile with surprise. Then she says "I missed you so much!" and they run and hug tightly. Finally one gently pats the other\'s head while rain falls gently.',
    },
    uiLanguage: 'en',
    format: '16:9',
    quality: '720p',
    durationSeconds: 20,
    musicTrack: 'auto',
    musicVolume: 0.75,
    includeSfx: true,
  };

  const enAnalysis = await analyzeEmotionalContext(enInput);
  assert.equal(enAnalysis.instructionReport?.hasCustomInstructions, true);
  assert.ok((enAnalysis.storyboard?.length || 0) >= 4, 'Must decompose incident description into ordered beats');
  assert.equal(enAnalysis.storyboard![0].characterAction, 'walking_in');
  const talkBeat = enAnalysis.storyboard!.find((b) => b.characterAction === 'talking_dialogue');
  assert.ok(talkBeat, 'Must create talking_dialogue beat for quoted dialogue');
  assert.equal(talkBeat!.dialogueSpeaker, 'recipient', 'She pronoun with female recipient must attribute speech to recipient');
  assert.equal(talkBeat!.dialogueText, 'I missed you so much!');
  const lastBeat = enAnalysis.storyboard![enAnalysis.storyboard!.length - 1];
  assert.equal(lastBeat.characterAction, 'patting_head');
  assert.equal(lastBeat.weatherEffect, 'rain_puddles');
  assert.ok(
    enAnalysis.instructionReport!.warnings.some((w) => /TTS|lip/i.test(w)),
    'Must disclose ₹0 neural TTS limitation honestly'
  );
  assert.equal(segmentOriginalMessage(englishOriginal).map((s) => s.raw).join(''), englishOriginal);

  // Tamil / Tanglish + impossible vehicle/crowd feasibility warnings
  const taInput: VideoInputPayload = {
    ...enInput,
    optional: {
      customActionInstructions:
        'First rendu perum beach la nadandhu varanga, apram "Unna romba miss pannen!" nu solra, car drives by with huge crowd cheering, finally தலையை தட்டி ஆறுதல் சொல்கிறான்.',
    },
  };
  const taAnalysis = await analyzeEmotionalContext(taInput);
  assert.ok((taAnalysis.storyboard?.length || 0) >= 3);
  assert.ok(
    taAnalysis.storyboard!.some((b) => b.characterAction === 'patting_head'),
    'Tamil/Tanglish head-pat instruction must map to patting_head'
  );
  assert.ok(
    taAnalysis.storyboard!.some((b) => b.dialogueText === 'Unna romba miss pannen!'),
    'Tanglish quoted dialogue must be preserved verbatim in dialogueText'
  );
  assert.ok(
    taAnalysis.instructionReport!.warnings.some((w) => /crowd|vehicle/i.test(w)),
    'Must warn transparently about unsupported crowd/vehicle instructions within ₹0'
  );

  // Ambiguous short instruction triggers clarification prompt
  const vagueAnalysis = await analyzeEmotionalContext({
    ...enInput,
    optional: { customActionInstructions: 'something nice' },
  });
  assert.equal(vagueAnalysis.instructionReport?.isAmbiguous, true);
  assert.ok((vagueAnalysis.instructionReport?.clarificationPrompt || '').length > 10);

  // Editable pre-generation storyboard override flows cleanly to visual settings
  const overrideInput: VideoInputPayload = {
    ...enInput,
    optional: {
      customActionInstructions: 'Custom override test',
      customStoryboardOverride: [
        {
          sceneIndex: 0,
          phase: 'beginning',
          startFraction: 0,
          endFraction: 0.5,
          environment: 'sunlit_beach',
          lighting: 'golden_hour',
          cameraShot: 'medium_two_shot',
          characterAction: 'talking_dialogue',
          actorRole: 'recipient_to_sender',
          dialogueSpeaker: 'recipient',
          dialogueText: 'Take care!',
          expression: 'tender_gaze',
          weatherEffect: 'clouds_godrays',
          transitionIn: 'smooth_dissolve',
          storyCaptionHint: 'Take care',
        },
        {
          sceneIndex: 1,
          phase: 'ending',
          startFraction: 0.5,
          endFraction: 1,
          environment: 'rainy_window',
          lighting: 'soft_rain_overcast',
          cameraShot: 'emotional_closeup',
          characterAction: 'looking_back',
          actorRole: 'sender_to_recipient',
          expression: 'peaceful_calm',
          weatherEffect: 'rain_puddles',
          transitionIn: 'light_iris_reveal',
          storyCaptionHint: 'Looking back gently',
        },
      ],
    },
  };
  const overrideAnalysis = await analyzeEmotionalContext(overrideInput);
  const overrideSettings = buildDefaultVisualSettings(overrideInput, overrideAnalysis);
  assert.equal(overrideSettings.storyboard?.length, 2);
  assert.equal(overrideSettings.storyboard?.[0].characterAction, 'talking_dialogue');
  assert.equal(overrideSettings.storyboard?.[0].dialogueText, 'Take care!');
  assert.equal(overrideSettings.storyboard?.[1].characterAction, 'looking_back');

  // Character Pairing Inference & Explicit Pairings (2 girls, 2 boys, Sisters, Brothers)
  const twoGirlsAnalysis = await analyzeEmotionalContext({
    ...enInput,
    relationship: 'Best friend',
    relationshipCategory: 'Best friend',
    optional: { senderGender: 'female', recipientGender: 'female' },
  });
  assert.equal(twoGirlsAnalysis.characterDNA?.sender.genderPresentation, 'feminine');
  assert.equal(twoGirlsAnalysis.characterDNA?.recipient.genderPresentation, 'feminine');

  const twoBoysAnalysis = await analyzeEmotionalContext({
    ...enInput,
    relationship: 'Brother',
    relationshipCategory: 'Brother',
    optional: { senderGender: 'male', recipientGender: 'male' },
  });
  assert.equal(twoBoysAnalysis.characterDNA?.sender.genderPresentation, 'masculine');
  assert.equal(twoBoysAnalysis.characterDNA?.recipient.genderPresentation, 'masculine');

  const sisterAutoAnalysis = await analyzeEmotionalContext({
    ...enInput,
    relationship: 'Sister',
    relationshipCategory: 'Sister',
    optional: {},
  });
  assert.equal(sisterAutoAnalysis.characterDNA?.sender.genderPresentation, 'feminine');
  assert.equal(sisterAutoAnalysis.characterDNA?.recipient.genderPresentation, 'feminine');

  const customTwoGirlsAnalysis = await analyzeEmotionalContext({
    ...enInput,
    relationship: '2 girls besties',
    relationshipCategory: 'Custom',
    optional: {},
  });
  assert.equal(customTwoGirlsAnalysis.characterDNA?.sender.genderPresentation, 'feminine');
  assert.equal(customTwoGirlsAnalysis.characterDNA?.recipient.genderPresentation, 'feminine');

  // Daughter -> Father (sender female, recipient Father) gets shorter daughter & taller father
  const daughterToFather = await analyzeEmotionalContext({
    ...enInput,
    recipientName: 'Appa',
    relationship: 'Father',
    relationshipCategory: 'Father',
    optional: { senderGender: 'female' },
  });
  assert.equal(daughterToFather.characterDNA?.sender.genderPresentation, 'feminine');
  assert.equal(daughterToFather.characterDNA?.recipient.genderPresentation, 'masculine');
  assert.ok(
    (daughterToFather.characterDNA?.sender.ageScale || 1) < (daughterToFather.characterDNA?.recipient.ageScale || 1),
    'Daughter sending to Father should keep Father taller than Daughter'
  );

  // Full conversational Tanglish multi-scene parsing
  const tanglishStoryAnalysis = await analyzeEmotionalContext({
    ...enInput,
    recipientName: 'Vikram',
    relationship: 'Lover',
    relationshipCategory: 'Lover',
    optional: {
      senderGender: 'female',
      recipientGender: 'male',
      customActionInstructions:
        'mudhal la rendu perum kadarkarai la nadandhu varanga, udane aval avana aacharyama paakura, apram avan "en koodave iru da" nu solran, adhukapram katti pidikuranga, kadaisiya mazhai la aval avan thalaiya thadavi aarudhal solra.',
    },
  });
  assert.equal(tanglishStoryAnalysis.storyboard?.length, 5, 'Must parse all 5 Tanglish scenes cleanly');
  assert.equal(tanglishStoryAnalysis.storyboard?.[0].characterAction, 'walking_in');
  assert.equal(tanglishStoryAnalysis.storyboard?.[0].environment, 'sunlit_beach');
  assert.equal(tanglishStoryAnalysis.storyboard?.[1].expression, 'touched_amazed');
  assert.equal(tanglishStoryAnalysis.storyboard?.[2].dialogueText, 'en koodave iru da');
  assert.equal(tanglishStoryAnalysis.storyboard?.[2].dialogueSpeaker, 'recipient');
  assert.equal(tanglishStoryAnalysis.storyboard?.[3].characterAction, 'hugging');
  assert.equal(tanglishStoryAnalysis.storyboard?.[4].characterAction, 'patting_head');
  assert.equal(tanglishStoryAnalysis.storyboard?.[4].actorRole, 'sender_to_recipient');
  assert.equal(tanglishStoryAnalysis.storyboard?.[4].weatherEffect, 'rain_puddles');

  // Custom Character DNA (photo-fitted face modifiers, UV face patch, hair & outfit overrides) must pass through untouched
  const fakePatchDataUrl =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const customDnaInput: VideoInputPayload = {
    ...enInput,
    optional: {
      customCharacterDNA: {
        sender: {
          role: 'sender',
          genderPresentation: 'masculine',
          ageScale: 1.0,
          ageYears: 32,
          hairStyle: 'messy_waves',
          hairColorHex: '#201816',
          skinToneHex: '#8d6247',
          skinShadowHex: '#63412c',
          eyeColorHex: '#3f2e21',
          outfitStyle: 'festive_kurta',
          outfitPrimaryHex: '#b8324e',
          outfitAccentHex: '#eab308',
          hasGlasses: true,
          glassesStyle: 'round_gold',
          expressionBaseline: 'smiling',
          stubbleAmount: 0.48,
          faceModifiers: { noseWidth: 0.14, cheekbones: 0.18, chinWidth: -0.08 },
          facePhotoPatchUrl: fakePatchDataUrl,
          lockedFromPhoto: true,
        },
        recipient: {
          role: 'recipient',
          genderPresentation: 'feminine',
          ageScale: 0.96,
          hairStyle: 'ponytail_chic',
          hairColorHex: '#181412',
          skinToneHex: '#d49a74',
          skinShadowHex: '#9e6a49',
          eyeColorHex: '#2c1e16',
          outfitStyle: 'traditional_saree',
          outfitPrimaryHex: '#9f1239',
          outfitAccentHex: '#f59e0b',
          hasGlasses: false,
          glassesStyle: 'none',
          expressionBaseline: 'smiling',
        },
      },
    },
  };
  const customDnaAnalysis = await analyzeEmotionalContext(customDnaInput);
  assert.equal(customDnaAnalysis.characterDNA?.sender.hairStyle, 'messy_waves');
  assert.equal(customDnaAnalysis.characterDNA?.sender.outfitStyle, 'festive_kurta');
  assert.equal(customDnaAnalysis.characterDNA?.sender.hasGlasses, true);
  assert.equal(customDnaAnalysis.characterDNA?.sender.lockedFromPhoto, true);
  assert.equal(customDnaAnalysis.characterDNA?.sender.facePhotoPatchUrl, fakePatchDataUrl);
  assert.equal(customDnaAnalysis.characterDNA?.sender.faceModifiers?.noseWidth, 0.14);
  assert.equal(customDnaAnalysis.characterDNA?.recipient.hairStyle, 'ponytail_chic');
  assert.equal(customDnaAnalysis.characterDNA?.recipient.outfitStyle, 'traditional_saree');
  const senderRecipe = buildHumanRecipeFromSpec({
    spec: customDnaAnalysis.characterDNA!.sender,
    input: customDnaInput,
    isSameGenderPair: false,
    primaryEmotion: customDnaAnalysis.primaryEmotion,
  });
  assert.equal(senderRecipe.hair.style, 'cortu_short_messy_hair');
  assert.equal(senderRecipe.glasses, 'spamrakuen_sagerfrogs_glasses_01');
  assert.equal(senderRecipe.stubbleAmount, 0.48);
  assert.equal(senderRecipe.facePhotoPatchUrl, fakePatchDataUrl);
  assert.equal(senderRecipe.face.noseWidth, 0.14);
  const recipientRecipe = buildHumanRecipeFromSpec({
    spec: customDnaAnalysis.characterDNA!.recipient,
    input: customDnaInput,
    isSameGenderPair: false,
    primaryEmotion: customDnaAnalysis.primaryEmotion,
  });
  assert.equal(recipientRecipe.hair.style, 'ponytail01');
  assert.equal(recipientRecipe.outfit, 'mindfront_kimono');

  console.log('   ✓ Passed EN/Tamil/Tanglish incident parsing, dialogue separation, custom CharacterDNA/recipe forwarding & pairing');
}

async function testAudioSynthesis() {
  console.log('3) Testing procedural stereo WAV soundtrack synthesizer...');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aathma-test-aud-'));
  try {
    const wavPath = path.join(tmpDir, 'music.wav');
    synthesizeSoundtrackWav({
      outputPath: wavPath,
      trackId: 'moonlit_piano',
      durationSeconds: 3,
      volume: 0.8,
      includeSfx: true,
      cueTimesSeconds: [1.0],
      endingStartSeconds: 2.0,
      seed: 42,
    });
    const buf = fs.readFileSync(wavPath);
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(buf.subarray(8, 12).toString('ascii'), 'WAVE');
    assert.ok(buf.length > 500000, '3s stereo 44.1kHz WAV should be > 500KB');

    // Verify non-zero audio amplitude
    let maxSample = 0;
    for (let i = 44; i < buf.length; i += 2) {
      const sample = Math.abs(buf.readInt16LE(i));
      if (sample > maxSample) maxSample = sample;
    }
    assert.ok(maxSample > 500, 'Synthesized music must contain audible waveform signal');

    const silentPath = path.join(tmpDir, 'silent.wav');
    synthesizeSoundtrackWav({
      outputPath: silentPath,
      trackId: 'none',
      durationSeconds: 2,
      volume: 0.8,
      includeSfx: false,
      cueTimesSeconds: [],
      endingStartSeconds: 1.5,
      seed: 42,
    });
    const silentBuf = fs.readFileSync(silentPath);
    let silentMax = 0;
    for (let i = 44; i < silentBuf.length; i += 2) {
      const sample = Math.abs(silentBuf.readInt16LE(i));
      if (sample > silentMax) silentMax = sample;
    }
    assert.equal(silentMax, 0, 'Track "none" must produce clean silence');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
  console.log('   ✓ Passed WAV header, stereo signal energy, and silent mode verification');
}

async function testFullEndToEndServerWorkflow() {
  console.log('4) Testing full E2E server, auth, genuine MP4 rendering, selective regen, password share & library removal...');
  const testDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aathma-e2e-'));
  const port = 3491;
  const baseUrl = `http://127.0.0.1:${port}`;

  const tsxCli = path.resolve('node_modules', 'tsx', 'dist', 'cli.mjs');
  const serverProc = spawn(process.execPath, [tsxCli, 'server/index.ts'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(port),
      DATA_DIR: testDataDir,
      NODE_ENV: 'production',
      DISABLE_DOTENV: 'true',
      DATABASE_URL: '',
      S3_BUCKET: '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let serverOutput = '';
  serverProc.stdout.on('data', (d) => (serverOutput += d.toString()));
  serverProc.stderr.on('data', (d) => (serverOutput += d.toString()));

  const cleanup = () => {
    serverProc.kill('SIGTERM');
    setTimeout(() => {
      try {
        fs.rmSync(testDataDir, { recursive: true, force: true });
      } catch {
        // ignore Windows file lock delay
      }
    }, 600);
  };

  try {
    // Wait for /api/health
    let healthy = false;
    for (let i = 0; i < 40; i++) {
      try {
        const res = await fetch(`${baseUrl}/api/health`);
        if (res.ok) {
          const data = (await res.json()) as { ffmpegAvailable: boolean; chromiumAvailable: boolean };
          assert.equal(data.ffmpegAvailable, true, 'FFmpeg must be detected for E2E video render test');
          assert.equal(data.chromiumAvailable, true, 'Chromium/Chrome must be detected for E2E video render test');
          healthy = true;
          break;
        }
      } catch {
        // wait
      }
      await new Promise((r) => setTimeout(r, 400));
    }
    assert.ok(healthy, `Server failed to boot cleanly:\n${serverOutput}`);

    // Unauthenticated library must return 401
    const unauthLib = await fetch(`${baseUrl}/api/library`);
    assert.equal(unauthLib.status, 401, 'Library endpoint must reject unauthenticated callers');

    // Register host
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Danya', email: 'danya@example.com', password: 'host-password-123' }),
    });
    assert.equal(regRes.status, 201);
    const hostCookie = regRes.headers.get('set-cookie')?.split(';')[0] || '';
    assert.ok(hostCookie.includes('aathma_host_session='), 'Host session cookie must be issued');

    // Create genuine short animated 720p MP4 video with Tamil + English + Emoji + newlines
    const originalMessage = 'அன்புள்ள தமிழ் நண்பா! ✨\nThank you for standing by me.\nNever change! ❤️';
    const sharePassword = 'moon-star-99';

    const genRes = await fetch(`${baseUrl}/api/videos/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
      body: JSON.stringify({
        sharePassword,
        input: {
          originalMessage,
          recipientName: 'Kavin',
          relationship: 'Best friend',
          relationshipCategory: 'Best friend',
          purpose: 'Thank you',
          purposeCategory: 'Thank you',
          occasion: 'Friendship Day',
          occasionCategory: 'Friendship Day',
          optional: { recipientGender: 'male', appearanceOrCharacter: 'wears glasses' },
          uiLanguage: 'en',
          format: '16:9',
          quality: '720p',
          durationSeconds: 8,
          musicTrack: 'golden_dawn_acoustic',
          musicVolume: 0.75,
          includeSfx: true,
        },
      }),
    });
    assert.equal(genRes.status, 202);
    const { jobId, videoId, shareSlug } = (await genRes.json()) as {
      jobId: string;
      videoId: string;
      shareSlug: string;
    };

    // Poll job to completion
    let finalJob: { status: string; error?: string; versionId?: string; progressPercent?: number; stageLabel?: string } | null = null;
    for (let i = 0; i < 900; i++) {
      const jr = await fetch(`${baseUrl}/api/jobs/${jobId}`, { headers: { Cookie: hostCookie } });
      assert.equal(jr.status, 200);
      finalJob = (await jr.json()) as { status: string; error?: string; versionId?: string; progressPercent?: number; stageLabel?: string };
      if (finalJob.status === 'completed' || finalJob.status === 'failed') break;
      await new Promise((r) => setTimeout(r, 500));
    }
    assert.ok(finalJob, 'Job status missing');
    assert.equal(
      finalJob.status,
      'completed',
      `Video render failed (${finalJob.status} @ ${finalJob.progressPercent ?? '?'}% "${finalJob.stageLabel ?? ''}"): ${finalJob.error}`
    );

    // Verify Library contains the new video with exact unchanged originalMessage & SHA-256
    const libRes = await fetch(`${baseUrl}/api/library`, { headers: { Cookie: hostCookie } });
    assert.equal(libRes.status, 200);
    const libData = (await libRes.json()) as {
      videos: Array<{
        id: string;
        originalMessage: string;
        originalMessageSha256: string;
        activeVersion: {
          id: string;
          fileSizeBytes: number;
          integrity: {
            segmentsReconstructedMatch: boolean;
            endingTextExactMatch: boolean;
            qualityReport?: { passed: boolean; framesRendered: number };
          };
        };
      }>;
    };
    assert.equal(libData.videos.length, 1);
    const vRec = libData.videos[0];
    assert.equal(vRec.originalMessage, originalMessage);
    assert.equal(vRec.originalMessageSha256, sha256Text(originalMessage));
    assert.ok(vRec.activeVersion, 'Initial video must have an active version');
    assert.equal(vRec.activeVersion!.integrity.segmentsReconstructedMatch, true);
    assert.equal(vRec.activeVersion!.integrity.endingTextExactMatch, true);
    assert.equal(vRec.activeVersion!.integrity.qualityReport?.passed, true);
    assert.ok(vRec.activeVersion!.fileSizeBytes > 25000, 'Rendered MP4 must be a real non-trivial video file');

    // Verify Selective Music-Only Regeneration
    const regenRes = await fetch(`${baseUrl}/api/videos/${videoId}/regenerate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
      body: JSON.stringify({
        mode: 'selective',
        settingsPatch: { musicTrack: 'velvet_romance', musicVolume: 0.5 },
      }),
    });
    assert.equal(regenRes.status, 202);
    const regenData = (await regenRes.json()) as { jobId: string };
    let regenJob: { status: string; error?: string } | null = null;
    for (let i = 0; i < 60; i++) {
      const jr = await fetch(`${baseUrl}/api/jobs/${regenData.jobId}`, { headers: { Cookie: hostCookie } });
      regenJob = (await jr.json()) as { status: string; error?: string };
      if (regenJob.status === 'completed' || regenJob.status === 'failed') break;
      await new Promise((r) => setTimeout(r, 300));
    }
    assert.equal(regenJob?.status, 'completed', `Music remux failed: ${regenJob?.error}`);

    // Verify Selective "Change Only Characters" + StoryStructure + Scene Upgrade Regeneration
    const charRegenRes = await fetch(`${baseUrl}/api/videos/${videoId}/regenerate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
      body: JSON.stringify({
        mode: 'selective',
        settingsPatch: {
          storyStructure: 'character_journey',
          environment: 'emerald_waterfall',
          characterDNA: {
            consistencySeed: 7771,
            sender: {
              role: 'sender',
              genderPresentation: 'masculine',
              skinToneHex: '#d7a17d',
              skinShadowHex: '#b27a57',
              hairStyle: 'curly_bob',
              hairColorHex: '#231b1c',
              outfitStyle: 'festive_kurta',
              outfitPrimaryHex: '#0f766e',
              outfitAccentHex: '#fde68a',
              eyeColorHex: '#2a1d19',
              hasGlasses: true,
              ageScale: 1,
            },
            recipient: {
              role: 'recipient',
              genderPresentation: 'feminine',
              skinToneHex: '#dfa985',
              skinShadowHex: '#b98360',
              hairStyle: 'braided_waves',
              hairColorHex: '#281d1d',
              outfitStyle: 'traditional_saree',
              outfitPrimaryHex: '#be185d',
              outfitAccentHex: '#fde8cb',
              eyeColorHex: '#281c18',
              hasGlasses: false,
              ageScale: 1,
            },
          },
          storyboard: [
            {
              sceneIndex: 0,
              phase: 'beginning',
              startFraction: 0,
              endFraction: 0.5,
              environment: 'emerald_waterfall',
              lighting: 'golden_hour',
              cameraShot: 'follow_character',
              characterAction: 'running_towards',
              expression: 'smiling',
              weatherEffect: 'sakura_petals',
              transitionIn: 'rain_to_blossoms',
              storyCaptionHint: 'running joyfully beside emerald falls',
            },
            {
              sceneIndex: 1,
              phase: 'ending',
              startFraction: 0.5,
              endFraction: 1,
              environment: 'cozy_indoor_window',
              lighting: 'candlelight_warm',
              cameraShot: 'extreme_closeup',
              characterAction: 'patting_head',
              actorRole: 'sender_to_recipient',
              dialogueSpeaker: 'sender',
              dialogueText: 'Always beside you!',
              expression: 'touched_amazed',
              weatherEffect: 'golden_embers',
              transitionIn: 'portal_walkthrough',
              storyCaptionHint: 'warm comfort close-up indoors',
            },
          ],
        },
      }),
    });
    assert.equal(charRegenRes.status, 202);
    const charRegenData = (await charRegenRes.json()) as { jobId: string };
    let charRegenJob: { status: string; error?: string } | null = null;
    for (let i = 0; i < 900; i++) {
      const jr = await fetch(`${baseUrl}/api/jobs/${charRegenData.jobId}`, { headers: { Cookie: hostCookie } });
      charRegenJob = (await jr.json()) as { status: string; error?: string };
      if (charRegenJob.status === 'completed' || charRegenJob.status === 'failed') break;
      await new Promise((r) => setTimeout(r, 500));
    }
    assert.equal(charRegenJob?.status, 'completed', `Character/Scene selective regen failed: ${charRegenJob?.error}`);

    const postCharLib = await fetch(`${baseUrl}/api/library`, { headers: { Cookie: hostCookie } });
    const postCharData = (await postCharLib.json()) as {
      videos: Array<{
        originalMessage: string;
        originalMessageSha256: string;
        versions: unknown[];
        activeVersion: {
          settings: {
            storyStructure?: string;
            environment: string;
            characterDNA?: { consistencySeed: number };
            storyboard?: Array<{ transitionIn?: string }>;
          };
          integrity: { segmentsReconstructedMatch: boolean; endingTextExactMatch: boolean };
        };
      }>;
    };
    const updatedVid = postCharData.videos[0];
    assert.equal(updatedVid.originalMessage, originalMessage, 'Original message must remain 100% invariant across character regeneration');
    assert.equal(updatedVid.originalMessageSha256, sha256Text(originalMessage));
    assert.equal(updatedVid.activeVersion.integrity.segmentsReconstructedMatch, true);
    assert.equal(updatedVid.activeVersion.integrity.endingTextExactMatch, true);
    assert.equal(updatedVid.activeVersion.settings.storyStructure, 'character_journey');
    assert.equal(updatedVid.activeVersion.settings.characterDNA?.consistencySeed, 7771);
    assert.equal(updatedVid.activeVersion.settings.storyboard?.[0]?.transitionIn, 'rain_to_blossoms');
    assert.ok(updatedVid.versions.length >= 3, 'Version history must preserve initial + music + character/scene versions');

    // Verify Custom Background & Custom Music Upload + Visual Frame & Audio Verification in Exported MP4
    let uploadedBgKey = '';
    if (srvConfig.ffmpegPath) {
      const bgPngPath = path.join(testDataDir, 'custom-bg-pink.png');
      const customWavPath = path.join(testDataDir, 'custom-music-tone.wav');
      spawnSync(
        srvConfig.ffmpegPath,
        ['-y', '-f', 'lavfi', '-i', 'color=c=#ec4899:s=256x256:d=1', '-frames:v', '1', bgPngPath],
        { stdio: 'ignore' }
      );
      spawnSync(
        srvConfig.ffmpegPath,
        ['-y', '-f', 'lavfi', '-i', 'sine=frequency=523.25:duration=2.0:sample_rate=44100', '-ac', '2', customWavPath],
        { stdio: 'ignore' }
      );

      const bgUpRes = await fetch(`${baseUrl}/api/media/upload-background`, {
        method: 'POST',
        headers: {
          Cookie: hostCookie,
          'Content-Type': 'image/png',
          'x-file-name': encodeURIComponent('pink-garden.png'),
        },
        body: fs.readFileSync(bgPngPath),
      });
      assert.equal(bgUpRes.status, 201, 'Custom background PNG upload must succeed');
      const bgUpJson = (await bgUpRes.json()) as { assetKey: string; width?: number; height?: number };
      assert.equal(bgUpJson.width, 256);
      assert.equal(bgUpJson.height, 256);
      uploadedBgKey = bgUpJson.assetKey;

      const unauthAsset = await fetch(`${baseUrl}/api/media/asset?key=${encodeURIComponent(uploadedBgKey)}`);
      assert.equal(unauthAsset.status, 401, 'Unauthenticated access to custom asset must fail with HTTP 401');

      const ownerAsset = await fetch(`${baseUrl}/api/media/asset?key=${encodeURIComponent(uploadedBgKey)}`, {
        headers: { Cookie: hostCookie },
      });
      assert.equal(ownerAsset.status, 200, 'Owner must be able to stream uploaded custom asset');

      const audUpRes = await fetch(`${baseUrl}/api/media/upload-music`, {
        method: 'POST',
        headers: {
          Cookie: hostCookie,
          'Content-Type': 'audio/wav',
          'x-file-name': encodeURIComponent('custom-love.wav'),
        },
        body: fs.readFileSync(customWavPath),
      });
      assert.equal(audUpRes.status, 201, 'Custom WAV music upload must succeed');
      const audUpJson = (await audUpRes.json()) as { assetKey: string; durationSeconds: number };
      assert.ok(audUpJson.durationSeconds >= 1.5 && audUpJson.durationSeconds <= 2.5);

      const customRegenRes = await fetch(`${baseUrl}/api/videos/${videoId}/regenerate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
        body: JSON.stringify({
          mode: 'selective',
          settingsPatch: {
            backgroundConfig: {
              mode: 'custom_image',
              assetKey: uploadedBgKey,
              fileName: 'pink-garden.png',
              mimeType: 'image/png',
              fitMode: 'cover',
              zoom: 1.12,
              offsetX: 0,
              offsetY: 0,
              blurAmount: 0,
              ambientBlend: 0.08,
            },
            musicConfig: {
              mode: 'custom_upload',
              assetKey: audUpJson.assetKey,
              fileName: 'custom-love.wav',
              mimeType: 'audio/wav',
              originalDurationSec: audUpJson.durationSeconds,
              trimStartSec: 0.2,
              trimEndSec: 1.6,
              loopIfShorter: true,
              duckingForNarration: true,
            },
            musicVolume: 0.65,
            voiceNarration: {
              enabled: true,
              language: 'en',
              voiceGender: 'female',
              speed: 1,
              volume: 0.9,
              mode: 'message_narration',
            },
          },
        }),
      });
      assert.equal(customRegenRes.status, 202);
      const customJobJson = (await customRegenRes.json()) as { jobId: string };
      let customJob: { status: string; error?: string } | null = null;
      for (let i = 0; i < 900; i++) {
        const jr = await fetch(`${baseUrl}/api/jobs/${customJobJson.jobId}`, { headers: { Cookie: hostCookie } });
        customJob = (await jr.json()) as { status: string; error?: string };
        if (customJob.status === 'completed' || customJob.status === 'failed') break;
        await new Promise((r) => setTimeout(r, 500));
      }
      assert.equal(customJob?.status, 'completed', `Custom BG + Custom Music render failed: ${customJob?.error}`);

      const customLibRes = await fetch(`${baseUrl}/api/library`, { headers: { Cookie: hostCookie } });
      const customLibJson = (await customLibRes.json()) as {
        videos: Array<{
          activeVersion: {
            id: string;
            settings: { backgroundConfig?: { mode: string }; musicConfig?: { mode: string }; voiceNarration?: { enabled: boolean } };
          };
        }>;
      };
      const vCustom = customLibJson.videos[0].activeVersion;
      assert.equal(vCustom.settings.backgroundConfig?.mode, 'custom_image');
      assert.equal(vCustom.settings.musicConfig?.mode, 'custom_upload');

      // Download exported MP4 & inspect corner pixels to verify uploaded #ec4899 background actually rendered!
      const customMp4Res = await fetch(`${baseUrl}/api/videos/${videoId}/versions/${vCustom.id}/download`, {
        headers: { Cookie: hostCookie },
      });
      assert.equal(customMp4Res.status, 200);
      const customMp4Path = path.join(testDataDir, 'custom-bg-mus.mp4');
      fs.writeFileSync(customMp4Path, Buffer.from(await customMp4Res.arrayBuffer()));
      const rgbOut = spawnSync(
        srvConfig.ffmpegPath,
        ['-ss', '2.0', '-i', customMp4Path, '-frames:v', '1', '-vf', 'scale=16:16', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
        { encoding: null }
      );
      const rgb = rgbOut.stdout;
      assert.ok(rgb && rgb.length >= 16 * 16 * 3, 'Must extract frame RGB bytes from custom-background MP4');
      // Top-left corner pixel [0,0] comes straight from uploaded #ec4899 (R>>G)
      const r0 = rgb[0];
      const g0 = rgb[1];
      const b0 = rgb[2];
      assert.ok(r0 > g0 + 35 && b0 > g0 + 15, `Corner pixel (${r0},${g0},${b0}) must match uploaded pink photo`);

      // Switch Music-Only back to AI track & verify custom_image background & narration flag remain preserved
      const musSwitchRes = await fetch(`${baseUrl}/api/videos/${videoId}/regenerate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
        body: JSON.stringify({
          mode: 'selective',
          settingsPatch: {
            musicTrack: 'velvet_romance',
            musicConfig: { mode: 'ai_recommended', trimStartSec: 0, loopIfShorter: true, duckingForNarration: true },
          },
        }),
      });
      assert.equal(musSwitchRes.status, 202);
      const musSwitchData = (await musSwitchRes.json()) as { jobId: string };
      let musSwitchJob: { status: string } | null = null;
      for (let i = 0; i < 60; i++) {
        const jr = await fetch(`${baseUrl}/api/jobs/${musSwitchData.jobId}`, { headers: { Cookie: hostCookie } });
        musSwitchJob = (await jr.json()) as { status: string };
        if (musSwitchJob.status === 'completed' || musSwitchJob.status === 'failed') break;
        await new Promise((r) => setTimeout(r, 300));
      }
      assert.equal(musSwitchJob?.status, 'completed', 'Music-only remux from custom upload back to AI track must succeed');
      const afterSwitchLib = (await (await fetch(`${baseUrl}/api/library`, { headers: { Cookie: hostCookie } })).json()) as {
        videos: Array<{ activeVersion: { settings: { backgroundConfig?: { mode: string }; voiceNarration?: { enabled: boolean } } } }>;
      };
      assert.equal(afterSwitchLib.videos[0].activeVersion.settings.backgroundConfig?.mode, 'custom_image');
      assert.equal(afterSwitchLib.videos[0].activeVersion.settings.voiceNarration?.enabled, true);
    }

    // Verify Recipient Password Protection Gate (no host cookie!)
    const lockedMeta = await fetch(`${baseUrl}/api/share/${shareSlug}/meta`);
    const lockedJson = (await lockedMeta.json()) as { authenticated: boolean; recipientName?: string };
    assert.equal(lockedJson.authenticated, false);
    assert.equal(lockedJson.recipientName, undefined, 'Must not expose recipient name before unlock');

    const blockedVid = await fetch(`${baseUrl}/api/share/${shareSlug}/video`);
    assert.equal(blockedVid.status, 401, 'Share video stream must reject unauthenticated requests');

    const wrongUnlock = await fetch(`${baseUrl}/api/share/${shareSlug}/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'wrong-password' }),
    });
    assert.equal(wrongUnlock.status, 401);

    const goodUnlock = await fetch(`${baseUrl}/api/share/${shareSlug}/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: sharePassword }),
    });
    assert.equal(goodUnlock.status, 200);
    const shareCookie = goodUnlock.headers.get('set-cookie')?.split(';')[0] || '';
    assert.ok(shareCookie.length > 10);

    // Check unlocked meta + Range streaming + download
    const unlockedMeta = await fetch(`${baseUrl}/api/share/${shareSlug}/meta`, {
      headers: { Cookie: shareCookie },
    });
    const unlockedJson = (await unlockedMeta.json()) as { authenticated: boolean; recipientName: string; welcomeMessage: string };
    assert.equal(unlockedJson.authenticated, true);
    assert.equal(unlockedJson.recipientName, 'Kavin');
    assert.ok(unlockedJson.welcomeMessage.length > 10);

    const rangeVid = await fetch(`${baseUrl}/api/share/${shareSlug}/video`, {
      headers: { Cookie: shareCookie, Range: 'bytes=0-1023' },
    });
    assert.equal(rangeVid.status, 206, 'Recipient video stream must support HTTP 206 Range playback');
    const chunkBuf = Buffer.from(await rangeVid.arrayBuffer());
    assert.equal(chunkBuf.length, 1024);
    assert.equal(chunkBuf.subarray(4, 8).toString('ascii'), 'ftyp', 'Streamed file must be a real MP4 container');

    // Verify Independent Library Removal Rule (Section 15)
    const delLib = await fetch(`${baseUrl}/api/videos/${videoId}/library`, {
      method: 'DELETE',
      headers: { Cookie: hostCookie },
    });
    assert.equal(delLib.status, 200);

    const emptyLibRes = await fetch(`${baseUrl}/api/library`, { headers: { Cookie: hostCookie } });
    const emptyLib = (await emptyLibRes.json()) as { videos: unknown[] };
    assert.equal(emptyLib.videos.length, 0, 'Video must be hidden from host library');

    // Recipient share link MUST STILL WORK after library removal!
    const stillWorks = await fetch(`${baseUrl}/api/share/${shareSlug}/download`, {
      headers: { Cookie: shareCookie },
    });
    assert.equal(stillWorks.status, 200, 'Recipient download must remain active after host removes from library');
    const dlBytes = Buffer.from(await stillWorks.arrayBuffer());
    assert.ok(dlBytes.length > 25000);

    // Verify thumbnail JPEG bytes & audio preview endpoint (with fade/sfx params)
    const thumbRes = await fetch(`${baseUrl}/api/videos/${videoId}/versions/${vRec.activeVersion!.id}/thumbnail`, {
      headers: { Cookie: hostCookie },
    });
    assert.equal(thumbRes.status, 200);
    const thumbBuf = Buffer.from(await thumbRes.arrayBuffer());
    assert.equal(thumbBuf[0], 0xff);
    assert.equal(thumbBuf[1], 0xd8);

    const audRes = await fetch(`${baseUrl}/api/audio-preview?track=velvet_romance&volume=0.8&fadeInSec=0.6&fadeOutSec=1.0&sfxVolume=0.5`);
    assert.equal(audRes.status, 200);
    const audBuf = Buffer.from(await audRes.arrayBuffer());
    assert.equal(audBuf.subarray(0, 4).toString('ascii'), 'RIFF');

    // Verify Phase 1-4 upgrade endpoints: drafts CRUD, rename, duplicate, single-scene regen, share controls & stats
    const capsRes = await fetch(`${baseUrl}/api/capabilities`);
    assert.equal(capsRes.status, 200);
    const capsJson = (await capsRes.json()) as { supportedFormats: string[]; voiceTts?: { browserPreviewSupported: boolean } };
    assert.ok(capsJson.supportedFormats.includes('4:5'), 'Capabilities must expose 4:5 aspect format');
    assert.equal(capsJson.voiceTts?.browserPreviewSupported, true, 'Capabilities must expose honest voiceTts info');

    const draftSaveRes = await fetch(`${baseUrl}/api/drafts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
      body: JSON.stringify({
        title: 'Monsoon Memory Draft',
        stepIndex: 2,
        input: {
          originalMessage,
          recipientName: 'Kavin',
          relationship: 'Best friend',
          relationshipCategory: 'Best friend',
          purpose: 'Thank you',
          purposeCategory: 'Thank you',
          occasion: 'Friendship Day',
          occasionCategory: 'Friendship Day',
          optional: { personalMemories: 'Coffee on hostel roof', favouritePlaces: 'Marina Beach' },
          uiLanguage: 'en',
        },
      }),
    });
    assert.equal(draftSaveRes.status, 200);
    const draftJson = (await draftSaveRes.json()) as { draft: { id: string; stepIndex: number } };
    assert.equal(draftJson.draft.stepIndex, 2);

    const draftsListRes = await fetch(`${baseUrl}/api/drafts`, { headers: { Cookie: hostCookie } });
    assert.equal(draftsListRes.status, 200);
    const draftsList = (await draftsListRes.json()) as { drafts: Array<{ id: string }> };
    assert.ok(draftsList.drafts.some((d) => d.id === draftJson.draft.id), 'Saved draft must list back from DB');

    // Backend validation checks: /api/analyze works without password & checks mandatory bond fields; generate rejects whitespace password
    const analyzeNoPwRes = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
      body: JSON.stringify({
        originalMessage,
        recipientName: 'Kavin',
        relationship: 'Best friend',
        purpose: 'Thank you',
        occasion: 'Friendship Day',
        optional: {},
        uiLanguage: 'en',
      }),
    });
    assert.equal(analyzeNoPwRes.status, 200, '/api/analyze must succeed without requiring sharePassword');

    const badAnalyzeRes = await fetch(`${baseUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
      body: JSON.stringify({
        originalMessage,
        recipientName: 'Kavin',
        relationship: '',
        purpose: 'Thank you',
        occasion: 'Friendship Day',
        optional: {},
        uiLanguage: 'en',
      }),
    });
    assert.equal(badAnalyzeRes.status, 400, '/api/analyze must reject empty mandatory relationship');

    const blankPwGenRes = await fetch(`${baseUrl}/api/videos/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
      body: JSON.stringify({
        input: {
          originalMessage,
          recipientName: 'Kavin',
          relationship: 'Best friend',
          relationshipCategory: 'Best friend',
          purpose: 'Thank you',
          purposeCategory: 'Thank you',
          occasion: 'Friendship Day',
          occasionCategory: 'Friendship Day',
          optional: {},
          uiLanguage: 'en',
        },
        sharePassword: '    ',
      }),
    });
    assert.equal(blankPwGenRes.status, 400, 'Backend generation must reject whitespace-only share passwords');

    const singleSceneRes = await fetch(`${baseUrl}/api/analyze/scene`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
      body: JSON.stringify({
        sceneIndex: 1,
        existingBeat: {
          sceneIndex: 1,
          phase: 'middle',
          startFraction: 0.33,
          endFraction: 0.67,
          environment: 'starry_shoreline',
          lighting: 'candlelight_warm',
          cameraShot: 'medium_two_shot',
          characterAction: 'standing_gaze',
          actorRole: 'both',
          expression: 'smiling',
          weatherEffect: 'stars_glow',
          transitionIn: 'smooth_dissolve',
          storyCaptionHint: 'Middle scene',
        },
        input: {
          originalMessage,
          recipientName: 'Kavin',
          relationship: 'Best friend',
          relationshipCategory: 'Best friend',
          purpose: 'Thank you',
          purposeCategory: 'Thank you',
          occasion: 'Friendship Day',
          occasionCategory: 'Friendship Day',
          optional: {},
          uiLanguage: 'en',
        },
      }),
    });
    assert.equal(singleSceneRes.status, 200);
    const singleSceneData = (await singleSceneRes.json()) as { beat: { sceneIndex: number; characterAction: string } };
    assert.equal(singleSceneData.beat.sceneIndex, 1);
    assert.ok(singleSceneData.beat.characterAction.length > 0);

    const renameRes = await fetch(`${baseUrl}/api/videos/${videoId}/meta`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
      body: JSON.stringify({ title: 'Kavin Tribute Film' }),
    });
    assert.equal(renameRes.status, 200);

    const includeAllRes = await fetch(`${baseUrl}/api/library?includeAll=true`, { headers: { Cookie: hostCookie } });
    assert.equal(includeAllRes.status, 200);
    const singleVideoAfterRename = await fetch(`${baseUrl}/api/videos/${videoId}`, { headers: { Cookie: hostCookie } });
    assert.equal(singleVideoAfterRename.status, 200);
    const singleVideoData = (await singleVideoAfterRename.json()) as { video: { title?: string } };
    assert.equal(singleVideoData.video.title, 'Kavin Tribute Film');

    const dupRes = await fetch(`${baseUrl}/api/videos/${videoId}/duplicate`, {
      method: 'POST',
      headers: { Cookie: hostCookie },
    });
    assert.equal(dupRes.status, 201);

    // Disable recipient download briefly -> must return 403 on download, then re-enable before browser test
    const dlLockRes = await fetch(`${baseUrl}/api/videos/${videoId}/share-settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
      body: JSON.stringify({ allowDownload: false, includeSenderInShare: true }),
    });
    assert.equal(dlLockRes.status, 200);
    const blockedDl = await fetch(`${baseUrl}/api/share/${shareSlug}/download`, { headers: { Cookie: shareCookie } });
    assert.equal(blockedDl.status, 403, 'Disabled download must block recipient download endpoint');

    const expRes = await fetch(`${baseUrl}/api/videos/${videoId}/share-settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
      body: JSON.stringify({ shareExpiresAt: '2020-01-01T00:00:00.000Z' }),
    });
    assert.equal(expRes.status, 200);
    const expiredCheck = await fetch(`${baseUrl}/api/share/${shareSlug}/meta`);
    assert.equal(expiredCheck.status, 410, 'Expired share link must return HTTP 410');

    // Restore share active + download enabled for downstream Chromium tests, verify share-stats
    await fetch(`${baseUrl}/api/videos/${videoId}/share-settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
      body: JSON.stringify({ shareActive: true, allowDownload: true, shareExpiresAt: null }),
    });
    const statsRes = await fetch(`${baseUrl}/api/videos/${videoId}/share-stats`, { headers: { Cookie: hostCookie } });
    assert.equal(statsRes.status, 200);
    const statsJson = (await statsRes.json()) as { shareAccessCount: number; logs: unknown[] };
    assert.ok(statsJson.shareAccessCount >= 1 && statsJson.logs.length >= 1, 'Share access stats must record recipient unlock/download events');

    // Regression guards: cross-user draft isolation (404), cross-user video isolation (404), and whitespace password rejection (400)
    const otherRegRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Other User',
        email: 'other-regression@example.com',
        password: 'OtherUserPass#99',
      }),
    });
    assert.equal(otherRegRes.status, 201);
    const otherCookie = otherRegRes.headers.get('set-cookie')?.split(';')[0] || '';
    assert.ok(otherCookie.length > 10);

    const crossDraftOverwriteRes = await fetch(`${baseUrl}/api/drafts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: otherCookie },
      body: JSON.stringify({
        id: draftJson.draft.id,
        title: 'Tampered Draft',
        stepIndex: 0,
        input: { originalMessage: 'Tampered' },
      }),
    });
    assert.equal(crossDraftOverwriteRes.status, 404, 'Cross-user draft overwrite must return HTTP 404');

    const crossDraftDeleteRes = await fetch(`${baseUrl}/api/drafts/${draftJson.draft.id}`, {
      method: 'DELETE',
      headers: { Cookie: otherCookie },
    });
    assert.equal(crossDraftDeleteRes.status, 404, 'Cross-user draft delete must return HTTP 404');

    const crossVideoReadRes = await fetch(`${baseUrl}/api/videos/${videoId}`, {
      headers: { Cookie: otherCookie },
    });
    assert.equal(crossVideoReadRes.status, 404, 'Cross-user video read must return HTTP 404');

    if (uploadedBgKey) {
      const crossAssetRes = await fetch(`${baseUrl}/api/media/asset?key=${encodeURIComponent(uploadedBgKey)}`, {
        headers: { Cookie: otherCookie },
      });
      assert.equal(crossAssetRes.status, 403, 'Cross-user custom asset fetch must return HTTP 403');
    }

    const delDraftRes = await fetch(`${baseUrl}/api/drafts/${draftJson.draft.id}`, {
      method: 'DELETE',
      headers: { Cookie: hostCookie },
    });
    assert.equal(delDraftRes.status, 200);

    // Reject whitespace-only password updates
    const blankPwPatch = await fetch(`${baseUrl}/api/videos/${videoId}/share-password`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
      body: JSON.stringify({ newPassword: '    ' }),
    });
    assert.equal(blankPwPatch.status, 400, 'Whitespace-only share password update must return HTTP 400');

    // Verify password reset invalidates old recipient cookie!
    const newSharePass = 'starlight-2026';
    const pwPatch = await fetch(`${baseUrl}/api/videos/${videoId}/share-password`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: hostCookie },
      body: JSON.stringify({ newPassword: newSharePass }),
    });
    assert.equal(pwPatch.status, 200);

    const oldCookieBlocked = await fetch(`${baseUrl}/api/share/${shareSlug}/video`, {
      headers: { Cookie: shareCookie },
    });
    assert.equal(oldCookieBlocked.status, 401, 'Old recipient session must be invalidated after password reset');

    // Verify full Recipient UI experience in real Chromium browser (/v/:slug)
    const chromiumPath = detectChromiumExecutable();
    assert.ok(chromiumPath);
    const browser = await puppeteer.launch({
      executablePath: chromiumPath,
      headless: true,
      protocolTimeout: 600_000,
      args: [
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-webgl',
      ],
    });
    try {
      const page = await browser.newPage();
      await page.goto(`${baseUrl}/v/${shareSlug}`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('input[type="password"]');

      // Wrong password attempt in UI
      await page.type('input[type="password"]', 'bad-pw');
      await page.click('button[type="submit"]');
      await page.waitForFunction(() => document.body.innerText.includes('Incorrect password'));

      // Correct password unlocks Personalized Welcome Page
      await page.evaluate(() => {
        const inp = document.querySelector('input[type="password"]') as HTMLInputElement;
        inp.value = '';
      });
      await page.click('input[type="password"]', { clickCount: 3 });
      await page.type('input[type="password"]', newSharePass);
      await page.click('button[type="submit"]');
      await page.waitForFunction(() => document.body.innerText.includes('Open Your Surprise'));
      const welcomeText = await page.evaluate(() => document.body.innerText);
      assert.ok(welcomeText.includes('Kavin'), 'Welcome page must greet recipient by name');
      assert.ok(welcomeText.includes('Friendship Day'), 'Welcome page must display occasion');

      // Click Open Your Surprise -> Video Player loads real MP4
      await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        btns.find((b) => b.textContent?.includes('Open Your Surprise'))?.click();
      });
      await page.waitForSelector('video');
      await page.waitForFunction(() => {
        const v = document.querySelector('video');
        return Boolean(v && v.readyState >= 1 && v.duration > 5);
      });
      const playerPageText = await page.evaluate(() => document.body.innerText);
      assert.ok(playerPageText.includes('Never change!'), 'Recipient playback must show preserved original message card');
      await page.close();

      // Verify Browser WebCodecs creation pipeline end-to-end (used on 512MB Render Free!)
      const studioPage = await browser.newPage();
      await studioPage.goto(`${baseUrl}/`, { waitUntil: 'networkidle0' });
      await studioPage.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        btns.find((b) => b.textContent?.includes('Sign In'))?.click();
      });
      await studioPage.waitForSelector('input[type="email"]');
      await studioPage.type('input[placeholder="Danya"]', 'WebCodecsTester');
      await studioPage.type('input[type="email"]', 'webcodecs@example.com');
      await studioPage.type('input[placeholder="••••••••"]', 'test-host-pass');
      await studioPage.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button[type="submit"]'));
        (btns[btns.length - 1] as HTMLButtonElement)?.click();
      });
      await studioPage.waitForFunction(() => document.body.innerText.includes('WebCodecsTester'));

      const initialBlankStep1 = await studioPage.evaluate(() => {
        const ta = document.querySelector('textarea') as HTMLTextAreaElement | null;
        const rec = document.querySelector('input[placeholder*="Ananya"]') as HTMLInputElement | null;
        const sels = Array.from(document.querySelectorAll('select')).map((s) => (s as HTMLSelectElement).value);
        return {
          msgEmpty: ta?.value === '',
          recEmpty: rec?.value === '',
          bondSelectsEmpty: sels.slice(0, 3).every((v) => v === ''),
        };
      });
      assert.equal(initialBlankStep1.msgEmpty, true, 'Step 1 message must open blank on page load');
      assert.equal(initialBlankStep1.recEmpty, true, 'Step 1 recipient name must open blank on page load');
      assert.equal(initialBlankStep1.bondSelectsEmpty, true, 'Step 1 relationship/purpose/occasion must open blank without pre-filled answers');

      await studioPage.type('textarea', 'Happy Birthday Ananya! 🎂\nஉன் கனவுகள் அனைத்தும் நனவாகட்டும் ❤️');
      await studioPage.type('input[placeholder*="Ananya"]', 'Ananya');
      for (const selHandle of await studioPage.$$('select')) {
        const opts = await selHandle.evaluate((el) => Array.from((el as HTMLSelectElement).options).map((o) => o.value));
        if (opts.includes('Best friend')) await selHandle.select('Best friend');
        else if (opts.includes('Birthday wish')) await selHandle.select('Birthday wish');
        else if (opts.includes('Birthday')) await selHandle.select('Birthday');
      }
      // Navigate 7-step Creation Wizard -> Step 5 (Media & Audio) -> choose 720p -> Step 6 (Preview) -> Step 7 (Generate)
      await studioPage.click('button[data-step-index="4"]');
      await studioPage.waitForFunction(() =>
        Array.from(document.querySelectorAll('select')).some((el) =>
          Array.from((el as HTMLSelectElement).options).some((o) => o.value === '720p')
        )
      );
      for (const selHandle of await studioPage.$$('select')) {
        const has720 = await selHandle.evaluate((el) =>
          Array.from((el as HTMLSelectElement).options).some((o) => o.value === '720p')
        );
        if (has720) {
          await selHandle.select('720p');
          break;
        }
      }
      // Enable real server-side Tamil voice narration + lip-sync inside WebCodecs MP4 test
      await studioPage.evaluate(() => {
        const cb = Array.from(document.querySelectorAll('label'))
          .find((l) => l.textContent?.includes('Enable Narration') || l.textContent?.includes('Narration Enabled'))
          ?.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
        if (cb && !cb.checked) cb.click();
      });
      for (const selHandle of await studioPage.$$('select')) {
        const hasTa = await selHandle.evaluate((el) =>
          Array.from((el as HTMLSelectElement).options).some((o) => o.value === 'ta')
        );
        if (hasTa) {
          await selHandle.select('ta');
          break;
        }
      }
      await studioPage.click('button[data-step-index="5"]');
      await new Promise((r) => setTimeout(r, 150));
      await studioPage.click('button[data-step-index="6"]');
      await studioPage.waitForSelector('input[placeholder*="moon-bloom"]');
      await studioPage.type('input[placeholder*="moon-bloom"]', 'ananya-gift-99');
      await studioPage.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button[type="submit"]'));
        (btns[0] as HTMLButtonElement)?.click();
      });

      await studioPage.waitForFunction(
        () => document.body.innerText.includes('100% Original Message Verified'),
        { timeout: 540000, polling: 4000 }
      );
      await studioPage.waitForFunction(() => {
        const v = document.querySelector('video');
        return Boolean(v && v.readyState >= 1 && v.duration > 8);
      });

      // Verify Update Music Only preserves Tamil voice narration even when soundtrack = 'none', & keeps stable player frame height
      for (const selHandle of await studioPage.$$('select')) {
        const isMusicSelect = await selHandle.evaluate((el) => {
          const vals = Array.from((el as HTMLSelectElement).options).map((o) => o.value);
          return vals.includes('velvet_romance') && vals.includes('none');
        });
        if (isMusicSelect) {
          await selHandle.select('none');
          break;
        }
      }
      await studioPage.evaluate(() => {
        const b = Array.from(document.querySelectorAll('button')).find((el) =>
          el.textContent?.includes('Update Music Only')
        );
        (b as HTMLButtonElement | undefined)?.click();
      });
      await studioPage.waitForFunction(() => document.body.innerText.includes('Music Updated ('), {
        timeout: 90_000,
        polling: 500,
      });
      const playerBoxHeight = await studioPage.evaluate(() => {
        const frame = document.querySelector('[data-testid="workspace-player-frame"]');
        return frame ? frame.getBoundingClientRect().height : 0;
      });
      assert.ok(playerBoxHeight >= 220, `Player container must not collapse on version switch (got ${playerBoxHeight}px)`);

      const wcCookie = (await studioPage.cookies(baseUrl)).map((c) => `${c.name}=${c.value}`).join('; ');
      const wcLibRes = await fetch(`${baseUrl}/api/library`, { headers: { Cookie: wcCookie } });
      const wcLibJson = (await wcLibRes.json()) as {
        videos: Array<{ id: string; activeVersion: { id: string; settings: { musicTrack: string; voiceNarration?: { enabled: boolean } } } }>;
      };
      const wcVid = wcLibJson.videos[0];
      assert.equal(wcVid.activeVersion.settings.musicTrack, 'none');
      assert.equal(wcVid.activeVersion.settings.voiceNarration?.enabled, true);

      // Even with music='none', FFmpeg must detect non-silent voice narration inside the remuxed MP4
      const v2Dl = await fetch(`${baseUrl}/api/videos/${wcVid.id}/versions/${wcVid.activeVersion.id}/download`, {
        headers: { Cookie: wcCookie },
      });
      assert.equal(v2Dl.status, 200);
      const tmpV2Path = path.join(testDataDir, 'music-none-voice-check.mp4');
      fs.writeFileSync(tmpV2Path, Buffer.from(await v2Dl.arrayBuffer()));
      const { spawnSync: _ignored } = { spawnSync };
      void _ignored;
      if (srvConfig.ffmpegPath) {
        const vd = spawnSync(srvConfig.ffmpegPath, ['-i', tmpV2Path, '-af', 'volumedetect', '-vn', '-f', 'null', '-'], {
          encoding: 'utf8',
        });
        const maxVolMatch = /max_volume:\s*([-\d.]+)\s*dB/.exec(vd.stderr || '');
        const maxVolDb = maxVolMatch ? Number.parseFloat(maxVolMatch[1]) : -91;
        assert.ok(maxVolDb > -45, `Preserved Tamil narration audio expected > -45 dB even with music=none, got ${maxVolDb} dB`);
      }

      await studioPage.close();
    } finally {
      await browser.close().catch(() => undefined);
    }

    // Verify /api/health exposes deployment telemetry without secrets
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { ok: boolean; gitCommit?: string | null };
    assert.equal(healthJson.ok, true);
    assert.ok('gitCommit' in healthJson, '/api/health must include gitCommit telemetry');

    // Verify permanent deletion permanently removes video, revokes share link & deletes stored blobs
    const objectsRoot = path.join(testDataDir, 'objects');
    const permDelRes = await fetch(`${baseUrl}/api/videos/${videoId}`, {
      method: 'DELETE',
      headers: { Cookie: hostCookie },
    });
    assert.equal(permDelRes.status, 200);
    const postDelMeta = await fetch(`${baseUrl}/api/share/${shareSlug}/meta`);
    assert.equal(postDelMeta.status, 404, 'Permanent delete must invalidate share URL too');
    const leftoverVideoFiles = fs.existsSync(path.join(objectsRoot, 'videos', videoId))
      ? fs.readdirSync(path.join(objectsRoot, 'videos', videoId))
      : [];
    assert.equal(leftoverVideoFiles.length, 0, 'Permanent delete must remove stored MP4 files from storage');

    console.log('   ✓ Passed E2E render, MP4/JPEG checks, audio preview, password reset, Range stream, independent library removal & full recipient browser flow!');
  } finally {
    cleanup();
  }
}

async function testUpgradePrimitives() {
  console.log('6) Testing 4:5 dimensions, optional memories preservation, single-scene regen, and honest voice capabilities...');
  const dim720 = getDimensionsForFormatAndQuality('4:5', '720p');
  assert.equal(dim720.width, 720);
  assert.equal(dim720.height, 900);
  assert.equal(dim720.width % 2, 0);
  assert.equal(dim720.height % 2, 0);

  const dim1080 = getDimensionsForFormatAndQuality('4:5', '1080p');
  assert.equal(dim1080.width, 1080);
  assert.equal(dim1080.height, 1350);

  const voiceCaps = detectVoiceCapabilities();
  assert.equal(typeof voiceCaps.serverSynthesisAvailable, 'boolean');
  assert.equal(voiceCaps.browserPreviewSupported, true);
  assert.ok(voiceCaps.note.length > 10);

  if (voiceCaps.serverSynthesisAvailable) {
    const ttsTmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vidan-tts-test-'));
    try {
      const enWav = path.join(ttsTmpDir, 'en.wav');
      const enRes = await synthesizeNarrationWav({
        text: 'You always light up every room you enter.',
        config: {
          enabled: true,
          language: 'en',
          gender: 'female',
          tone: 'warm',
          speed: 1.0,
          volume: 0.9,
          narrationSource: 'custom_script',
          customScript: 'You always light up every room you enter.',
          enableLipSync: true,
        },
        outputWavPath: enWav,
        fps: 24,
        totalFrames: 120,
        delaySeconds: 0.8,
      });
      assert.equal(enRes.ok, true, `English server TTS failed: ${enRes.reason}`);
      assert.ok(fs.statSync(enWav).size > 20_000, 'English WAV should contain real speech frames');
      assert.equal(enRes.lipSyncFrames?.[0], 0, 'Lip-sync frame 0 must respect 0.8s adelay offset');
      assert.ok(enRes.lipSyncFrames?.slice(19).some((v) => v > 0.05), 'Spoken EN frames must drive non-zero lip openness');

      const taWav = path.join(ttsTmpDir, 'ta.wav');
      const taRes = await synthesizeNarrationWav({
        text: 'வணக்கம் அன்பே. என்றும் உன் நினைவுகளுடன் நான் இருக்கிறேன்.',
        config: {
          enabled: true,
          language: 'ta',
          gender: 'male',
          tone: 'warm',
          speed: 1.0,
          volume: 0.9,
          narrationSource: 'custom_script',
          customScript: 'வணக்கம் அன்பே.',
          enableLipSync: true,
        },
        outputWavPath: taWav,
        fps: 24,
        totalFrames: 120,
        delaySeconds: 0.8,
      });
      assert.equal(taRes.ok, true, `Tamil server TTS failed: ${taRes.reason}`);
      assert.ok(fs.statSync(taWav).size > 20_000, 'Tamil WAV should contain real speech frames');
      assert.ok(taRes.lipSyncFrames?.slice(19).some((v) => v > 0.05), 'Spoken Tamil frames must drive non-zero lip openness');
      const directEnv = extractLipSyncEnvelopeFromWav(taWav, 120, 24, 0);
      assert.ok(directEnv.length === 120);
    } finally {
      fs.rmSync(ttsTmpDir, { recursive: true, force: true });
    }
  }

  const orig = 'Appa, thank you for standing behind every step I took 🙏';
  const memInput: VideoInputPayload = {
    originalMessage: orig,
    recipientName: 'Appa',
    relationship: 'Father',
    relationshipCategory: 'Father',
    purpose: 'Thank you',
    purposeCategory: 'Thank you',
    occasion: 'Father’s Day',
    occasionCategory: 'Father’s Day',
    optional: {
      personalMemories: 'Early morning cycle rides to school in the drizzle',
      favouritePlaces: 'Temple tank steps at dawn',
      importantDates: 'June 18',
      personalNicknames: 'Pappa',
    },
    uiLanguage: 'en',
    format: '4:5',
    quality: '720p',
    durationSeconds: 20,
    musicTrack: 'auto',
    musicVolume: 0.75,
    includeSfx: true,
  };
  const memAnalysis = await analyzeEmotionalContext(memInput);
  assert.equal(segmentOriginalMessage(orig).map((s) => s.raw).join(''), orig);

  const regeneratedBeat = regenerateSingleSceneBeat({
    input: memInput,
    existingBeat: memAnalysis.storyboard![1],
    sceneIndex: 1,
    variantSeed: 77,
  });
  assert.equal(regeneratedBeat.sceneIndex, 1);
  assert.ok(regeneratedBeat.environment.length > 0);

  // Unit test 7-step wizard validation rules
  const baseSnap = {
    originalMessage: 'Thinking of you today!',
    recipientName: 'Kavin',
    relationship: 'Best friend',
    purpose: 'Thank you',
    occasion: 'Friendship Day',
    sharePassword: '',
    uiLanguage: 'en' as const,
  };
  assert.equal(validateWizardStep(0, { ...baseSnap, originalMessage: '   ' }).valid, false, 'Step 1 must reject empty message');
  assert.equal(validateWizardStep(0, { ...baseSnap, recipientName: '' }).valid, false, 'Step 1 must reject empty recipient');
  assert.equal(validateWizardStep(0, { ...baseSnap, relationship: '' }).valid, false, 'Step 1 must reject empty relationship');
  assert.equal(validateWizardStep(0, { ...baseSnap, purpose: '' }).valid, false, 'Step 1 must reject empty purpose');
  assert.equal(validateWizardStep(0, { ...baseSnap, occasion: '' }).valid, false, 'Step 1 must reject empty occasion');
  assert.equal(validateWizardStep(0, baseSnap).valid, true, 'Step 1 must allow proceeding WITHOUT sharePassword');
  assert.equal(validateWizardStep(1, baseSnap).valid, true, 'Step 2 Memories must allow proceeding with nothing entered');
  assert.equal(validateWizardStep(2, baseSnap).valid, true, 'Step 3 Characters must allow proceeding with defaults');
  assert.equal(validateWizardStep(3, baseSnap).valid, true, 'Step 4 Scenes must allow proceeding without custom instructions');
  assert.equal(validateWizardStep(4, baseSnap).valid, true, 'Step 5 Media/Audio must allow proceeding with defaults');
  assert.equal(validateWizardStep(5, baseSnap).valid, true, 'Step 6 Preview allows proceeding to Step 7 when mandatory info is valid');
  assert.equal(validateWizardStep(5, { ...baseSnap, occasion: '' }).valid, false, 'Step 6 Preview blocks advancing if required Step 1 info is missing');
  assert.equal(validateWizardStep(6, { ...baseSnap, sharePassword: '   ' }).valid, false, 'Step 7 Generate rejects whitespace sharePassword');
  assert.equal(validateWizardStep(6, { ...baseSnap, sharePassword: 'star-99' }).valid, true, 'Step 7 Generate passes when all required info and valid password exist');

  console.log('   ✓ Passed 4:5 dimension check, 7-step wizard validation rules, optional memories support, single-scene regen & voice capability honesty check');
}

async function testCustomMediaAndAsyncAudio() {
  console.log('7) Testing custom background/music buffer validators & non-blocking async soundtrack synthesis...');

  // Valid PNG IHDR buffer (160x90)
  const pngBuf = Buffer.alloc(32, 0);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(pngBuf, 0);
  pngBuf.writeUInt32BE(13, 8);
  pngBuf.write('IHDR', 12, 'ascii');
  pngBuf.writeUInt32BE(160, 16);
  pngBuf.writeUInt32BE(90, 20);
  const pngInfo = validateBackgroundImageBuffer(pngBuf);
  assert.equal(pngInfo.ext, 'png');
  assert.equal(pngInfo.mimeType, 'image/png');
  assert.equal(pngInfo.width, 160);
  assert.equal(pngInfo.height, 90);

  // Valid JPEG SOF0 header (320x240)
  const jpgBuf = Buffer.from([
    0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0xf0, 0x01, 0x40, 0x03, 0x01, 0x11, 0x00,
  ]);
  const jpgInfo = validateBackgroundImageBuffer(jpgBuf);
  assert.equal(jpgInfo.ext, 'jpg');
  assert.equal(jpgInfo.width, 320);
  assert.equal(jpgInfo.height, 240);

  // Valid WEBP VP8X header (400x300)
  const webpBuf = Buffer.alloc(30, 0);
  webpBuf.write('RIFF', 0, 'ascii');
  webpBuf.write('WEBPVP8X', 8, 'ascii');
  webpBuf[24] = 399 & 0xff;
  webpBuf[25] = (399 >> 8) & 0xff;
  webpBuf[26] = (399 >> 16) & 0xff;
  webpBuf[27] = 299 & 0xff;
  webpBuf[28] = (299 >> 8) & 0xff;
  webpBuf[29] = (299 >> 16) & 0xff;
  const webpInfo = validateBackgroundImageBuffer(webpBuf);
  assert.equal(webpInfo.ext, 'webp');
  assert.equal(webpInfo.width, 400);
  assert.equal(webpInfo.height, 300);

  assert.throws(() => validateBackgroundImageBuffer(Buffer.from('not an image at all!')));

  // Non-blocking async soundtrack synthesis & audio buffer validator
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vidan-async-aud-'));
  try {
    const wavPath = path.join(tmpDir, 'async-track.wav');
    let timerFiredDuringAsyncSynth = false;
    const t = setTimeout(() => {
      timerFiredDuringAsyncSynth = true;
    }, 10);
    await synthesizeSoundtrackWavAsync({
      outputPath: wavPath,
      trackId: 'velvet_romance',
      durationSeconds: 3,
      volume: 0.75,
      includeSfx: true,
      fadeInSec: 0.5,
      fadeOutSec: 0.8,
      cueTimesSeconds: [1.0],
      endingStartSeconds: 2.0,
      seed: 101,
    });
    clearTimeout(t);
    assert.equal(timerFiredDuringAsyncSynth, true, 'Async synthesizer must yield cleanly to the Node event loop');
    const wavBuf = fs.readFileSync(wavPath);
    if (srvConfig.ffmpegPath) {
      const audInfo = validateAndProbeMusicBuffer(wavBuf, 'velvet.wav');
      assert.equal(audInfo.ext, 'wav');
      assert.ok(audInfo.durationSeconds >= 2.8 && audInfo.durationSeconds <= 3.2);
      assert.throws(() => validateAndProbeMusicBuffer(Buffer.alloc(2048, 0), 'bad.mp3'));
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log('   ✓ Passed PNG/JPG/WEBP validators, MP3/WAV probe validation & non-blocking async soundtrack test');
}

async function main() {
  await testOriginalMessagePreservation();
  await testContextualEmotionAnalysis();
  await testCustomIncidentAndScenePlan();
  await testAudioSynthesis();
  await testUpgradePrimitives();
  await testCustomMediaAndAsyncAudio();
  await testFullEndToEndServerWorkflow();
  console.log('\nALL TESTS PASSED SUCCESSFULLY.');
}

main().catch((err) => {
  console.error('\nTEST SUITE FAILED:', err);
  process.exit(1);
});
