import type {
  AnimationCategory,
  AnimationStyle,
  CameraShotType,
  CharacterActionType,
  CharacterVisualStyle,
  ColorPaletteId,
  EmotionCategory,
  LightingMood,
  MusicTrackId,
  NarrativeStoryStructure,
  OccasionType,
  PurposeType,
  RelationshipType,
  SceneTransitionType,
  TypographyAnimation,
  TypographyColorTheme,
  TypographyFontStyle,
  TypographySizeScale,
  UILanguage,
  VisualEnvironment,
} from './types';

export interface I18nStrings {
  appName: string;
  appTagline: string;
  nav: {
    create: string;
    library: string;
    transparency: string;
    signIn: string;
    signOut: string;
    installApp: string;
    languageLabel: string;
  };
  auth: {
    title: string;
    subtitle: string;
    emailLabel: string;
    passwordLabel: string;
    nameLabel: string;
    signInBtn: string;
    registerBtn: string;
    switchToRegister: string;
    switchToLogin: string;
    hostBadge: string;
    requiredNotice: string;
    guestQuickDemoNote: string;
  };
  create: {
    heroTitle: string;
    heroSubtitle: string;
    freshStartBadge: string;
    newFreshBtn: string;
    stepRequired: string;
    stepOptional: string;
    stepSettings: string;
    originalMessageLabel: string;
    originalMessagePlaceholder: string;
    originalMessageRuleNote: string;
    recipientNameLabel: string;
    recipientNamePlaceholder: string;
    relationshipLabel: string;
    customRelationshipPlaceholder: string;
    purposeLabel: string;
    customPurposePlaceholder: string;
    occasionLabel: string;
    customOccasionPlaceholder: string;
    optionalHeading: string;
    optionalSubheading: string;
    ageLabel: string;
    agePlaceholder: string;
    characterPairLabel: string;
    characterPairOptions: {
      auto: string;
      two_girls: string;
      two_boys: string;
      boy_to_girl: string;
      girl_to_boy: string;
    };
    senderGenderLabel: string;
    genderLabel: string;
    characterPairHint: string;
    genderOptions: {
      unspecified: string;
      female: string;
      male: string;
      non_binary: string;
    };
    appearanceLabel: string;
    appearancePlaceholder: string;
    preferredStyleLabel: string;
    extraContextLabel: string;
    extraContextPlaceholder: string;
    customActionLabel: string;
    customActionPlaceholder: string;
    customActionHint: string;
    previewPlanBtn: string;
    settingsHeading: string;
    formatLabel: string;
    qualityLabel: string;
    durationLabel: string;
    musicLabel: string;
    volumeLabel: string;
    sfxLabel: string;
    autoRecommended: string;
    secondsSuffix: string;
    sharePasswordLabel: string;
    sharePasswordHint: string;
    generateSharePassBtn: string;
    analyzeAndCreateBtn: string;
    analyzingLabel: string;
    requiredError: string;
  };
  progress: {
    title: string;
    subtitle: string;
    originalLockedBadge: string;
    cancelOrBack: string;
    retryBtn: string;
    failedTitle: string;
    stages: {
      queued: string;
      analyzing: string;
      synthesizing_audio: string;
      rendering_frames: string;
      encoding_video: string;
      verifying_integrity: string;
      uploading: string;
      completed: string;
      failed: string;
    };
  };
  workspace: {
    previewHeading: string;
    integrityVerified: string;
    integrityDetail: string;
    emotionProfileHeading: string;
    detectedEmotionLabel: string;
    relationshipDynamicLabel: string;
    intensityLabel: string;
    arcLabel: string;
    aiClosingNoteTitle: string;
    versionSelectorLabel: string;
    fullRegenBtn: string;
    selectiveEditHeading: string;
    applySelectiveBtn: string;
    musicOnlyBtn: string;
    shareUrlBtn: string;
    downloadVideoBtn: string;
    openLibraryBtn: string;
    createAnotherBtn: string;
    environmentLabel: string;
    animationStyleLabel: string;
    paletteLabel: string;
    lightingLabel: string;
    musicTrackLabel: string;
    testAudioBtn: string;
    stopAudioBtn: string;
  };
  shareModal: {
    title: string;
    subtitle: string;
    urlLabel: string;
    copyUrlBtn: string;
    copied: string;
    passwordLabel: string;
    copyPasswordBtn: string;
    copyBundleBtn: string;
    resetPasswordHeading: string;
    newPasswordPlaceholder: string;
    updatePasswordBtn: string;
    passwordUpdated: string;
    plaintextSecurityNote: string;
    localModeWarningTitle: string;
    localModeWarningBody: string;
    remoteModeActiveTitle: string;
    remoteModeActiveBody: string;
    longTermDisclosureBtn: string;
  };
  library: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
    createFirstBtn: string;
    openWorkspaceBtn: string;
    shareBtn: string;
    downloadBtn: string;
    removeFromLibraryBtn: string;
    removeConfirmTitle: string;
    removeConfirmBody: string;
    confirmRemoveBtn: string;
    cancelBtn: string;
    removedNotice: string;
    latestBadge: string;
    versionsCount: string;
    shareActiveBadge: string;
  };
  recipient: {
    gateTitle: string;
    gateSubtitle: string;
    passwordPlaceholder: string;
    unlockBtn: string;
    wrongPasswordError: string;
    notFoundTitle: string;
    notFoundBody: string;
    welcomeForLabel: string;
    openSurpriseBtn: string;
    autoplayBlockedHint: string;
    playNowBtn: string;
    controls: {
      play: string;
      pause: string;
      replay: string;
      mute: string;
      unmute: string;
      fullscreen: string;
      exitFullscreen: string;
      download: string;
    };
    originalMessageBadge: string;
    privacyFooter: string;
  };
  transparency: {
    title: string;
    subtitle: string;
    closeBtn: string;
    zeroBudgetTitle: string;
    zeroBudgetItems: Array<{ label: string; detail: string }>;
    capabilitiesTitle: string;
    limitationsTitle: string;
    storageHostingTitle: string;
  };
  emotions: Record<EmotionCategory, string>;
  relationships: Record<RelationshipType, string>;
  purposes: Record<PurposeType, string>;
  occasions: Record<OccasionType, string>;
  environments: Record<VisualEnvironment, string>;
  styles: Record<AnimationStyle, string>;
  palettes: Record<ColorPaletteId, string>;
  lightings: Record<LightingMood, string>;
  musicTracks: Record<MusicTrackId, string>;
  animationCategories: Record<AnimationCategory, string>;
  characterStyles: Record<CharacterVisualStyle, string>;
  fontStyles: Record<TypographyFontStyle, string>;
  fontSizes: Record<TypographySizeScale, string>;
  textColors: Record<TypographyColorTheme, string>;
  textAnimations: Record<TypographyAnimation, string>;
  cameraShots: Record<CameraShotType, string>;
  characterActions: Record<CharacterActionType, string>;
  storyStructures: Record<NarrativeStoryStructure, string>;
  transitions: Record<SceneTransitionType, string>;
}

