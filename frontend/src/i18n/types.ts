/**
 * @file types.ts
 * @description Type definitions for Pan-Indian Multilingual Internationalization.
 * Supports 10 major languages: English, Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi, Gujarati, and Punjabi.
 */

export type SupportedLanguage =
  | 'en' // English
  | 'hi' // Hindi (हिन्दी)
  | 'ta' // Tamil (தமிழ்)
  | 'te' // Telugu (తెలుగు)
  | 'kn' // Kannada (ಕನ್ನಡ)
  | 'ml' // Malayalam (മലയാളം)
  | 'bn' // Bengali (বাংলা)
  | 'mr' // Marathi (मराठी)
  | 'gu' // Gujarati (ગુજરાતી)
  | 'pa'; // Punjabi (ਪੰਜਾਬੀ)

export interface LanguageMeta {
  code: SupportedLanguage;
  name: string;
  nativeName: string;
  region: string;
}

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  { code: 'en', name: 'English', nativeName: 'English', region: 'Global / All India' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', region: 'Delhi NCR & North India' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', region: 'Tamil Nadu & Chennai' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', region: 'Telangana, AP & Hyderabad' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', region: 'Karnataka & Bengaluru' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', region: 'Kerala & Kochi' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', region: 'West Bengal & Kolkata' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', region: 'Maharashtra, Mumbai & Pune' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', region: 'Gujarat & Ahmedabad' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', region: 'Punjab, Chandigarh & Ludhiana' },
];

export interface TranslationDictionary {
  nav: {
    brandTitle: string;
    brandSubtitle: string;
    dailyProtection: string;
    actionsInterventions: string;
    knowledgeEmergency: string;
    todayShield: string;
    todayShieldSub: string;
    whenToGoOut: string;
    whenToGoOutSub: string;
    familyRadar: string;
    familyRadarSub: string;
    routineShifter: string;
    routineShifterSub: string;
    iaqStudio: string;
    iaqStudioSub: string;
    impactLedger: string;
    impactLedgerSub: string;
    faq: string;
    faqSub: string;
    emergency: string;
    emergencySub: string;
    settings: string;
    settingsSub: string;
    evaluatorAudit: string;
    evaluatorAuditSub: string;
    physicistLive: string;
    simulationMode: string;
  };
  header: {
    locationLabel: string;
    aqiLabel: string;
    sosTooltip: string;
    themeToggle: string;
    selectLanguage: string;
    auditButton: string;
    aqiGood: string;
    aqiModerate: string;
    aqiPoor: string;
    aqiVeryPoor: string;
    aqiSevere: string;
    metroGroup: string;
    ncrGroup: string;
    westGroup: string;
    southGroup: string;
    globalGroup: string;
  };
  tabNav: {
    chronometerLabel: string;
    chronometerSub: string;
    familyRadarLabel: string;
    familyRadarSub: string;
    routineShifterLabel: string;
    routineShifterSub: string;
    iaqStudioLabel: string;
    iaqStudioSub: string;
    impactLedgerLabel: string;
    impactLedgerSub: string;
  };
  todayShield: {
    protectingHousehold: string;
    morningSmogTrapActive: string;
    sunshineWindowOpen: string;
    heroExplanation: string;
    shareWhatsApp: string;
    sharedSuccess: string;
    addToCalendar: string;
    syncedSuccess: string;
    sosCall: string;
    goldenWindowBadge: string;
    goldenTimeRange: string;
    goldenEfficiency: string;
    peakSmogBadge: string;
    peakTimeRange: string;
    peakSeverity: string;
    cardSootSavedTitle: string;
    cardSootSavedSub: string;
    cardSafeRecessTitle: string;
    cardSafeRecessSub: string;
    cardWindowAdviceTitle: string;
    cardWindowAdviceSub: string;
    cardMaskAdviceTitle: string;
    cardMaskAdviceSub: string;
    memberAlertsTitle: string;
    memberAlertsSub: string;
    shiftRoutinesCta: string;
    buildPurifierCta: string;
  };
  whenToGoOut: {
    title: string;
    subtitle: string;
    currentHourBadge: string;
    scrubClockLabel: string;
    verdictSafeTitle: string;
    verdictSafeDesc: string;
    verdictDangerTitle: string;
    verdictDangerDesc: string;
    verdictCautionTitle: string;
    verdictCautionDesc: string;
    whyTitle: string;
    kidsTitle: string;
    kidsSafe: string;
    kidsDanger: string;
    eldersTitle: string;
    eldersSafe: string;
    eldersDanger: string;
    joggersTitle: string;
    joggersSafe: string;
    joggersDanger: string;
    commutersTitle: string;
    commutersAdvice: string;
    sootMeterTitle: string;
    sootMeterDesc: string;
    cigaretteEquiv: string;
    windowsTitle: string;
    windowsOpenYes: string;
    windowsOpenNo: string;
    storyTitle: string;
    storySub: string;
    storyLidTitle: string;
    storyLidDesc: string;
    storySunTitle: string;
    storySunDesc: string;
    storyEveningTitle: string;
    storyEveningDesc: string;
  };
  familyRadar: {
    title: string;
    subtitle: string;
    householdRoster: string;
    pediatricTitle: string;
    pediatricDesc: string;
    geriatricTitle: string;
    geriatricDesc: string;
    clinicalTitle: string;
    clinicalDesc: string;
    addMemberBtn: string;
    modalTitle: string;
    inputName: string;
    inputAge: string;
    conditionsTitle: string;
    condAsthma: string;
    condCardiac: string;
    condCopd: string;
    condPregnant: string;
    saveBtn: string;
    cancelBtn: string;
    vulnerabilityScore: string;
    dailyVolume: string;
    deleteMember: string;
  };
  routineShifter: {
    title: string;
    subtitle: string;
    totalAvoided: string;
    cigarettesAvoided: string;
    reoptimizeBtn: string;
    optimizing: string;
    originalTime: string;
    recommendedTime: string;
    shiftEffect: string;
    barrierRecommended: string;
    whyShift: string;
  };
  iaqStudio: {
    title: string;
    subtitle: string;
    corsiHeroTitle: string;
    corsiCost: string;
    commercialCost: string;
    savingsPct: string;
    diyGuideTitle: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
    step4Title: string;
    step4Desc: string;
    calculatorTitle: string;
    roomArea: string;
    ceilingHeight: string;
    draftRisk: string;
    calculateBtn: string;
  };
  impactLedger: {
    title: string;
    subtitle: string;
    pmAvoided: string;
    milligramsKeptOut: string;
    cigarettesAvoided: string;
    downloadCert: string;
    inspectJson: string;
    sha256Proof: string;
    copyHash: string;
    hashCopied: string;
  };
  faq: {
    title: string;
    subtitle: string;
    filterAll: string;
    catKids: string;
    catParents: string;
    catElders: string;
    q1: string;
    a1: string;
    t1: string;
    q2: string;
    a2: string;
    m2: string;
    t2: string;
    q3: string;
    a3: string;
    t3: string;
    q4: string;
    a4: string;
    m4: string;
    t4: string;
    q5: string;
    a5: string;
    t5: string;
    q6: string;
    a6: string;
    t6: string;
    q7: string;
    a7: string;
    t7: string;
    q8: string;
    a8: string;
    t8: string;
  };
  emergency: {
    title: string;
    subtitle: string;
    codeRedBanner: string;
    call108: string;
    cleanRoomTitle: string;
    cleanRoomDesc: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
    step4Title: string;
    step4Desc: string;
    maskTableTitle: string;
    colMaskType: string;
    colProtection: string;
    colLeakage: string;
    colAdvice: string;
    maskCloth: string;
    maskClothProt: string;
    maskClothLeak: string;
    maskClothAdv: string;
    maskSurgical: string;
    maskSurgicalProt: string;
    maskSurgicalLeak: string;
    maskSurgicalAdv: string;
    maskN95: string;
    maskN95Prot: string;
    maskN95Leak: string;
    maskN95Adv: string;
    symptomsTitle: string;
    symptom1: string;
    symptom2: string;
    symptom3: string;
    symptom4: string;
  };
  settings: {
    title: string;
    subtitle: string;
    homeLocation: string;
    homeEnvelope: string;
    envelopeLow: string;
    envelopeMod: string;
    envelopeHigh: string;
    alertsTitle: string;
    alertHighSensitivity: string;
    alertStandard: string;
    saveBtn: string;
    savedSuccess: string;
  };
  qaModal: {
    title: string;
    subtitle: string;
    runAllGates: string;
    allPassed: string;
    close: string;
    running: string;
  };
}