const EN: I18nStrings = {
  appName: 'Vidan Studio',
  appTagline: 'Emotional Animated Message Cinema',
  nav: {
    create: 'Create Video',
    library: 'My Videos Library',
    transparency: '₹0 Architecture & Hosting',
    signIn: 'Host Sign In',
    signOut: 'Sign Out',
    installApp: 'Install App',
    languageLabel: 'Language',
  },
  auth: {
    title: 'Host Studio Access',
    subtitle: 'Sign in or create a free local/cloud host account to protect your library and shared video links.',
    emailLabel: 'Email Address',
    passwordLabel: 'Host Password (min 6 chars)',
    nameLabel: 'Your Name',
    signInBtn: 'Sign In to Studio',
    registerBtn: 'Create Free Host Account',
    switchToRegister: 'New here? Create a host account',
    switchToLogin: 'Already have an account? Sign in',
    hostBadge: 'Host Authenticated',
    requiredNotice: 'Host authentication keeps your private library protected while recipient links remain independently password-gated.',
    guestQuickDemoNote: 'Credentials are hashed with scrypt on the server and stored in your database.',
  },
  create: {
    heroTitle: 'Turn your exact words into living emotional cinema.',
    heroSubtitle:
      'Every comma, emoji, Tamil character, and line break in your message stays 100% untouched—wrapped inside custom-animated scenes, lighting, and original music shaped by your bond.',
    freshStartBadge: 'Fresh Blank Canvas',
    newFreshBtn: 'Reset Fresh Input',
    stepRequired: '1. Your Message & Bond',
    stepOptional: '2. Optional Personalization',
    stepSettings: '3. Format, Music & Share Security',
    originalMessageLabel: 'Your Original Message (Never Altered)',
    originalMessagePlaceholder:
      'Write exactly what your heart wants to say in English, தமிழ், or Tanglish...\nLine breaks, punctuation, and emojis ✨❤️ will remain 100% untouched.',
    originalMessageRuleNote:
      'Non-negotiable rule: We never rewrite, correct, translate, or alter a single character of your message.',
    recipientNameLabel: 'Recipient Name',
    recipientNamePlaceholder: 'e.g., Ananya, Amma, Karthik',
    relationshipLabel: 'Your Relationship',
    customRelationshipPlaceholder: 'Describe your relationship (e.g., Childhood Mentor)',
    purposeLabel: 'Reason / Purpose',
    customPurposePlaceholder: 'Describe the reason for this message',
    occasionLabel: 'Occasion',
    customOccasionPlaceholder: 'Enter custom occasion',
    optionalHeading: 'Optional Personal Details',
    optionalSubheading:
      'Leave blank if unknown—our director will choose tasteful artistic silhouettes without inventing personal facts.',
    ageLabel: 'Recipient Age / Stage (Optional)',
    agePlaceholder: 'e.g., 24, teenager, elder',
    characterPairLabel: 'Animated Characters Pairing',
    characterPairOptions: {
      auto: 'Auto Match from Relationship',
      two_girls: '2 Girls / Women',
      two_boys: '2 Boys / Men',
      boy_to_girl: 'Male (Sender) → Female (Recipient)',
      girl_to_boy: 'Female (Sender) → Male (Recipient)',
    },
    senderGenderLabel: 'Sender Gender (You)',
    genderLabel: 'Recipient Gender',
    characterPairHint:
      'Set both genders accurately for any bond—such as Daughter → Father, Son → Mother, 2 Sisters, or 2 Brothers.',
    genderOptions: {
      unspecified: 'Auto / Match Relationship',
      female: 'Female (Girl / Woman)',
      male: 'Male (Boy / Man)',
      non_binary: 'Non-binary / Expressive',
    },
    appearanceLabel: 'Appearance or Character Details (Optional)',
    appearancePlaceholder: 'e.g., long braided hair, wears glasses, loves stargazing & rain',
    preferredStyleLabel: 'Preferred Visual Style (Optional)',
    extraContextLabel: 'Other Personal Context (Optional)',
    extraContextPlaceholder: 'e.g., we spent college evenings walking by Marina beach',
    customActionLabel: 'Describe What Should Happen in Your Video',
    customActionPlaceholder:
      'Optional scene-by-scene directions in English, தமிழ், or Tanglish...\ne.g., Scene 1: Two friends walk under warm dusk light. Scene 2: They spot each other with surprise. Scene 3: They smile and run towards each other, hug emotionally, and he gently pats her head while rain falls. Dialogue: "I never forgot you"',
    customActionHint:
      'Write incidents, facial reactions, camera moves, dialogue quotes, or environmental actions. AI converts them into editable animated scenes without altering your original message.',
    previewPlanBtn: 'Preview AI Scene & Action Plan',
    settingsHeading: 'Cinema Format, Music & Recipient Lock',
    formatLabel: 'Aspect Ratio',
    qualityLabel: 'Video Quality',
    durationLabel: 'Duration',
    musicLabel: 'Background Music',
    volumeLabel: 'Music Volume',
    sfxLabel: 'Include subtle emotional sound effects',
    autoRecommended: 'AI Recommended',
    secondsSuffix: 'sec',
    sharePasswordLabel: 'Recipient Share Password (Required)',
    sharePasswordHint: 'Hashed immediately with scrypt. Share this password with your recipient alongside the URL.',
    generateSharePassBtn: 'Generate Strong Passphrase',
    analyzeAndCreateBtn: 'Create Animated Video',
    analyzingLabel: 'Understanding Emotional Context & Composing...',
    requiredError: 'Please enter your original message, recipient name, relationship, purpose, occasion, and a recipient share password (min 4 chars).',
  },
  progress: {
    title: 'Directing & Rendering Your Animated Video',
    subtitle: 'Real frame-by-frame animation, stereo music synthesis, MP4 encoding, and original-text verification.',
    originalLockedBadge: 'Original Message Hash Locked',
    cancelOrBack: 'Back to Studio',
    retryBtn: 'Retry Render',
    failedTitle: 'Video Generation Failed',
    stages: {
      queued: 'Queued for rendering...',
      analyzing: 'Understanding emotional context, arc & visual choreography...',
      synthesizing_audio: 'Synthesizing original stereo soundtrack & ambient SFX...',
      rendering_frames: 'Rendering animated scenes, characters & kinetic typography...',
      encoding_video: 'Encoding H.264 MP4 video & thumbnail...',
      verifying_integrity: 'Verifying 100% original message preservation...',
      uploading: 'Saving encrypted share metadata & persistent video...',
      completed: 'Cinematic video ready!',
      failed: 'Render failed',
    },
  },
  workspace: {
    previewHeading: 'Video Preview & Direction Studio',
    integrityVerified: '100% Original Message Verified',
    integrityDetail: 'SHA-256 and character-by-character verification passed across all animated sentences and the ending tribute.',
    emotionProfileHeading: 'Emotional & Contextual Reading',
    detectedEmotionLabel: 'Detected Emotion',
    relationshipDynamicLabel: 'Relationship Dynamic',
    intensityLabel: 'Emotional Intensity',
    arcLabel: 'Visual Arc',
    aiClosingNoteTitle: 'Separate AI Closing Line (Never merged into your message)',
    versionSelectorLabel: 'Saved Versions',
    fullRegenBtn: 'Full Regeneration (New Choreography)',
    selectiveEditHeading: 'Selective Regeneration & Editing',
    applySelectiveBtn: 'Render Selective Update',
    musicOnlyBtn: 'Update Music Only',
    shareUrlBtn: 'Share Link & Password',
    downloadVideoBtn: 'Download MP4',
    openLibraryBtn: 'Go to My Videos Library',
    createAnotherBtn: 'New Video (Fresh Input)',
    environmentLabel: 'Animated Environment',
    animationStyleLabel: 'Animation Style',
    paletteLabel: 'Color Palette',
    lightingLabel: 'Lighting Mood',
    musicTrackLabel: 'Soundtrack',
    testAudioBtn: 'Preview Soundtrack',
    stopAudioBtn: 'Stop Preview',
  },
  shareModal: {
    title: 'Private Shareable Link & Password',
    subtitle: 'Your video has a unique URL protected by a secure password gate. No automatic expiry is set.',
    urlLabel: 'Unique Shareable URL',
    copyUrlBtn: 'Copy Link',
    copied: 'Copied!',
    passwordLabel: 'Recipient Password (entered for this link)',
    copyPasswordBtn: 'Copy Password',
    copyBundleBtn: 'Copy Invitation Message (URL + Password)',
    resetPasswordHeading: 'Reset Recipient Password',
    newPasswordPlaceholder: 'Enter new password (min 4 chars)',
    updatePasswordBtn: 'Update Password',
    passwordUpdated: 'Recipient password hashed & updated!',
    plaintextSecurityNote:
      'Security: Passwords are NEVER stored in plain text on the server—only salted scrypt hashes are persisted. If you lose the password later, reset it here.',
    localModeWarningTitle: 'Local Server Mode Notice',
    localModeWarningBody:
      'This app is currently running on a local/non-public address. For recipients to open the URL when your laptop is switched off, deploy this project to a remote host + persistent object storage (see ₹0 Hosting Guide).',
    remoteModeActiveTitle: 'Remote Persistent Mode Active',
    remoteModeActiveBody:
      'Hosted remotely with persistent storage. Recipients can open this link anytime independently of your laptop or phone.',
    longTermDisclosureBtn: 'View Long-Term Hosting & ₹0 Limits Disclosure',
  },
  library: {
    title: 'My Videos Library',
    subtitle: 'All completed animated videos ordered newest first. Removing a video here hides it from your library without breaking any shared recipient URL.',
    emptyTitle: 'Your cinema library is empty',
    emptyBody: 'Create your first emotionally animated message video to see previews, downloads, and private share links here.',
    createFirstBtn: 'Create Your First Video',
    openWorkspaceBtn: 'Open & Edit',
    shareBtn: 'Share URL',
    downloadBtn: 'Download MP4',
    removeFromLibraryBtn: 'Remove from Library',
    removeConfirmTitle: 'Remove from My Videos Library?',
    removeConfirmBody:
      'This hides the video from your Library screen only. The shared video file remains safely stored and the recipient URL + password will continue working.',
    confirmRemoveBtn: 'Remove from Library View',
    cancelBtn: 'Cancel',
    removedNotice: 'Removed from library view. Shared recipient URL remains active.',
    latestBadge: 'Latest',
    versionsCount: 'versions',
    shareActiveBadge: 'Protected Link Active',
  },
  recipient: {
    gateTitle: 'A Private Animated Surprise Awaits',
    gateSubtitle: 'Enter the password shared with you to unlock this personal video experience.',
    passwordPlaceholder: 'Enter recipient password',
    unlockBtn: 'Unlock Surprise',
    wrongPasswordError: 'Incorrect password. Please check with the sender and try again.',
    notFoundTitle: 'Video Not Found',
    notFoundBody: 'This surprise link does not exist or has been revoked.',
    welcomeForLabel: 'Crafted especially for',
    openSurpriseBtn: 'Open Your Surprise',
    autoplayBlockedHint: 'Tap Play below to start your cinematic experience with sound.',
    playNowBtn: 'Play With Sound',
    controls: {
      play: 'Play',
      pause: 'Pause',
      replay: 'Replay',
      mute: 'Mute',
      unmute: 'Unmute',
      fullscreen: 'Fullscreen',
      exitFullscreen: 'Exit Fullscreen',
      download: 'Download Video',
    },
    originalMessageBadge: 'Sender’s Exact Original Words',
    privacyFooter: 'Protected Private Viewing • Encrypted Password Access',
  },
  transparency: {
    title: '₹0 Zero-Budget Architecture & Honest Disclosures',
    subtitle: 'Complete transparency on how this platform runs at ₹0 without paid APIs, fake previews, or hidden traps.',
    closeBtn: 'Close',
    zeroBudgetTitle: 'How Everything Runs at ₹0',
    zeroBudgetItems: [
      {
        label: 'Animated Video Rendering',
        detail:
          'Deterministic Canvas2D animation rendered frame-by-frame in headless Chromium and encoded via FFmpeg (H.264 + AAC). Zero paid video diffusion APIs (Sora/Runway/Veo) are used.',
      },
      {
        label: 'Emotion & Context AI',
        detail:
          'Built-in multilingual contextual emotion & narrative engine supporting English, Tamil, and Tanglish offline at ₹0, with optional local Ollama support.',
      },
      {
        label: 'Music & Sound Effects',
        detail:
          '100% original stereo 44.1kHz WAV soundtracks & ambient soundscapes synthesized mathematically via DSP—completely royalty-free.',
      },
      {
        label: 'Original Message Preservation',
        detail:
          'Guaranteed lossless segmentation and SHA-256 verification ensuring the original text is never modified.',
      },
    ],
    capabilitiesTitle: 'Supported Formats & Hardware Honesty',
    limitationsTitle: 'Trade-offs & What Requires Paid/GPU Infrastructure',
    storageHostingTitle: 'Long-Term URL Availability & Free-Tier Trade-offs',
  },
  emotions: {
    love_romance: 'Love & Romance',
    missing_someone: 'Missing Someone',
    happiness: 'Happiness',
    sadness: 'Sadness',
    loneliness: 'Loneliness',
    heartbreak: 'Heartbreak',
    anger: 'Anger / Hurt',
    gratitude: 'Gratitude',
    apology: 'Apology',
    forgiveness: 'Forgiveness',
    hope: 'Hope',
    motivation: 'Motivation',
    nostalgia: 'Nostalgia',
    friendship: 'Friendship',
    peace: 'Peace & Calm',
    celebration: 'Celebration',
    mixed_emotions: 'Mixed Emotions',
  },
  relationships: {
    Partner: 'Partner',
    Lover: 'Lover',
    Husband: 'Husband',
    Wife: 'Wife',
    Boyfriend: 'Boyfriend',
    Girlfriend: 'Girlfriend',
    'Best friend': 'Best friend',
    Friend: 'Friend',
    Mother: 'Mother',
    Father: 'Father',
    Brother: 'Brother',
    Sister: 'Sister',
    Son: 'Son',
    Daughter: 'Daughter',
    Relative: 'Relative',
    Colleague: 'Colleague',
    Teacher: 'Teacher',
    'Someone special': 'Someone special',
    Custom: 'Custom relationship',
    'Lover / Partner': 'Partner',
    'Husband / Wife': 'Spouse',
    'Boyfriend / Girlfriend': 'Partner',
    'Mother / Father': 'Parent',
    'Brother / Sister': 'Sibling',
    'Son / Daughter': 'Child',
  },
  purposes: {
    'Birthday wish': 'Birthday wish',
    'Love confession': 'Love confession',
    'Missing someone': 'Missing someone',
    Apology: 'Apology',
    'Thank you': 'Thank you',
    Anniversary: 'Anniversary',
    Motivation: 'Motivation',
    Farewell: 'Farewell',
    'Expressing feelings': 'Expressing feelings',
    Friendship: 'Friendship',
    Custom: 'Custom purpose',
  },
  occasions: {
    Birthday: 'Birthday',
    Anniversary: 'Anniversary',
    Proposal: 'Proposal',
    'Valentine’s Day': 'Valentine’s Day',
    'Romantic Moment': 'Romantic Moment',
    'Just Because': 'Just Because',
    'Long Distance': 'Long Distance',
    'Missing You': 'Missing You',
    Apology: 'Apology',
    Reconciliation: 'Reconciliation',
    Appreciation: 'Appreciation',
    Graduation: 'Graduation',
    Milestone: 'Milestone',
    Farewell: 'Farewell',
    'New Chapter': 'New Chapter',
    'Friendship Day': 'Friendship Day',
    'Mother’s Day': 'Mother’s Day',
    'Father’s Day': 'Father’s Day',
    Festival: 'Festival',
    'Special Celebration': 'Special Celebration',
    Custom: 'Custom occasion',
    'Valentine / Romantic Moment': 'Romantic Moment',
    'Just Because / Random Day': 'Just Because',
    'Long Distance / Missing You': 'Missing You',
    'Apology / Reconciliation': 'Reconciliation',
    'Gratitude / Appreciation': 'Appreciation',
    'Graduation / Milestone': 'Milestone',
    'Farewell / New Chapter': 'New Chapter',
    'Mother’s / Father’s Day': 'Parents’ Day',
    'Festival / Celebration': 'Celebration',
  },
  environments: {
    starry_shoreline: 'Moonlit Starry Shoreline',
    lantern_dusk: 'Floating Sky Lanterns at Dusk',
    cherry_blossom_breeze: 'Drifting Blossom Breeze',
    rainy_window: 'Warm Rainy Window & Reflections',
    golden_meadow: 'Golden Hour Horizon Meadow',
    aurora_summit: 'Celestial Aurora Night Sky',
    festive_sparkle: 'Festive Golden Sparklers & Fireworks',
    candlelight_garden: 'Candlelit Rose Garden Pergola',
    mountain_temple_dawn: 'Sacred Golden Hills & Temple Dawn',
    firefly_bamboo_forest: 'Bioluminescent Firefly Bamboo Forest',
    monsoon_rooftop: 'Monsoon Terrace & Rain Puddle Lights',
    cosmic_nebula_dream: 'Deep Cosmic Nebula & Shooting Stars',
    emerald_waterfall: 'Emerald Cliffs & Cascading Waterfall',
    rainy_neon_street: 'Illuminated Rainy City Street & Reflections',
    fantasy_kingdom: 'Dreamy Fantasy Castle & Floating Isles',
    sunlit_beach: 'Sunlit Turquoise Beach & Ocean Waves',
    cozy_indoor_window: 'Warm Cozy Indoor Room & Hearth Window',
    futuristic_skyline: 'Futuristic Neon Horizon & Floating Rings',
  },
  styles: {
    cinematic_watercolor: 'Cinematic Watercolor Glow',
    studio_dusk: 'Studio Dusk Animation',
    celestial_glow: 'Celestial Ethereal Light',
    minimalist_gold: 'Minimalist Ink & Gold',
    luminous_vector: 'Luminous Painted Motion',
    velvet_film_grain: '35mm Cinema Letterbox & Film Flare',
    dreamy_heart_bokeh: 'Dreamy Rising Heart Bokeh',
    royal_filigree_frame: 'Royal Gold Corner Filigree Frame',
    petal_storm_romance: 'Swirling Rose Petals & Stardust Drift',
    romantic_cinematic: 'Romantic Cinematic Film',
    emotional_storytelling: 'Emotional Character Storytelling',
    fantasy_animation: 'Fantasy Realm Animation',
    dreamy_atmosphere: 'Dreamy Soft Atmosphere',
    cartoon_animation: 'Expressive Cartoon Motion',
    anime_inspired: 'Anime-Inspired Cel Cinema',
    realistic_3d: 'Realistic 3D Studio Character',
    watercolor_animation: 'Hand-Painted Watercolor',
    minimalist_animation: 'Minimalist Line & Light',
    traditional_indian_art: 'Traditional Indian Folk & Mandala',
  },
  palettes: {
    rose_amber: 'Rose & Warm Amber',
    midnight_sapphire: 'Midnight Sapphire & Silver',
    emerald_mist: 'Emerald Forest Mist',
    golden_honey: 'Golden Sunbeam Honey',
    violet_twilight: 'Violet Dusk Twilight',
    crimson_sunset: 'Crimson Horizon Sunset',
    peach_blossom: 'Blush Peach & Champagne',
    royal_burgundy: 'Royal Wine & Ivory Gold',
    ocean_bioluminescent: 'Bioluminescent Ocean Pearl',
    ivory_champagne: 'Velvet Espresso & Diamond Cream',
    sunlit_sky_azure: 'Sunlit Azure Daylight Sky',
    spring_pastel_bloom: 'Morning Pastel Bloom',
    cyber_neon_indigo: 'Cyber Neon Electric Indigo',
    hearth_amber_home: 'Warm Cozy Indoor Amber',
  },
  lightings: {
    candlelight_warm: 'Candlelight Warmth',
    moonlit_silver: 'Moonlit Silver Rim',
    golden_hour: 'Golden Hour Rays',
    soft_rain_overcast: 'Soft Rain Reflections',
    festive_radiant: 'Festive Radiant Bloom',
    neon_twilight_flare: 'Anamorphic Twilight Lens Flare',
    prism_rainbow_mist: 'Soft Iridescent Prism Halo',
    firefly_ambient: 'Warm Ember & Firefly Glow',
    dramatic_spotlight: 'Romantic Theatre Rim Spotlight',
  },
  musicTracks: {
    moonlit_piano: 'Moonlit Felt Piano (Emotional)',
    velvet_romance: 'Velvet Romance Strings & Keys',
    golden_dawn_acoustic: 'Golden Dawn Acoustic & Chimes',
    rain_ocean_sanctuary: 'Rain & Ocean Sanctuary Ambience',
    starlight_celebration: 'Starlight Celebration Melody',
    sacred_dusk_violin: 'Sacred Dusk Violin & Pad',
    eternal_proposal_harp: 'Crystal Proposal Harp & Cello',
    lofi_twilight_chill: 'Cozy Lo-Fi Keys & Soft Rain',
    flute_breeze_serenade: 'Soulful Bamboo Flute Serenade',
    grand_cinema_orchestra: 'Grand Cinematic Love Overture',
    none: 'No Music (Silent Visual Experience)',
  },
  animationCategories: {
    '2d_cinematic': '2D Animated Movie (Illustrated Characters & Parallax)',
    '3d_animation': '3D Animated World (WebGL 3D Characters & Depth)',
    cinematic_hybrid: 'Cinematic Hybrid (3D Camera + Atmospheric Film Storytelling)',
  },
  characterStyles: {
    stylized_3d: 'Stylized 3D Movie Characters',
    realistic_cinematic: 'Realistic Proportioned Cinematic Characters',
    illustrated_2d: '2D Movie Illustrated Characters',
    painterly_anime: 'Painterly Anime Characters',
    warm_storybook: 'Warm Storybook Cartoon Characters',
    silhouette_poetic: 'Classic Backlit Poetic Silhouettes',
  },
  fontStyles: {
    elegant_cinema: 'Elegant Cinema Serif (Cormorant / Tamil)',
    modern_clean: 'Modern Clean Editorial (Jakarta Sans)',
    handwritten_script: 'Handwritten Letter Script (Caveat)',
    romantic_serif: 'Romantic Classic Display (Playfair)',
    bold_expressive: 'Bold Dramatic Title (Cinzel / Bold Tamil)',
  },
  fontSizes: {
    comfortable: 'Standard Crisp Readability',
    large: 'Large Cinema Subtitle (Recommended)',
    cinema_xl: 'Extra Large Bold Spotlight',
  },
  textColors: {
    auto_palette: 'AI Palette Matched Contrast',
    warm_gold_glow: 'Warm Gold Luminous Glow',
    pure_ivory_contrast: 'Pure Ivory High Contrast',
    rose_petal_gradient: 'Rose Petal Gradient Shimmer',
    ice_silver_glow: 'Moonlit Silver Mist',
  },
  textAnimations: {
    cinematic_fade: 'Smooth Cinematic Fade & Rise',
    letter_by_letter: 'Grapheme-Safe Typewriter Reveal',
    line_slide_reveal: 'Graceful Horizontal Drift Reveal',
    soft_glow_bloom: 'Luminous Soft Bloom Reveal',
  },
  cameraShots: {
    wide_establishing: 'Wide Establishing Panorama',
    medium_two_shot: 'Medium Balanced Two-Shot',
    tracking_side: 'Smooth Side Tracking Shot',
    dolly_push_in: 'Dramatic Dolly Push-In',
    emotional_closeup: 'Emotional Close-Up on Expressions',
    extreme_closeup: 'Extreme Close-Up (Eyes & Gesture)',
    follow_character: 'Dynamic Character-Following Shot',
    gentle_orbit: 'Gentle 3D Orbital Sweep',
    low_angle_hero: 'Low-Angle Skyward Hero Shot',
    pan_horizon: 'Sweeping Horizon Pan',
  },
  characterActions: {
    walking_in: 'Walking Towards Each Other',
    running_towards: 'Running Towards Each Other',
    standing_gaze: 'Standing & Warm Gaze',
    looking_at_partner: 'Looking with Surprise & Emotion',
    looking_back: 'Walking & Looking Back Tenderly',
    holding_hands: 'Holding Hands',
    hugging: 'Emotional Warm Hug',
    patting_head: 'Gently Patting Head (Care & Comfort)',
    talking_dialogue: 'Speaking Dialogue & Expressive Gesture',
    dancing_sway: 'Gentle Dance & Sway',
    sitting_together: 'Sitting Side by Side',
    turning_around: 'Turning Around in Notice / Surprise',
    kneeling_proposal: 'Kneeling Proposal with Ring Box',
    romantic_kiss: 'Tender Romantic Kiss',
    waving_celebrating: 'Waving & Joyful Celebration',
    comfort_shoulder: 'Hand on Shoulder Comfort',
    crying_comfort: 'Wiping Tears & Comforting Embrace',
  },
  storyStructures: {
    visual_poetry: 'Poetic Visual Storytelling',
    short_film_arc: 'Complete 4-Act Short Film Story',
    character_journey: 'Emotional Character Journey',
    cinematic_montage: 'Dynamic Cinema World Montage',
    fantasy_odyssey: 'Imaginative Fantasy Dream Journey',
  },
  transitions: {
    smooth_dissolve: 'Seamless Cinema Cross-Dissolve',
    stars_to_particles: 'Stars Transforming into Glowing Particles',
    rain_to_blossoms: 'Raindrops Morphing into Petals',
    light_iris_reveal: 'Luminous Sunbeam Iris Reveal',
    portal_walkthrough: 'Glowing World Portal Walkthrough',
    petal_sweep: 'Drifting Blossom Wind Sweep',
    golden_dissolve: 'Golden Horizon Radiance Blend',
  },
};

const TA: I18nStrings = {
  appName: 'விதன் ஸ்டுடியோ',
  appTagline: 'உணர்வுப்பூர்வ அனிமேஷன் செய்தித் திரையரங்கம்',
  nav: {
    create: 'வீடியோ உருவாக்கு',
    library: 'என் வீடியோக்கள்',
    transparency: '₹0 கட்டமைப்பு & சேமிப்பு',
    signIn: 'உள்நுழைக',
    signOut: 'வெளியேறு',
    installApp: 'செயலியை நிறுவு',
    languageLabel: 'மொழி',
  },
  auth: {
    title: 'உரிமையாளர் ஸ்டுடியோ அணுகல்',
    subtitle: 'உங்கள் வீடியோ நூலகத்தையும் பகிரப்பட்ட இணைப்புகளையும் பாதுகாக்க இலவச கணக்கில் உள்நுழையவும்.',
    emailLabel: 'மின்னஞ்சல் முகவரி',
    passwordLabel: 'கடவுச்சொல் (குறைந்தது 6 எழுத்துகள்)',
    nameLabel: 'உங்கள் பெயர்',
    signInBtn: 'உள்நுழைக',
    registerBtn: 'இலவச கணக்கு உருவாக்கு',
    switchToRegister: 'புதியவரா? புதிய கணக்கு உருவாக்கவும்',
    switchToLogin: 'ஏற்கனவே கணக்கு உள்ளதா? உள்நுழைக',
    hostBadge: 'உரிமையாளர் சரிபார்க்கப்பட்டார்',
    requiredNotice: 'உங்கள் நூலகம் பாதுகாப்பாக இருக்கும்; பெறுநர் இணைப்புகள் தனித்தனி கடவுச்சொல்லால் பாதுகாக்கப்படும்.',
    guestQuickDemoNote: 'கடவுச்சொற்கள் சர்வரில் scrypt மூலம் பாதுகாப்பாக ஹாஷ் செய்யப்படுகின்றன.',
  },
  create: {
    heroTitle: 'உங்கள் அசல் வார்த்தைகளை உயிரோட்டமான உணர்வுத் திரைப்படமாக மாற்றுங்கள்.',
    heroSubtitle:
      'உங்கள் செய்தியின் ஒவ்வொரு எழுத்து, தமிழ் வார்த்தை, இமோஜி மற்றும் வரி இடைவெளியும் 100% மாற்றமின்றி பாதுகாக்கப்படும்—உங்கள் உறவின் உணர்வுக்கேற்ப அனிமேஷன் காட்சிகளும் இசையும் உருவாகும்.',
    freshStartBadge: 'புதிய ஆரம்பம்',
    newFreshBtn: 'புதிதாகத் தொடங்கு',
    stepRequired: '1. உங்கள் செய்தி & உறவு விவரம்',
    stepOptional: '2. விருப்பத் தனிப்பயனாக்கம்',
    stepSettings: '3. வடிவம், இசை & பகிர்வு கடவுச்சொல்',
    originalMessageLabel: 'உங்கள் அசல் செய்தி (ஒரு எழுத்து கூட மாற்றப்படாது)',
    originalMessagePlaceholder:
      'தமிழ், ஆங்கிலம் அல்லது Tanglish-ல் உங்கள் மனதில் உள்ளதை அப்படியே எழுதுங்கள்...\nவரி இடைவெளி, நிறுத்தற்குறிகள் மற்றும் எமோஜிகள் ✨❤️ 100% அப்படியே இருக்கும்.',
    originalMessageRuleNote:
      'மாற்ற முடியாத விதி: உங்கள் செய்தியின் எந்த வார்த்தையும், எழுத்தும், மொழியும் ஒருபோதும் மாற்றப்படாது.',
    recipientNameLabel: 'பெறுநர் பெயர்',
    recipientNamePlaceholder: 'எ.கா., அனன்யா, அம்மா, கார்த்திக்',
    relationshipLabel: 'உங்கள் உறவு',
    customRelationshipPlaceholder: 'உறவைக் குறிப்பிடவும்',
    purposeLabel: 'செய்தியின் நோக்கம் / காரணம்',
    customPurposePlaceholder: 'நோக்கத்தைக் குறிப்பிடவும்',
    occasionLabel: 'நிகழ்வு / தருணம்',
    customOccasionPlaceholder: 'நிகழ்வை உள்ளிடவும்',
    optionalHeading: 'விருப்பத் தகவல்கள் (கட்டாயமில்லை)',
    optionalSubheading:
      'தெரியாவிட்டால் காலியாக விடலாம்—AI இல்லாத தகவல்களைக் கற்பனை செய்யாமல் அழகான காட்சித் தேர்வுகளை எடுக்கும்.',
    ageLabel: 'பெறுநர் வயது (விருப்பம்)',
    agePlaceholder: 'எ.கா., 24, பெரியவர்',
    characterPairLabel: 'வீடியோ கதாபாத்திரங்கள் இணை',
    characterPairOptions: {
      auto: 'உறவுக்கு ஏற்ப தானாகத் தேர்வு செய்',
      two_girls: '2 பெண்கள் (Girls / Sisters / Friends)',
      two_boys: '2 ஆண்கள் (Boys / Brothers / Friends)',
      boy_to_girl: 'ஆண் (அனுப்புநர்) → பெண் (பெறுநர்)',
      girl_to_boy: 'பெண் (அனுப்புநர்) → ஆண் (பெறுநர்)',
    },
    senderGenderLabel: 'அனுப்புநர் பாலினம் (நீங்கள்)',
    genderLabel: 'பெறுநர் பாலினம்',
    characterPairHint:
      'மகள் → அப்பா, மகன் → அம்மா, அக்கா-தங்கை, அண்ணன்-தம்பி என எதற்கும் இருவரின் பாலினத்தையும் இங்கே தேர்வு செய்யலாம்.',
    genderOptions: {
      unspecified: 'தானியங்கி / உறவுக்கு ஏற்ப',
      female: 'பெண்',
      male: 'ஆண்',
      non_binary: 'பிற',
    },
    appearanceLabel: 'தோற்றம் அல்லது குணநலன் குறிப்பு (விருப்பம்)',
    appearancePlaceholder: 'எ.கா., நீண்ட கூந்தல், கண்ணாடி, மழையை விரும்புபவர்',
    preferredStyleLabel: 'விருப்பமான காட்சி பாணி',
    extraContextLabel: 'கூடுதல் தனிப்பட்ட பின்னணி (விருப்பம்)',
    extraContextPlaceholder: 'எ.கா., கடற்கரையில் மாலை நேரத்தில் பேசிய நினைவுகள்',
    customActionLabel: 'உங்கள் வீடியோவில் என்ன நடக்க வேண்டும் என்பதை விவரிக்கவும்',
    customActionPlaceholder:
      'தமிழ், ஆங்கிலம் அல்லது Tanglish-ல் காட்சிகளை விவரிக்கவும்...\nஎ.கா., முதலில் இருவரும் மழையில் நடந்து வருகிறார்கள். பிறகு ஆச்சரியத்துடன் பார்த்து புன்னகையுடன் ஓடி வந்து கட்டிப்பிடிக்கிறார்கள்; ஒருவர் அன்பாக தலையைத் தட்டிக்கொடுக்கிறார். வசனம்: "என்றும் உன்னோடு இருப்பேன்"',
    customActionHint:
      'கதாபாத்திர செயல்கள், முகபாவனைகள், கேமரா நகர்வுகள் & வசனங்களை எழுதுங்கள். உங்கள் அசல் செய்தி ஒரு எழுத்து கூட மாறாமல் தனி காட்சிகளாக உருவாகும்.',
    previewPlanBtn: 'AI காட்சித் திட்டத்தை முன்னோட்டமிடு',
    settingsHeading: 'வீடியோ அளவு, இசை & பாதுகாப்பு',
    formatLabel: 'திரை விகிதம்',
    qualityLabel: 'வீடியோ தரம்',
    durationLabel: 'கால அளவு',
    musicLabel: 'பின்னணி இசை',
    volumeLabel: 'இசை ஒலி அளவு',
    sfxLabel: 'மென்மையான உணர்வு ஒலி விளைவுகளைச் சேர்க்கவும்',
    autoRecommended: 'AI பரிந்துரை',
    secondsSuffix: 'வினாடிகள்',
    sharePasswordLabel: 'பெறுநர் திறக்கும் கடவுச்சொல் (கட்டாயம்)',
    sharePasswordHint: 'இது பாதுகாப்பாக ஹாஷ் செய்யப்படும். இணைப்புடன் இந்தக் கடவுச்சொல்லையும் பெறுநருக்குப் பகிரவும்.',
    generateSharePassBtn: 'வலுவான கடவுச்சொல் உருவாக்கு',
    analyzeAndCreateBtn: 'அனிமேஷன் வீடியோவை உருவாக்கு',
    analyzingLabel: 'உணர்வுகளையும் காட்சிகளையும் வடிவமைக்கிறது...',
    requiredError: 'செய்தி, பெறுநர் பெயர், உறவு, நோக்கம், நிகழ்வு மற்றும் கடவுச்சொல் (குறைந்தது 4 எழுத்துகள்) அனைத்தையும் உள்ளிடவும்.',
  },
  progress: {
    title: 'உங்கள் உணர்வு அனிமேஷன் வீடியோ உருவாகிறது',
    subtitle: 'உண்மையான பிரேம்-பை-பிரேம் அனிமேஷன், இசை உருவாக்கம், MP4 பதிவு மற்றும் அசல் செய்தி சரிபார்ப்பு.',
    originalLockedBadge: 'அசல் செய்தி SHA-256 மூலம் பூட்டப்பட்டது',
    cancelOrBack: 'ஸ்டுடியோவுக்குத் திரும்பு',
    retryBtn: 'மீண்டும் முயற்சி செய்',
    failedTitle: 'வீடியோ உருவாக்கம் தோல்வியடைந்தது',
    stages: {
      queued: 'வரிசையில் காத்திருக்கிறது...',
      analyzing: 'உணர்வுப் பின்னணியும் காட்சி இயக்கமும் பகுப்பாய்வு செய்யப்படுகின்றன...',
      synthesizing_audio: 'அசல் பின்னணி இசையும் ஒலி விளைவுகளும் உருவாக்கப்படுகின்றன...',
      rendering_frames: 'அனிமேஷன் காட்சிகள், கதாபாத்திரங்கள் மற்றும் எழுத்துகள் வரையப்படுகின்றன...',
      encoding_video: 'H.264 MP4 வீடியோவாக மாற்றப்படுகிறது...',
      verifying_integrity: 'அசல் செய்தி 100% மாற்றமின்றி உள்ளதா எனச் சரிபார்க்கப்படுகிறது...',
      uploading: 'பாதுகாப்பான சேமிப்பகத்தில் சேமிக்கப்படுகிறது...',
      completed: 'உங்கள் சினிமா வீடியோ தயார்!',
      failed: 'உருவாக்கம் தோல்வியடைந்தது',
    },
  },
  workspace: {
    previewHeading: 'வீடியோ முன்னோட்டம் & திருத்த ஸ்டுடியோ',
    integrityVerified: '100% அசல் செய்தி உறுதிசெய்யப்பட்டது',
    integrityDetail: 'அனைத்து காட்சிகளிலும் இறுதிப் பகுதியிலும் உங்கள் செய்தி ஒரு எழுத்து கூட மாறாமல் உறுதிசெய்யப்பட்டது.',
    emotionProfileHeading: 'உணர்வு & சூழல் புரிதல்',
    detectedEmotionLabel: 'கண்டறியப்பட்ட உணர்வு',
    relationshipDynamicLabel: 'உறவின் தன்மை',
    intensityLabel: 'உணர்வு தீவிரம்',
    arcLabel: 'காட்சிப் பயணம்',
    aiClosingNoteTitle: 'தனி AI நிறைவு வரி (உங்கள் செய்தியுடன் கலக்கப்படாது)',
    versionSelectorLabel: 'சேமிக்கப்பட்ட பதிப்புகள்',
    fullRegenBtn: 'முழுமையாக மீண்டும் உருவாக்கு',
    selectiveEditHeading: 'தேர்ந்தெடுத்த பகுதியை மட்டும் மாற்று',
    applySelectiveBtn: 'தேர்ந்தெடுத்த மாற்றங்களை உருவாக்கு',
    musicOnlyBtn: 'இசையை மட்டும் மாற்று',
    shareUrlBtn: 'இணைப்பு & கடவுச்சொல் பகிர்',
    downloadVideoBtn: 'MP4 பதிவிறக்கு',
    openLibraryBtn: 'என் வீடியோக்கள் நூலகம்',
    createAnotherBtn: 'புதிய வீடியோ உருவாக்கு',
    environmentLabel: 'அனிமேஷன் சூழல்',
    animationStyleLabel: 'அனிமேஷன் பாணி',
    paletteLabel: 'வண்ணத் தொகுப்பு',
    lightingLabel: 'ஒளி அமைப்பு',
    musicTrackLabel: 'பின்னணி இசை',
    testAudioBtn: 'இசையைக் கேள்',
    stopAudioBtn: 'நிறுத்து',
  },
  shareModal: {
    title: 'தனிப்பட்ட பகிர்வு இணைப்பு & கடவுச்சொல்',
    subtitle: 'இந்த வீடியோவுக்குத் தனிப்பட்ட இணைப்பும் கடவுச்சொல் பாதுகாப்பும் உள்ளது. தானாகக் காலாவதியாகாது.',
    urlLabel: 'தனிப்பட்ட பகிர்வு URL',
    copyUrlBtn: 'இணைப்பை நகலெடு',
    copied: 'நகலெடுக்கப்பட்டது!',
    passwordLabel: 'பெறுநர் கடவுச்சொல்',
    copyPasswordBtn: 'கடவுச்சொல்லை நகலெடு',
    copyBundleBtn: 'முழு அழைப்புச் செய்தியை நகலெடு (URL + கடவுச்சொல்)',
    resetPasswordHeading: 'பெறுநர் கடவுச்சொல்லை மாற்று',
    newPasswordPlaceholder: 'புதிய கடவுச்சொல் (குறைந்தது 4 எழுத்துகள்)',
    updatePasswordBtn: 'கடவுச்சொல்லைப் புதுப்பி',
    passwordUpdated: 'புதிய கடவுச்சொல் பாதுகாப்பாகப் புதுப்பிக்கப்பட்டது!',
    plaintextSecurityNote:
      'பாதுகாப்பு: கடவுச்சொற்கள் ஒருபோதும் சாதாரண எழுத்தாகச் சேமிக்கப்படுவதில்லை (scrypt ஹாஷ் மட்டுமே). மறந்துவிட்டால் இங்கே புதியதை அமைக்கலாம்.',
    localModeWarningTitle: 'உள்ளூர் கணினி நிலை அறிவிப்பு',
    localModeWarningBody:
      'இப்போது இது உள்ளூர் சர்வரில் இயங்குகிறது. உங்கள் கணினி அணைக்கப்பட்டாலும் இணைப்பு இயங்க, இதை இலவச தொலைநிலை ஹோஸ்டிங் + கிளவுட் சேமிப்பகத்தில் நிறுவவும்.',
    remoteModeActiveTitle: 'தொலைநிலை நிரந்தர சேமிப்பு செயலில் உள்ளது',
    remoteModeActiveBody:
      'உங்கள் சாதனம் அணைக்கப்பட்டிருந்தாலும் பெறுநர்கள் எந்த நேரத்திலும் இந்த இணைப்பைத் திறந்து பார்க்கலாம்.',
    longTermDisclosureBtn: 'நீண்டகால சேமிப்பு & ₹0 வரம்புகள் விவரம்',
  },
  library: {
    title: 'என் வீடியோக்கள் நூலகம்',
    subtitle: 'உருவாக்கப்பட்ட வீடியோக்கள் புதியதிலிருந்து பழைய வரிசையில். இங்கிருந்து நீக்கினாலும் பகிரப்பட்ட URL தொடர்ந்து வேலை செய்யும்.',
    emptyTitle: 'உங்கள் வீடியோ நூலகம் காலியாக உள்ளது',
    emptyBody: 'உங்கள் முதல் உணர்வுப்பூர்வ அனிமேஷன் வீடியோவை உருவாக்குங்கள்.',
    createFirstBtn: 'முதல் வீடியோவை உருவாக்கு',
    openWorkspaceBtn: 'திற & திருத்து',
    shareBtn: 'பகிர் URL',
    downloadBtn: 'பதிவிறக்கு MP4',
    removeFromLibraryBtn: 'நூலகத்திலிருந்து நீக்கு',
    removeConfirmTitle: 'நூலகக் காட்சியிலிருந்து நீக்கவா?',
    removeConfirmBody:
      'இது உங்கள் நூலகப் பட்டியலிலிருந்து மட்டுமே மறைக்கும். பகிரப்பட்ட வீடியோ கோப்பும் பெறுநர் URL-ம் கடவுச்சொல்லும் தொடர்ந்து செயல்படும்.',
    confirmRemoveBtn: 'பட்டியலிலிருந்து நீக்கு',
    cancelBtn: 'ரத்து செய்',
    removedNotice: 'நூலகக் காட்சியிலிருந்து நீக்கப்பட்டது. பகிரப்பட்ட இணைப்பு தொடர்ந்து செயல்படுகிறது.',
    latestBadge: 'புதியது',
    versionsCount: 'பதிப்புகள்',
    shareActiveBadge: 'பாதுகாக்கப்பட்ட இணைப்பு',
  },
  recipient: {
    gateTitle: 'உங்களுக்கான ஒரு தனிப்பட்ட ஆச்சரியம் காத்திருக்கிறது',
    gateSubtitle: 'இந்த உணர்வுப்பூர்வ வீடியோவைத் திறக்க உங்களுடன் பகிரப்பட்ட கடவுச்சொல்லை உள்ளிடவும்.',
    passwordPlaceholder: 'கடவுச்சொல்லை உள்ளிடவும்',
    unlockBtn: 'ஆச்சரியத்தைத் திற',
    wrongPasswordError: 'கடவுச்சொல் தவறானது. அனுப்பியவரிடம் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.',
    notFoundTitle: 'வீடியோ கிடைக்கவில்லை',
    notFoundBody: 'இந்த இணைப்பு இல்லை அல்லது நீக்கப்பட்டுள்ளது.',
    welcomeForLabel: 'அன்புடன் உருவாக்கப்பட்டது:',
    openSurpriseBtn: 'உங்கள் ஆச்சரியத்தைத் திறக்கவும்',
    autoplayBlockedHint: 'ஒலியுடன் காண கீழே உள்ள Play பொத்தானை அழுத்தவும்.',
    playNowBtn: 'ஒலியுடன் இயக்கு',
    controls: {
      play: 'இயக்கு',
      pause: 'இடைநிறுத்து',
      replay: 'மீண்டும் பார்',
      mute: 'ஒலியை நிறுத்து',
      unmute: 'ஒலியை இயக்கு',
      fullscreen: 'முழுத்திரை',
      exitFullscreen: 'முழுத்திரை வெளியேறு',
      download: 'வீடியோ பதிவிறக்கு',
    },
    originalMessageBadge: 'அனுப்பியவரின் அசல் வார்த்தைகள்',
    privacyFooter: 'தனிப்பட்ட பாதுகாக்கப்பட்ட பார்வை • கடவுச்சொல் பாதுகாப்பு',
  },
  transparency: {
    title: '₹0 இலவச கட்டமைப்பு & வெளிப்படையான தகவல்கள்',
    subtitle: 'கட்டண APIகள் அல்லது போலி முன்னோட்டங்கள் இன்றி ₹0 பட்ஜெட்டில் எவ்வாறு இயங்குகிறது.',
    closeBtn: 'மூடு',
    zeroBudgetTitle: '₹0-ல் இயங்கும் தொழில்நுட்பம்',
    zeroBudgetItems: [
      {
        label: 'அனிமேஷன் வீடியோ உருவாக்கம்',
        detail:
          'Headless Chromium + Canvas2D மூலம் ஒவ்வொரு பிரேமும் நேரடியாக அனிமேட் செய்யப்பட்டு FFmpeg மூலம் H.264 MP4 ஆக மாற்றப்படுகிறது.',
      },
      {
        label: 'உணர்வுப் பகுப்பாய்வு AI',
        detail:
          'ஆங்கிலம், தமிழ் மற்றும் Tanglish-ஐ ₹0-ல் புரிந்துகொள்ளும் உள்ளமைக்கப்பட்ட உணர்வுப் பகுப்பாய்வு இயந்திரம் (விருப்பமான Ollama ஆதரவுடன்).',
      },
      {
        label: 'இசை & ஒலி',
        detail:
          '100% பதிப்புரிமை இல்லாத அசல் ஸ்டீரியோ 44.1kHz இசை DSP மூலம் நேரடியாக உருவாக்கப்படுகிறது.',
      },
      {
        label: 'அசல் செய்தி பாதுகாப்பு',
        detail:
          'SHA-256 மற்றும் எழுத்து வாரியான சரிபார்ப்பு மூலம் உங்கள் வார்த்தைகள் 100% பாதுகாக்கப்படுகின்றன.',
      },
    ],
    capabilitiesTitle: 'ஆதரிக்கப்படும் வடிவங்கள் & வன்பொருள் உண்மைகள்',
    limitationsTitle: '₹0 வரம்புகள் & வர்த்தக சமரசங்கள்',
    storageHostingTitle: 'நீண்டகால URL கிடைக்கும் தன்மை & இலவச சேமிப்பக வரம்புகள்',
  },
  emotions: {
    love_romance: 'காதல் & அன்பு',
    missing_someone: 'பிரிவு & ஏக்கம்',
    happiness: 'மகிழ்ச்சி',
    sadness: 'வருத்தம்',
    loneliness: 'தனிமை',
    heartbreak: 'மனவலி',
    anger: 'கோபம் / மனக்கசப்பு',
    gratitude: 'நன்றி',
    apology: 'மன்னிப்பு',
    forgiveness: 'மன்னிக்கும் மனம்',
    hope: 'நம்பிக்கை',
    motivation: 'ஊக்கம்',
    nostalgia: 'பசுமையான நினைவுகள்',
    friendship: 'நட்பு',
    peace: 'அமைதி',
    celebration: 'கொண்டாட்டம்',
    mixed_emotions: 'கலவையான உணர்வுகள்',
  },
  relationships: {
    Partner: 'துணை',
    Lover: 'காதலர்',
    Husband: 'கணவன்',
    Wife: 'மனைவி',
    Boyfriend: 'காதலன்',
    Girlfriend: 'காதலி',
    'Best friend': 'உயிர் நண்பர்',
    Friend: 'நண்பர்',
    Mother: 'அம்மா',
    Father: 'அப்பா',
    Brother: 'சகோதரன்',
    Sister: 'சகோதரி',
    Son: 'மகன்',
    Daughter: 'மகள்',
    Relative: 'உறவினர்',
    Colleague: 'சக பணியாளர்',
    Teacher: 'ஆசிரியர்',
    'Someone special': 'சிறப்பான ஒருவர்',
    Custom: 'பிற உறவு',
    'Lover / Partner': 'துணை',
    'Husband / Wife': 'வாழ்க்கைத் துணை',
    'Boyfriend / Girlfriend': 'காதலர்',
    'Mother / Father': 'பெற்றோர்',
    'Brother / Sister': 'உடன்பிறப்பு',
    'Son / Daughter': 'பிள்ளை',
  },
  purposes: {
    'Birthday wish': 'பிறந்தநாள் வாழ்த்து',
    'Love confession': 'காதல் வெளிப்பாடு',
    'Missing someone': 'நினைவு',
    Apology: 'மன்னிப்பு கோரல்',
    'Thank you': 'நன்றி தெரிவிப்பு',
    Anniversary: 'ஆண்டுவிழா வாழ்த்து',
    Motivation: 'ஊக்கம்',
    Farewell: 'பிரியாவிடை',
    'Expressing feelings': 'உணர்வுகளைப் பகிர்தல்',
    Friendship: 'நட்பு கொண்டாட்டம்',
    Custom: 'பிற நோக்கம்',
  },
  occasions: {
    Birthday: 'பிறந்தநாள்',
    Anniversary: 'ஆண்டுவிழா',
    Proposal: 'காதல் சம்மதம்',
    'Valentine’s Day': 'காதலர் தினம்',
    'Romantic Moment': 'காதல் தருணம்',
    'Just Because': 'ஒரு சாதாரண இனிய நாள்',
    'Long Distance': 'தொலைதூர அன்பு',
    'Missing You': 'உன்னை நினைத்து',
    Apology: 'மன்னிப்பு',
    Reconciliation: 'சமாதானம்',
    Appreciation: 'நன்றி பாராட்டு',
    Graduation: 'பட்டமளிப்பு',
    Milestone: 'சாதனை நாள்',
    Farewell: 'பிரியாவிடை',
    'New Chapter': 'புதிய பயணம்',
    'Friendship Day': 'நண்பர்கள் தினம்',
    'Mother’s Day': 'அன்னையர் தினம்',
    'Father’s Day': 'தந்தையர் தினம்',
    Festival: 'திருவிழா',
    'Special Celebration': 'சிறப்பு கொண்டாட்டம்',
    Custom: 'பிற நிகழ்வு',
    'Valentine / Romantic Moment': 'காதல் தருணம்',
    'Just Because / Random Day': 'ஒரு சாதாரண இனிய நாள்',
    'Long Distance / Missing You': 'தூரத்தில் இருக்கும் நினைவு',
    'Apology / Reconciliation': 'சமாதானம்',
    'Gratitude / Appreciation': 'நன்றி பாராட்டு',
    'Graduation / Milestone': 'சாதனை நாள்',
    'Farewell / New Chapter': 'புதிய பயணம்',
    'Mother’s / Father’s Day': 'பெற்றோர் தினம்',
    'Festival / Celebration': 'சிறப்பு கொண்டாட்டம்',
  },
  environments: {
    starry_shoreline: 'நிலவொளி கடற்கரை & நட்சத்திர வானம்',
    lantern_dusk: 'மாலை வானில் மிதக்கும் தீபங்கள்',
    cherry_blossom_breeze: 'தென்றலில் மிதக்கும் பூக்கள்',
    rainy_window: 'மழைத்துளி ஜன்னலும் இளம் ஒளியும்',
    golden_meadow: 'பொன்மாலைப் புல்வெளி அடிவானம்',
    aurora_summit: 'வானவில் ஒளி (Aurora) இரவு வானம்',
    festive_sparkle: 'கொண்டாட்ட ஒளிப்பொறிகள் & வாணவேடிக்கை',
    candlelight_garden: 'மெழுகுவர்த்தி ரோஜாத் தோட்ட வளைவு',
    mountain_temple_dawn: 'மலைக்கோயில் விடியல் & தாமரைக் குளம்',
    firefly_bamboo_forest: 'மின்மினிப் பூச்சி மூங்கில் காடு',
    monsoon_rooftop: 'மழை மொட்டைமாடி & சரவிளக்கு ஒளி',
    cosmic_nebula_dream: 'விண்மீன் நெபுலா & எரிநட்சத்திரக் கனவு',
    emerald_waterfall: 'பசுமை மலை & அருவி நீரோடை',
    rainy_neon_street: 'மழை நகர வீதி & ஒளிப் பிரதிபலிப்பு',
    fantasy_kingdom: 'கனவுக் கோட்டை & மிதக்கும் தீவுகள்',
    sunlit_beach: 'பகல் நீலக் கடற்கரை & அலைகள்',
    cozy_indoor_window: 'இதமான அறை & கணப்பு ஜன்னல் ஒளி',
    futuristic_skyline: 'எதிர்கால நகரம் & ஒளி வளைய வானம்',
  },
  styles: {
    cinematic_watercolor: 'சினிமா நீர்வண்ண ஓவியம்',
    studio_dusk: 'ஸ்டுடியோ மாலை அனிமேஷன்',
    celestial_glow: 'வான் ஒளிப் பிரகாசம்',
    minimalist_gold: 'தங்க மை & நுணுக்க பாணி',
    luminous_vector: 'ஒளிமய ஓவிய இயக்கம்',
    velvet_film_grain: '35mm சினிமா ஃபிலிம் & ஒளிக்கதிர்',
    dreamy_heart_bokeh: 'மிதக்கும் இதய ஒளி பொக்கே (Heart Bokeh)',
    royal_filigree_frame: 'அரச தங்க நுணுக்க எல்லைச் சட்டகம்',
    petal_storm_romance: 'சுழலும் ரோஜா இதழ் & நட்சத்திரத் தூறல்',
    romantic_cinematic: 'காதல் சினிமா காட்சிப் பாணி',
    emotional_storytelling: 'உணர்வுபூர்வ கதைசொல்லல்',
    fantasy_animation: 'கற்பனை உலக அனிமேஷன்',
    dreamy_atmosphere: 'கனவு மயமான மென்ஒளி சூழல்',
    cartoon_animation: 'உயிரோட்ட கார்ட்டூன் பாணி',
    anime_inspired: 'அனிமே (Anime) செல் சினிமா',
    realistic_3d: 'தத்ரூப 3D ஸ்டுடியோ கதாபாத்திரம்',
    watercolor_animation: 'கைவண்ண நீர்வண்ண ஓவியம்',
    minimalist_animation: 'எளிய நேர்த்தி & ஒளிப் பாணி',
    traditional_indian_art: 'பாரம்பரிய இந்திய ஓவியக் கலை',
  },
  palettes: {
    rose_amber: 'ரோஜா & பொன் அம்பர்',
    midnight_sapphire: 'நள்ளிரவு நீலம் & வெள்ளி',
    emerald_mist: 'மரகதப் பனிப்பொழிவு',
    golden_honey: 'தேன் பொன்வண்ணம்',
    violet_twilight: 'ஊதா அந்தி வானம்',
    crimson_sunset: 'செவ்வானம் சூரிய அஸ்தமனம்',
    peach_blossom: 'பீச் மலர் & ஷாம்பெயின் பொன்',
    royal_burgundy: 'அரச வைன் சிவப்பு & தந்தப் பொன்',
    ocean_bioluminescent: 'ஒளிரும் கடல் நீலம் & முத்து',
    ivory_champagne: 'வெல்வெட் எஸ்பிரெசோ & வைர ஒளி',
    sunlit_sky_azure: 'பகல் நீல வானம் & பொன் வெயில்',
    spring_pastel_bloom: 'காலை வசந்த மலர் வண்ணம்',
    cyber_neon_indigo: 'எதிர்கால நியான் நீல ஒளி',
    hearth_amber_home: 'இதமான இல்ல அம்பர் ஒளி',
  },
  lightings: {
    candlelight_warm: 'மெழுகுவர்த்தி இளம் வெப்ப ஒளி',
    moonlit_silver: 'வெள்ளி நிலவொளி',
    golden_hour: 'பொற்கால சூரியக் கதிர்கள்',
    soft_rain_overcast: 'மென்மழைப் பிரதிபலிப்பு',
    festive_radiant: 'கொண்டாட்ட ஒளி வெள்ளம்',
    neon_twilight_flare: 'அனமார்பிக் சினிமா ஒளிக்கற்றை',
    prism_rainbow_mist: 'வானவில் மென் ஒளி வளையம்',
    firefly_ambient: 'மின்மினி & கனல் பொன் ஒளி',
    dramatic_spotlight: 'நாடக மேடை மைய ஒளிக்கதிர்',
  },
  musicTracks: {
    moonlit_piano: 'நிலவொளி பியானோ (உணர்வுப்பூர்வம்)',
    velvet_romance: 'காதல் வயலின் & மென் இசை',
    golden_dawn_acoustic: 'விடியற்காலை அக்யூஸ்டிக் & மணி இசை',
    rain_ocean_sanctuary: 'மழை & கடல் அலை அமைதி இசை',
    starlight_celebration: 'நட்சத்திரக் கொண்டாட்ட இசை',
    sacred_dusk_violin: 'மாலை வயலின் & ஆழ்ந்த இசை',
    eternal_proposal_harp: 'காதல் ஹார்ப் & செலோ இசை',
    lofi_twilight_chill: 'லோ-ஃபை கீஸ் & மழைச்சாரல்',
    flute_breeze_serenade: 'மென் புல்லாங்குழல் தென்றல் இசை',
    grand_cinema_orchestra: 'பிரம்மாண்ட சினிமா ஆர்க்கெஸ்ட்ரா',
    none: 'இசை இல்லை (மௌனக் காட்சி)',
  },
  animationCategories: {
    '2d_cinematic': '2D அனிமேஷன் திரைப்பட பாணி (வண்ணக் கதாபாத்திரங்கள்)',
    '3d_animation': '3D அனிமேஷன் உலகம் (WebGL 3D கதாபாத்திரங்கள்)',
    cinematic_hybrid: 'சினிமா ஹைப்ரிட் (3D கேமரா + காவியக் கதைசொல்லல்)',
  },
  characterStyles: {
    stylized_3d: '3D ஸ்டைலைஸ்டு திரைப்படக் கதாபாத்திரங்கள்',
    realistic_cinematic: 'இயல்பான சினிமா மனித வடிவம்',
    illustrated_2d: '2D ஓவியத் திரைப்படக் கதாபாத்திரங்கள்',
    painterly_anime: 'அனிமே ஓவியக் கதாபாத்திரங்கள்',
    warm_storybook: 'கதைப்புத்தக கார்ட்டூன் பாணி',
    silhouette_poetic: 'கவிதை நிழலுருவப் பாணி',
  },
  fontStyles: {
    elegant_cinema: 'சினிமா செரிஃப் எழுத்துரு (Cormorant / தமிழ்)',
    modern_clean: 'நவீன தெளிவான எழுத்துரு',
    handwritten_script: 'கையெழுத்து பாணி (Handwritten)',
    romantic_serif: 'காதல் காவிய எழுத்துரு (Playfair)',
    bold_expressive: 'வலுவான தடித்த தலைப்பு எழுத்துரு',
  },
  fontSizes: {
    comfortable: 'இயல்பான தெளிவான அளவு',
    large: 'பெரிய சினிமா அளவு (பரிந்துரை)',
    cinema_xl: 'மிகப் பெரிய தனித்துவ அளவு',
  },
  textColors: {
    auto_palette: 'காட்சிக்கு ஏற்ப AI நிறம்',
    warm_gold_glow: 'தங்க ஒளிர்வு நிறம்',
    pure_ivory_contrast: 'தூய வெண்மை உயர் தெளிவு',
    rose_petal_gradient: 'ரோஜா இதழ் நிறச் சாய்வு',
    ice_silver_glow: 'வெள்ளி நிலாப் பிரகாசம்',
  },
  textAnimations: {
    cinematic_fade: 'மென்மையான சினிமா தோற்றம்',
    letter_by_letter: 'எழுத்து எழுத்தாக வெளிப்பாடு',
    line_slide_reveal: 'மென் நகர்வு வரித் தோற்றம்',
    soft_glow_bloom: 'ஒளிப் பிரகாசத் தோற்றம்',
  },
  cameraShots: {
    wide_establishing: 'பரந்த காட்சி (Wide Shot)',
    medium_two_shot: 'நடுத்தர இருவர் காட்சி',
    tracking_side: 'பக்கவாட்டுப் பின்தொடரும் கேமரா',
    dolly_push_in: 'நெருங்கிச் செல்லும் டாலி ஷாட்',
    emotional_closeup: 'உணர்வுபூர்வ முக நெருக்கக் காட்சி (Close-up)',
    extreme_closeup: 'மிக நெருக்க உணர்வுக் காட்சி (Extreme Close-Up)',
    follow_character: 'கதாபாத்திரத்தைப் பின்தொடரும் கேமரா',
    gentle_orbit: 'மென்மையான 3D சுழல் காட்சி',
    low_angle_hero: 'கீழிருந்து வான் நோக்கும் காட்சி',
    pan_horizon: 'அடிவானப் பார்வை நகர்வு',
  },
  characterActions: {
    walking_in: 'நடந்து அருகில் வருதல்',
    running_towards: 'மகிழ்ச்சியுடன் ஓடி நெருங்குதல்',
    standing_gaze: 'நின்று அன்பாகப் பார்த்தல்',
    looking_at_partner: 'ஆச்சரியத்துடன் பார்த்தல்',
    looking_back: 'நடந்து திரும்பிப் பார்த்தல்',
    holding_hands: 'கைகோர்த்தல்',
    hugging: 'உணர்வுப்பூர்வ கட்டிப்பிடித்தல்',
    patting_head: 'அன்பாகத் தலையைத் தட்டிக்கொடுத்தல்',
    talking_dialogue: 'உணர்வுடன் வசனம் பேசுதல்',
    dancing_sway: 'இணக்கமாக ஆடுதல்',
    sitting_together: 'அருகருகே அமர்ந்திருத்தல்',
    turning_around: 'திரும்பிப் பார்த்து ஆச்சரியப்படுதல்',
    kneeling_proposal: 'மண்டியிட்டு மோதிரம் அளித்தல்',
    romantic_kiss: 'அன்பான முத்தம்',
    waving_celebrating: 'கை அசைத்து கொண்டாடுதல்',
    comfort_shoulder: 'தோள் சாய்ந்து ஆறுதல் அளித்தல்',
    crying_comfort: 'கண்ணீர் துடைத்து அணைத்தல்',
  },
  storyStructures: {
    visual_poetry: 'கவிதை காட்சி ஓவியம்',
    short_film_arc: '4-காட்சி குறும்படக் கதை',
    character_journey: 'உணர்வுப்பூர்வ கதாபாத்திரப் பயணம்',
    cinematic_montage: 'பல்வேறு உலகங்களின் சினிமா தொகுப்பு',
    fantasy_odyssey: 'கற்பனை & மாயாஜாலப் பயணம்',
  },
  transitions: {
    smooth_dissolve: 'மென்மையான சினிமா மாற்றம்',
    stars_to_particles: 'நட்சத்திரங்கள் ஒளித் துகள்களாக மாறும் காட்சி',
    rain_to_blossoms: 'மழைத்துளிகள் மலர்களாக மாறும் காட்சி',
    light_iris_reveal: 'ஒளி வட்டம் விரிந்து திறக்கும் புதிய உலகம்',
    portal_walkthrough: 'ஒளிரும் வாசல் வழியே புதிய உலகப் பயணம்',
    petal_sweep: 'பூவிதழ் தென்றல் திரை மாற்றம்',
    golden_dissolve: 'பொன் ஒளி இணைப்பு மாற்றம்',
  },
};

export function getI18n(lang: UILanguage): I18nStrings {
  return lang === 'ta' ? TA : EN;
}
