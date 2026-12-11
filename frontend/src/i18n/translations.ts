import type { SupportedLanguage } from '../services/apiService';

export interface TranslationDict {
  app: {
    title: string;
    badge: string;
    subtitle: string;
    settingsBtn: string;
    settingsBtnShort: string;
    vitalsBtn: string;
    vitalsBtnShort: string;
    analyticsBtn: string;
    analyticsBtnShort: string;
    languageSelectorTitle: string;
    sections: {
      daily: string;
      keyboard: string;
      games: string;
    };
    switchedTo: string;
    eyeSignal: string;
    readyWaiting: string;
    singleBlinksPrefix: string;
    singleBlinksSafe: string;
    simulatorLabel: string;
    gestures: {
      LOOK_LEFT: string;
      LOOK_RIGHT: string;
      DOUBLE_BLINK: string;
      TRIPLE_BLINK: string;
    };
    simButtons: {
      lookLeft: string;
      lookLeftTitle: string;
      lookRight: string;
      lookRightTitle: string;
      doubleBlink: string;
      doubleBlinkTitle: string;
      tripleBlink: string;
      tripleBlinkTitle: string;
    };
  };
  daily: {
    breadcrumbRoot: string;
    navHint: string;
    focusedTripleBlink: string;
    focused: string;
    optionsCount: string;
    backLabel: string;
    backSpeech: string;
    menuOpened: string;
    requestSentPrefix: string;
    sosBanner: string;
    sosSpeech: string;
    sosLabel: string;
    fallbackWarning: string;
    categories: Record<
      'food' | 'water' | 'toilet' | 'clothing' | 'comfort' | 'pain' | 'family' | 'sos',
      {
        label: string;
        speech: string;
      }
    >;
    subItems: Record<
      | 'f_meal' | 'f_soup' | 'f_soft' | 'f_fruit' | 'f_snack'
      | 'w_sip' | 'w_warm' | 'w_cold' | 'w_juice' | 'w_mouth'
      | 't_urgent' | 't_bedpan' | 't_wash' | 't_clean'
      | 'c_cold' | 'c_hot' | 'c_change' | 'c_adjust'
      | 'p_turn_l' | 'p_turn_r' | 'p_sit' | 'p_flat' | 'p_pillow'
      | 'm_head' | 'm_chest' | 'm_back' | 'm_med' | 'm_doctor'
      | 's_talk' | 's_hand' | 's_yes' | 's_no' | 's_thanks' | 's_love'
      | 'sos_urgent' | 'sos_choke',
      {
        label: string;
        speech: string;
      }
    >;
  };
  keyboard: {
    displayTitle: string;
    translateBtn: string;
    translating: string;
    charactersCount: string;
    placeholder: string;
    translatedLabel: string;
    suggestionsLabel: string;
    keyBadge: string;
    quickPhrasesTitle: string;
    typeFirstPrompt: string;
    spokenPrefix: string;
    eyeTypedLabel: string;
    translationFailedNote: string;
    utilityKeys: {
      SPACE: string;
      DEL: string;
      CLEAR: string;
      SPEAK: string;
    };
    quickPhrases: string[];
  };
  games: {
    exitGame: string;
    headerMenu: string;
    headerPong: string;
    headerMemory: string;
    headerRunner: string;
    controlsBadge: string;
    startingPong: string;
    startingMemory: string;
    startingRunner: string;
    pongTitle: string;
    pongDesc: string;
    pongBadge: string;
    memoryTitle: string;
    memoryDesc: string;
    memoryBadge: string;
    runnerTitle: string;
    runnerDesc: string;
    runnerBadge: string;
    scoreLabel: string;
    bestLabel: string;
    gameOver: string;
    finalScore: string;
    playAgain: string;
    pongHint: string;
    pairsFound: string;
    resetBtn: string;
    memoryHint: string;
    memoryAllMatched: string;
    memoryMatchFound: string;
    laneHint: string;
  };
  health: {
    title: string;
    subtitle: string;
    patientStatus: string;
    activeAwake: string;
    communicatingEyes: string;
    eyeActivity: string;
    blinksDetected: string;
    batteryTitle: string;
    batteryNormal: string;
    hardwareSignal: string;
    modeLabel: string;
    feedTitle: string;
    refreshBtn: string;
    noRequests: string;
    urgentBadge: string;
    justNow: string;
    attended: string;
    markAttended: string;
    nurseCaregiver: string;
    footerConsole: string;
    footerApi: string;
  };
  settings: {
    title: string;
    subtitle: string;
    tabs: {
      calibration: string;
      dataset: string;
      speech: string;
      hardware: string;
      caregiver: string;
    };
    calibration: {
      baselineTitle: string;
      baselineDesc: string;
      calibrateBtn: string;
      relaxCountdown: string;
      startSpeech: string;
      doneSpeech: string;
      doneStatus: string;
      horizontalTitle: string;
      horizontalDesc: string;
      blinkTitle: string;
      blinkDesc: string;
      doubleBlinkTitle: string;
      doubleBlinkDesc: string;
      tripleBlinkTitle: string;
      tripleBlinkDesc: string;
    };
    speech: {
      multilingualTitle: string;
      multilingualDesc: string;
      sarvamReady: string;
      sarvamMissing: string;
      refreshStatusTitle: string;
      missingKeyHintPrefix: string;
      missingKeyHintMiddle: string;
      missingKeyHintSuffix: string;
      activeLanguageLabel: string;
      languageSyncNote: string;
      useSarvamTitle: string;
      useSarvamDesc: string;
      testerTitle: string;
      testerPlaceholder: string;
      testSpeakBtn: string;
      testingBtn: string;
      translationLabel: string;
      audioEngineLabel: string;
      sarvamTtsEngine: string;
      browserTtsEngine: string;
      fallbackVoiceLabel: string;
      fallbackVoiceHint: string;
      rateLabel: string;
      pitchLabel: string;
      testPronunciationBtn: string;
      testPronunciationPhrase: string;
    };
    hardware: {
      activeStatusTitle: string;
      disconnectBtn: string;
      bleTitle: string;
      bleDesc: string;
      serialTitle: string;
      serialDesc: string;
      scanningBle: string;
      connectedBle: string;
      bleError: string;
      openingSerial: string;
      connectedSerial: string;
      serialError: string;
      disconnectedMsg: string;
      simMode: string;
    };
    caregiver: {
      nameLabel: string;
      roomLabel: string;
      contactLabel: string;
    };
    dataset: {
      title: string;
      badge: string;
      desc: string;
      liveOn: string;
      livePaused: string;
      refreshTitle: string;
      sourceLabel: string;
      windowLabel: string;
      ch0Legend: string;
      ch1Legend: string;
      shortcutsHint: string;
      savingBtn: string;
      saveBtn: string;
      discardBtn: string;
      waitingTitle: string;
      pausedTitle: string;
      waitingDesc: string;
      manualLeft: string;
      manualRight: string;
      manualDouble: string;
      manualTriple: string;
      manualRest: string;
      distributionTitle: string;
      totalSamples: string;
      samplesWord: string;
      classLeft: string;
      classRight: string;
      classDouble: string;
      classTriple: string;
      classRest: string;
      exportHint: string;
      exportBtn: string;
      clearBtn: string;
      clearConfirm: string;
      recentTitle: string;
      recently: string;
      deleteTitle: string;
      savedToast: string;
      resetToast: string;
      exportedToast: string;
    };
    footerSynced: string;
    saveChangesBtn: string;
    savedSettingsMsg: string;
  };
  analytics: {
    title: string;
    subtitle: string;
    window24h: string;
    window7d: string;
    refreshBtn: string;
    seedDemoBtn: string;
    seedingBtn: string;
    seededToast: string;
    healthScoreTitle: string;
    statusNormal: string;
    statusWarning: string;
    statusCritical: string;
    totalRequestsTitle: string;
    urgentSub: string;
    avgResponseLabel: string;
    eyeActivityTitle: string;
    gesturesSub: string;
    anomaliesTitle: string;
    anomaliesNone: string;
    anomaliesDetected: string;
    dailyPatternTitle: string;
    dailyPatternDesc: string;
    legendNormal: string;
    legendUrgent: string;
    legendGestures: string;
    peakHourLabel: string;
    categoryBreakdownTitle: string;
    categoryBreakdownDesc: string;
    noCategoryData: string;
    eyePatternTitle: string;
    eyePatternDesc: string;
    normalBlinkBand: string;
    noBlinkData: string;
    gestureSymmetryTitle: string;
    gestureSymmetryDesc: string;
    leftRightBalance: string;
    sessionLiveLabel: string;
    abnormalitySectionTitle: string;
    abnormalitySectionDesc: string;
    allHealthyTitle: string;
    allHealthyDesc: string;
    severityCritical: string;
    severityWarning: string;
    severityInfo: string;
    categoryNames: Record<string, string>;
    anomalyDetails: Record<
      | 'low_blink_rate'
      | 'high_blink_rate'
      | 'signal_degradation'
      | 'saccade_asymmetry'
      | 'gesture_burst'
      | 'urgent_cluster'
      | 'activity_spike'
      | 'eog_amplitude_anomaly',
      { title: string; advice: string }
    >;
    footerNote: string;
  };
}

export const TRANSLATIONS: Record<SupportedLanguage, TranslationDict> = {
  en: {
    app: {
      title: 'REVOICE',
      badge: 'LIS EYE ASSISTANT',
      subtitle: 'Locked-In Syndrome Autonomous Eye-Communication System',
      settingsBtn: 'Caregiver Settings & Calibration',
      settingsBtnShort: 'Settings',
      vitalsBtn: 'Health Monitoring & Vitals',
      vitalsBtnShort: 'Vitals',
      analyticsBtn: 'Behaviour Analytics',
      analyticsBtnShort: 'Analytics',
      languageSelectorTitle: 'Select Global Language (UI & Voice)',
      sections: {
        daily: '1. Daily Communication',
        keyboard: '2. Keyboard Assistant',
        games: '3. Accessible Games'
      },
      switchedTo: 'Switched to {{section}}',
      eyeSignal: 'Eye Signal:',
      readyWaiting: 'READY (WAITING FOR EYE GESTURE)',
      singleBlinksPrefix: '(Single Blinks:',
      singleBlinksSafe: 'Safely Suppressed)',
      simulatorLabel: 'Simulator:',
      gestures: {
        LOOK_LEFT: 'LOOK LEFT',
        LOOK_RIGHT: 'LOOK RIGHT',
        DOUBLE_BLINK: 'DOUBLE BLINK',
        TRIPLE_BLINK: 'TRIPLE BLINK'
      },
      simButtons: {
        lookLeft: 'Look Left [←]',
        lookLeftTitle: "Press Left Arrow or 'A'",
        lookRight: 'Look Right [→]',
        lookRightTitle: "Press Right Arrow or 'D'",
        doubleBlink: '👁️👁️ Double Blink [2]',
        doubleBlinkTitle: "Press '2' or 'B' (Double Blink switches sections)",
        tripleBlink: '👁️👁️👁️ Triple Blink [3]',
        tripleBlinkTitle: "Press '3' or 'T' or Enter (Triple Blink enters/selects)"
      }
    },
    daily: {
      breadcrumbRoot: 'Daily Activities',
      navHint: 'Look Left / Right to Move • Triple-Blink to Select',
      focusedTripleBlink: 'Focused (Triple-Blink)',
      focused: 'Focused',
      optionsCount: '{{count}} Options',
      backLabel: '⬅️ Return / Back',
      backSpeech: 'Going back to main menu.',
      menuOpened: '{{label}} menu opened.',
      requestSentPrefix: 'Request Sent: "{{label}}"',
      sosBanner: 'EMERGENCY SOS BROADCASTED TO CAREGIVER!',
      sosSpeech: 'EMERGENCY! Immediate assistance required at patient bed!',
      sosLabel: 'EMERGENCY SOS',
      fallbackWarning: 'Sarvam TTS unavailable; used browser voice fallback.',
      categories: {
        food: { label: 'Food', speech: 'I would like something to eat.' },
        water: { label: 'Water / Drink', speech: 'I am thirsty, please give me water.' },
        toilet: { label: 'Washroom / Toilet', speech: 'I need to use the washroom or bedpan urgently.' },
        clothing: { label: 'Clothing & Temp', speech: 'I need to adjust my clothing or room temperature.' },
        comfort: { label: 'Position & Comfort', speech: 'I need to change my posture or bed position.' },
        pain: { label: 'Pain & Medicine', speech: 'I am experiencing pain or need medicine.' },
        family: { label: 'Family & Social', speech: 'I want to communicate with my family.' },
        sos: { label: 'EMERGENCY SOS', speech: 'EMERGENCY! I need immediate help right now!' }
      },
      subItems: {
        f_meal: { label: 'Main Meal / Rice', speech: 'I want to eat my regular meal.' },
        f_soup: { label: 'Warm Soup', speech: 'Please give me some warm soup.' },
        f_soft: { label: 'Soft Food / Porridge', speech: 'I would like soft food or porridge.' },
        f_fruit: { label: 'Fresh Fruits', speech: 'I want to eat some fresh fruits.' },
        f_snack: { label: 'Snack / Biscuit', speech: 'Can I have a light snack or biscuit?' },
        w_sip: { label: 'Sip of Water', speech: 'Please give me a sip of water with a straw.' },
        w_warm: { label: 'Warm Water', speech: 'I need warm water please.' },
        w_cold: { label: 'Cold Water', speech: 'Please give me cool fresh water.' },
        w_juice: { label: 'Fresh Juice', speech: 'I would like some fresh fruit juice.' },
        w_mouth: { label: 'Moisten Lips', speech: 'My mouth and lips are dry, please moisten them.' },
        t_urgent: { label: 'Urgent Toilet', speech: 'I need the washroom right now, urgent.' },
        t_bedpan: { label: 'Bedpan Needed', speech: 'Please bring the bedpan.' },
        t_wash: { label: 'Wash Hands / Face', speech: 'Please help me wash my hands and face.' },
        t_clean: { label: 'Sponge / Cleaning', speech: 'I need to be cleaned or sponge bathed.' },
        c_cold: { label: 'Feeling Cold / Blanket', speech: 'I am feeling cold. Please put a blanket on me.' },
        c_hot: { label: 'Feeling Warm / Fan', speech: 'I am feeling warm. Please turn on the fan or AC.' },
        c_change: { label: 'Change Clothes', speech: 'My clothes are uncomfortable, please change them.' },
        c_adjust: { label: 'Straighten Clothes', speech: 'Please straighten my shirt and bedsheet.' },
        p_turn_l: { label: 'Turn to Left', speech: 'Please gently turn my body to the left side.' },
        p_turn_r: { label: 'Turn to Right', speech: 'Please gently turn my body to the right side.' },
        p_sit: { label: 'Elevate Head / Sit Up', speech: 'Please raise my bed so I can sit up higher.' },
        p_flat: { label: 'Lay Flat Down', speech: 'Please lower the bed so I can lie down flat.' },
        p_pillow: { label: 'Adjust Pillow', speech: 'My pillow is uncomfortable, please reposition it.' },
        m_head: { label: 'Headache', speech: 'I have a painful headache.' },
        m_chest: { label: 'Chest / Breathing', speech: 'I have discomfort in my chest or breathing.' },
        m_back: { label: 'Back / Body Ache', speech: 'My back and body are aching severely.' },
        m_med: { label: 'Due for Medicine', speech: 'Is it time for my scheduled medication?' },
        m_doctor: { label: 'Call Doctor / Nurse', speech: 'Please call the nurse or attending doctor.' },
        s_talk: { label: 'Please Stay & Talk', speech: 'Please sit with me and talk, I like your company.' },
        s_hand: { label: 'Hold My Hand', speech: 'Please hold my hand.' },
        s_yes: { label: 'Yes / Agree', speech: 'Yes, I agree.' },
        s_no: { label: 'No / Disagree', speech: 'No, I disagree or do not want that.' },
        s_thanks: { label: 'Thank You So Much', speech: 'Thank you very much for taking care of me.' },
        s_love: { label: 'I Love You', speech: 'I love you so much.' },
        sos_urgent: { label: '🚨 URGENT NURSE', speech: 'EMERGENCY! Caregiver, please come to the bed immediately!' },
        sos_choke: { label: 'Choking / Suction', speech: 'I need suction or assistance clearing my throat!' }
      }
    },
    keyboard: {
      displayTitle: 'Eye-Typed Message Display',
      translateBtn: 'Translate to {{lang}}',
      translating: 'Translating...',
      charactersCount: '{{count}} characters',
      placeholder: 'Look Left / Right to navigate keys • Triple-Blink to type...',
      translatedLabel: '{{lang}}:',
      suggestionsLabel: 'Suggestions:',
      keyBadge: 'KEY',
      quickPhrasesTitle: 'Quick Patient Phrases (Click or select to speak immediately):',
      typeFirstPrompt: 'Please type something first.',
      spokenPrefix: 'Spoken: "{{text}}"',
      eyeTypedLabel: 'Eye-Typed Message',
      translationFailedNote: 'Translation unavailable ({{reason}}). Spoken as entered.',
      utilityKeys: {
        SPACE: '␣ SPACE',
        DEL: '⌫ DEL',
        CLEAR: '🗑️ CLEAR',
        SPEAK: '🗣️ SPEAK'
      },
      quickPhrases: [
        'I love you',
        'Thank you for caring',
        'Please adjust my pillow',
        'I am tired, want to sleep',
        'Can we open the window?',
        'What time is it?'
      ]
    },
    games: {
      exitGame: 'Exit Game',
      headerMenu: 'Cognitive & Eye-Movement Games',
      headerPong: 'Eye-Gaze Pong Challenge',
      headerMemory: 'Card Memory Match',
      headerRunner: 'Reflex Lane Pilot',
      controlsBadge: 'Controlled by Eye Saccades (Left / Right) & Blinks',
      startingPong: 'Starting Eye Pong.',
      startingMemory: 'Starting Card Memory Match.',
      startingRunner: 'Starting Lane Runner.',
      pongTitle: 'Eye Pong',
      pongDesc: 'Move your paddle left and right with eye gaze to bounce the ball. Test your ocular reflexes!',
      pongBadge: 'Look Left / Right to Move Paddle',
      memoryTitle: 'Memory Match',
      memoryDesc: 'Navigate across hidden cards with Left / Right gaze and Triple-Blink to flip and match pairs!',
      memoryBadge: 'Left / Right + Triple Blink',
      runnerTitle: 'Lane Pilot',
      runnerDesc: 'Pilot your spaceship across 3 lanes using Left and Right eye movements. Catch stars and dodge obstacles!',
      runnerBadge: 'Fast Reflex Gazing',
      scoreLabel: 'Score: {{score}}',
      bestLabel: 'Best: {{score}}',
      gameOver: 'Game Over!',
      finalScore: 'Final Score: {{score}}',
      playAgain: 'Play Again',
      pongHint: '👀 Look Left / Right to move your paddle.',
      pairsFound: 'Pairs Found: {{found}} / 4',
      resetBtn: 'Reset',
      memoryHint: '👀 Look Left / Right to traverse cards • Triple-Blink to flip.',
      memoryAllMatched: 'Congratulations! You matched all pairs!',
      memoryMatchFound: 'Match found!',
      laneHint: 'Look Left/Right to change lane'
    },
    health: {
      title: 'Caregiver Health & Request Monitoring',
      subtitle: 'Real-time patient vitals, hardware diagnostics & communication log',
      patientStatus: 'Patient Status',
      activeAwake: 'Active / Awake',
      communicatingEyes: 'Communicating via Eyes',
      eyeActivity: 'Eye Activity',
      blinksDetected: 'Blinks: {{count}} detected',
      batteryTitle: 'NPG Lite Battery',
      batteryNormal: 'Normal (LiPo 1S ~4.0V)',
      hardwareSignal: 'Hardware Signal',
      modeLabel: 'Mode: {{mode}}',
      feedTitle: 'Live Patient Requests Feed',
      refreshBtn: 'Refresh',
      noRequests: 'No communication requests logged yet today.',
      urgentBadge: 'Urgent',
      justNow: 'Just now',
      attended: 'Attended',
      markAttended: 'Mark Attended',
      nurseCaregiver: 'Nurse / Caregiver',
      footerConsole: 'Locked-In Syndrome Caregiver Monitoring Console',
      footerApi: 'Port 5000 API • WebSocket Live'
    },
    settings: {
      title: 'Caregiver Calibration & Settings',
      subtitle: 'Tuning EOG thresholds, language, voice & hardware links',
      tabs: {
        calibration: 'EOG Calibration',
        dataset: '🧠 AI Dataset (Module 2)',
        speech: 'Voice & Speech',
        hardware: 'Hardware Connection',
        caregiver: 'Caregiver Info'
      },
      calibration: {
        baselineTitle: 'Resting Baseline Calibration',
        baselineDesc: 'Instruct patient to relax ocular muscles and look straight forward for 2 seconds.',
        calibrateBtn: 'Calibrate Resting Baseline',
        relaxCountdown: 'Relax Eyes ({{sec}}s)...',
        startSpeech: 'Keep your eyes completely relaxed for 2 seconds.',
        doneSpeech: 'Baseline calibration completed.',
        doneStatus: 'Eye baseline calibration completed!',
        horizontalTitle: 'Horizontal Eye Sensitivity',
        horizontalDesc: 'Lower = more sensitive to slight left/right glances.',
        blinkTitle: 'Blink Signal Threshold',
        blinkDesc: 'Higher = suppresses subtle twitches, requires firm blink.',
        doubleBlinkTitle: 'Double-Blink Window',
        doubleBlinkDesc: 'Time allowed for 2nd blink to switch sections.',
        tripleBlinkTitle: 'Triple-Blink Window',
        tripleBlinkDesc: 'Time window to trigger item selection.'
      },
      speech: {
        multilingualTitle: 'Global Language & Sarvam AI Voice',
        multilingualDesc: 'Synchronized with the main header selector for UI text and spoken output.',
        sarvamReady: 'Sarvam AI Key Configured',
        sarvamMissing: 'SARVAM_API_KEY Not Set (Fallback Active)',
        refreshStatusTitle: 'Refresh Sarvam AI status',
        missingKeyHintPrefix: 'Add your key to',
        missingKeyHintMiddle: 'as',
        missingKeyHintSuffix: 'and restart the backend to enable live Sarvam translation and neural TTS.',
        activeLanguageLabel: 'Global Application & Voice Language',
        languageSyncNote: 'Changes apply immediately across all pages and spoken messages.',
        useSarvamTitle: 'Use Sarvam Neural TTS',
        useSarvamDesc: 'Speaker: {{speaker}} • Falls back to browser voice if unavailable',
        testerTitle: 'Test Sarvam AI Translation & Voice',
        testerPlaceholder: 'Enter phrase to translate & speak in selected global language...',
        testSpeakBtn: 'Translate & Speak',
        testingBtn: 'Translating...',
        translationLabel: 'Output ({{source}}):',
        audioEngineLabel: 'Audio: {{engine}}',
        sarvamTtsEngine: 'Sarvam Neural TTS',
        browserTtsEngine: 'Browser Speech Fallback',
        fallbackVoiceLabel: 'Browser Fallback Voice (used when Sarvam TTS is off/unavailable)',
        fallbackVoiceHint: 'Does not override the global language above.',
        rateLabel: 'Speech Speed (Rate)',
        pitchLabel: 'Speech Pitch',
        testPronunciationBtn: 'Test Pronunciation',
        testPronunciationPhrase: 'Hello, this is your assistive voice. I will speak for you.'
      },
      hardware: {
        activeStatusTitle: 'Active Connection Status',
        disconnectBtn: 'Disconnect',
        bleTitle: 'Web Bluetooth (BLE)',
        bleDesc: 'Connect wirelessly to Upside Down Labs NPG Lite / ESP32-C6.',
        serialTitle: 'Web Serial (USB-C)',
        serialDesc: 'Connect directly via USB-C cable for ultra-low latency serial feed.',
        scanningBle: 'Scanning for NPG Lite Bluetooth device...',
        connectedBle: 'Connected to NPG Lite via Bluetooth Low Energy!',
        bleError: 'BLE Connection error: {{msg}}',
        openingSerial: 'Opening USB Serial Port...',
        connectedSerial: 'Connected to NPG Lite via USB Serial!',
        serialError: 'Serial Connection error: {{msg}}',
        disconnectedMsg: 'Hardware disconnected. Returned to simulator mode.',
        simMode: 'Simulator Mode'
      },
      caregiver: {
        nameLabel: 'Attending Caregiver Name',
        roomLabel: 'Room / Bed Number',
        contactLabel: 'Emergency Contact Number'
      },
      dataset: {
        title: 'Module 2: 1D CNN Dataset Collector',
        badge: 'Real-Time Staging',
        desc: 'Capture dual-channel EOG voltage windows (CH0: Horizontal, CH1: Vertical), store in MongoDB, and export for training.',
        liveOn: 'Live Capture: ON',
        livePaused: 'Live Capture: PAUSED',
        refreshTitle: 'Refresh Stats',
        sourceLabel: 'Source:',
        windowLabel: 'Window:',
        ch0Legend: 'CH0 (Horizontal)',
        ch1Legend: 'CH1 (Vertical)',
        shortcutsHint: '⌨ Press [Enter] to Save | [Esc] to Discard',
        savingBtn: 'Saving to Database...',
        saveBtn: 'Confirm & Save to Dataset (Enter ↵)',
        discardBtn: 'Discard (Esc)',
        waitingTitle: 'Waiting for Live Eye Gesture...',
        pausedTitle: 'Capture Currently Paused',
        waitingDesc: 'Make an eye movement with your connected NPG Lite board, use keyboard (←, →, 2, 3), or click below to trigger a sample.',
        manualLeft: '← Look Left',
        manualRight: '→ Look Right',
        manualDouble: '👀 Double Blink',
        manualTriple: '👁️ Triple Blink',
        manualRest: '💤 Rest / Baseline',
        distributionTitle: 'Dataset Class Distribution',
        totalSamples: 'Total:',
        samplesWord: 'samples',
        classLeft: 'Look Left',
        classRight: 'Look Right',
        classDouble: 'Double Blink',
        classTriple: 'Triple Blink',
        classRest: 'Rest Baseline',
        exportHint: 'Export format ready for 1D CNN PyTorch/TensorFlow training.',
        exportBtn: 'Export Dataset (.JSON)',
        clearBtn: 'Clear Dataset',
        clearConfirm: 'Are you sure you want to clear all collected samples?',
        recentTitle: 'Recent Captured Samples ({{count}})',
        recently: 'Recently',
        deleteTitle: 'Delete this sample',
        savedToast: 'Sample "{{label}}" saved to dataset!',
        resetToast: 'Dataset reset successfully.',
        exportedToast: 'Dataset exported successfully!'
      },
      footerSynced: 'MongoDB Synced Configuration',
      saveChangesBtn: 'Save Changes',
      savedSettingsMsg: 'Settings successfully saved to database!'
    },
    analytics: {
      title: 'Patient Behaviour & Eye Activity Analytics',
      subtitle: '24h activity graphs, ocular gesture patterns & automated abnormality detection',
      window24h: 'Last 24 Hours',
      window7d: 'Last 7 Days',
      refreshBtn: 'Refresh',
      seedDemoBtn: 'Load 24h Sample Data',
      seedingBtn: 'Loading Sample...',
      seededToast: '24h clinical sample data added to MongoDB!',
      healthScoreTitle: 'Behaviour Health Score',
      statusNormal: 'Normal Baseline',
      statusWarning: 'Watch / Mild Anomaly',
      statusCritical: 'Attention Required',
      totalRequestsTitle: 'Daily Requests',
      urgentSub: '{{count}} Urgent / SOS',
      avgResponseLabel: 'Avg response: {{sec}}s',
      eyeActivityTitle: 'Eye Activity Rate',
      gesturesSub: '{{count}} total eye gestures',
      anomaliesTitle: 'Abnormality Alerts',
      anomaliesNone: 'No anomalies detected',
      anomaliesDetected: '{{count}} flagged patterns',
      dailyPatternTitle: 'Patient Daily Activity Pattern (Hourly)',
      dailyPatternDesc: 'Normal requests vs Urgent/SOS requests & eye navigation activity across hours',
      legendNormal: 'Normal Requests',
      legendUrgent: 'Urgent / SOS',
      legendGestures: 'Eye Gestures',
      peakHourLabel: 'Peak hour: {{hour}}',
      categoryBreakdownTitle: 'Communication Needs Breakdown',
      categoryBreakdownDesc: 'Most frequently requested patient care categories',
      noCategoryData: 'No requests logged in this window yet.',
      eyePatternTitle: 'Eye Blink Rate & Signal Pattern',
      eyePatternDesc: 'Blinks per minute vs normal resting range (10–24 bpm shaded band)',
      normalBlinkBand: 'Normal Range (10–24 bpm)',
      noBlinkData: 'Waiting for telemetry snapshots...',
      gestureSymmetryTitle: 'Eye Gesture Distribution & Gaze Symmetry',
      gestureSymmetryDesc: 'Balance of horizontal saccades (Left vs Right) and intentional blinks',
      leftRightBalance: 'Left / Right Gaze Balance: {{left}}% L • {{right}}% R',
      sessionLiveLabel: 'Live Session: {{left}}L • {{right}}R • {{blinks}} blinks',
      abnormalitySectionTitle: 'Abnormality Detection & Clinical Alerts',
      abnormalitySectionDesc: 'Automated analysis of blink fatigue, gaze bias, urgent clusters & EOG noise',
      allHealthyTitle: 'All Behaviour & Ocular Metrics Within Normal Range',
      allHealthyDesc: 'Blink rate, gaze symmetry, signal quality, and request cadence show no abnormal spikes.',
      severityCritical: 'CRITICAL',
      severityWarning: 'WARNING',
      severityInfo: 'NOTICE',
      categoryNames: {
        food: 'Food',
        water: 'Water',
        toilet: 'Washroom',
        clothing: 'Clothing/Temp',
        comfort: 'Comfort/Bed',
        pain: 'Pain/Medicine',
        family: 'Family',
        sos: 'Emergency SOS',
        keyboard: 'Keyboard',
        custom: 'Custom'
      },
      anomalyDetails: {
        low_blink_rate: {
          title: 'Low Blink Rate (Ocular Fatigue / Staring)',
          advice: 'Patient blink rate dropped below 8 bpm. Check for drowsiness, dry eyes, or fatigue.'
        },
        high_blink_rate: {
          title: 'Elevated Blink Rate (Eye Strain / Irritation)',
          advice: 'Blink rate exceeded 28 bpm. Check ambient lighting, eye irritation, or patient discomfort.'
        },
        signal_degradation: {
          title: 'Poor EOG Electrode Signal Quality',
          advice: 'Multiple poor/disconnected telemetry frames detected. Inspect forehead/temple electrode contact.'
        },
        saccade_asymmetry: {
          title: 'Directional Gaze Asymmetry Detected',
          advice: 'Strong bias toward one horizontal side (>72%). Check screen positioning or unilateral ocular fatigue.'
        },
        gesture_burst: {
          title: 'Rapid Eye Gesture Burst (Artifact / Spasm)',
          advice: 'High gesture frequency (>18/min) may indicate involuntary spasms or electrode noise.'
        },
        urgent_cluster: {
          title: 'Frequent Pain / SOS Request Cluster',
          advice: 'Multiple pain or emergency alerts logged in window. Immediate caregiver bedside check advised.'
        },
        activity_spike: {
          title: 'Unusual Hourly Activity Spike',
          advice: 'Statistical surge in communication frequency compared to patient hourly baseline.'
        },
        eog_amplitude_anomaly: {
          title: 'Abnormal EOG Voltage / RMS Spike',
          advice: 'Captured EOG window exceeded normal microvolt bounds; recalibrate resting baseline if needed.'
        }
      },
      footerNote: 'Real-time MongoDB + Session Telemetry • Automated Anomaly Engine'
    }
  },

  mr: {
    app: {
      title: 'रीव्हॉइस (REVOICE)',
      badge: 'एलआयएस नेत्र सहाय्यक',
      subtitle: 'लॉक्ड-इन सिंड्रोम रुग्णांसाठी स्वायत्त नेत्र-संवाद प्रणाली',
      settingsBtn: 'काळजीवाहक सेटिंग्ज आणि कॅलिब्रेशन',
      settingsBtnShort: 'सेटिंग्ज',
      vitalsBtn: 'आरोग्य तपासणी आणि नोंदी',
      vitalsBtnShort: 'आरोग्य',
      analyticsBtn: 'वर्तन विश्लेषण',
      analyticsBtnShort: 'विश्लेषण',
      languageSelectorTitle: 'जागतिक भाषा निवडा (इंटरफेस आणि आवाज)',
      sections: {
        daily: '१. दैनंदिन संवाद',
        keyboard: '२. कीबोर्ड सहाय्यक',
        games: '३. सुलभ खेळ'
      },
      switchedTo: '{{section}} विभागाकडे वळले',
      eyeSignal: 'नेत्र सिग्नल:',
      readyWaiting: 'तयार (नेत्र हालचालीची प्रतीक्षा)',
      singleBlinksPrefix: '(एकदा डोळे मिचकावणे:',
      singleBlinksSafe: 'सुरक्षितपणे नियंत्रित)',
      simulatorLabel: 'सिम्युलेटर:',
      gestures: {
        LOOK_LEFT: 'डावीकडे पहा',
        LOOK_RIGHT: 'उजवीकडे पहा',
        DOUBLE_BLINK: 'दोनदा मिचकावा',
        TRIPLE_BLINK: 'तीनदा मिचकावा'
      },
      simButtons: {
        lookLeft: 'डावीकडे पहा [←]',
        lookLeftTitle: "डावा बाण किंवा 'A' दाबा",
        lookRight: 'उजवीकडे पहा [→]',
        lookRightTitle: "उजवा बाण किंवा 'D' दाबा",
        doubleBlink: '👁️👁️ दोनदा मिचकावा [2]',
        doubleBlinkTitle: "'2' किंवा 'B' दाबा (विभाग बदलण्यासाठी)",
        tripleBlink: '👁️👁️👁️ तीनदा मिचकावा [3]',
        tripleBlinkTitle: "'3', 'T' किंवा Enter दाबा (निवड करण्यासाठी)"
      }
    },
    daily: {
      breadcrumbRoot: 'दैनंदिन व्यवहार',
      navHint: 'फिरण्यासाठी डावीकडे/उजवीकडे पहा • निवडण्यासाठी तीनदा मिचकावा',
      focusedTripleBlink: 'निवडीसाठी सज्ज (तीनदा मिचकावा)',
      focused: 'लक्ष केंद्रित',
      optionsCount: '{{count}} पर्याय',
      backLabel: '⬅️ परत जा / मागे',
      backSpeech: 'मुख्य मेनूकडे परत जात आहे.',
      menuOpened: '{{label}} मेनू उघडला आहे.',
      requestSentPrefix: 'विनंती पाठवली: "{{label}}"',
      sosBanner: 'आपत्कालीन एसओएस संदेश काळजीवाहकाकडे पाठवला आहे!',
      sosSpeech: 'आणीबाणी! रुग्णाच्या बेडजवळ तात्काळ मदतीची गरज आहे!',
      sosLabel: 'आपत्कालीन मदत (SOS)',
      fallbackWarning: 'सर्वम आवाज उपलब्ध नाही; ब्राउझरचा आवाज वापरला आहे.',
      categories: {
        food: { label: 'अन्न / जेवण', speech: 'मला काहीतरी खायला हवे आहे.' },
        water: { label: 'पाणी / पेय', speech: 'मला तहान लागली आहे, कृपया पाणी द्या.' },
        toilet: { label: 'स्वच्छतागृह / टॉयलेट', speech: 'मला तातडीने स्वच्छतागृह किंवा बेडपॅन वापरायचे आहे.' },
        clothing: { label: 'कपडे आणि तापमान', speech: 'मला माझे कपडे किंवा खोलीचे तापमान बदलायचे आहे.' },
        comfort: { label: 'स्थिती आणि आराम', speech: 'मला माझी झोपण्याची किंवा बसण्याची स्थिती बदलायची आहे.' },
        pain: { label: 'वेदना आणि औषधे', speech: 'मला वेदना होत आहेत किंवा औषधाची गरज आहे.' },
        family: { label: 'कुटुंब आणि संवाद', speech: 'मला माझ्या कुटुंबाशी संवाद साधायचा आहे.' },
        sos: { label: 'आपत्कालीन मदत (SOS)', speech: 'आणीबाणी! मला आत्ता ताबडतोब मदतीची गरज आहे!' }
      },
      subItems: {
        f_meal: { label: 'मुख्य जेवण / भात', speech: 'मला माझे नियमित जेवण खायचे आहे.' },
        f_soup: { label: 'गरम सूप', speech: 'कृपया मला थोडे गरम सूप द्या.' },
        f_soft: { label: 'मऊ अन्न / पेज', speech: 'मला मऊ अन्न किंवा पेज हवी आहे.' },
        f_fruit: { label: 'ताजी फळे', speech: 'मला काही ताजी फळे खायची आहेत.' },
        f_snack: { label: 'नाश्ता / बिस्कीट', speech: 'मला हलका नाश्ता किंवा बिस्कीट मिळेल का?' },
        w_sip: { label: 'घोटभर पाणी', speech: 'कृपया मला स्ट्रॉने घोटभर पाणी द्या.' },
        w_warm: { label: 'कोमट पाणी', speech: 'कृपया मला कोमट पाणी द्या.' },
        w_cold: { label: 'थंड पाणी', speech: 'कृपया मला थंड ताजे पाणी द्या.' },
        w_juice: { label: 'ताज्या फळांचा रस', speech: 'मला ताज्या फळांचा रस हवा आहे.' },
        w_mouth: { label: 'ओठ ओले करा', speech: 'माझे तोंड आणि ओठ कोरडे पडले आहेत, कृपया ते ओले करा.' },
        t_urgent: { label: 'तातडीचे स्वच्छतागृह', speech: 'मला आत्ताच स्वच्छतागृहात जायचे आहे, तातडीचे आहे.' },
        t_bedpan: { label: 'बेडपॅन हवा आहे', speech: 'कृपया बेडपॅन आणा.' },
        t_wash: { label: 'हात / चेहरा धुणे', speech: 'कृपया माझे हात आणि चेहरा धुण्यास मदत करा.' },
        t_clean: { label: 'स्पंज / स्वच्छता', speech: 'मला स्वच्छता किंवा स्पंज बाथची गरज आहे.' },
        c_cold: { label: 'थंडी वाजते / पांघरूण', speech: 'मला थंडी वाजत आहे. कृपया माझ्या अंगावर पांघरूण घाला.' },
        c_hot: { label: 'गरम होते / पंखा', speech: 'मला गरम होत आहे. कृपया पंखा किंवा एसी सुरू करा.' },
        c_change: { label: 'कपडे बदला', speech: 'माझे कपडे अस्वस्थ वाटत आहेत, कृपया ते बदला.' },
        c_adjust: { label: 'कपडे नीट करा', speech: 'कृपया माझा शर्ट आणि बेडशीट नीट करा.' },
        p_turn_l: { label: 'डाव्या कुशीवर वळवा', speech: 'कृपया मला हळूवारपणे डाव्या बाजूला वळवा.' },
        p_turn_r: { label: 'उजव्या कुशीवर वळवा', speech: 'कृपया मला हळूवारपणे उजव्या बाजूला वळवा.' },
        p_sit: { label: 'डोके उंच करा / बसा', speech: 'कृपया बेड थोडा वर करा जेणेकरून मी बसू शकेन.' },
        p_flat: { label: 'सपाट झोपवा', speech: 'कृपया बेड खाली करा जेणेकरून मी सरळ झोपू शकेन.' },
        p_pillow: { label: 'उशी नीट करा', speech: 'माझी उशी अस्वस्थ आहे, कृपया ती नीट ठेवा.' },
        m_head: { label: 'डोकेदुखी', speech: 'माझे डोके खूप दुखत आहे.' },
        m_chest: { label: 'छाती / श्वासोच्छ्वास', speech: 'मला छातीत किंवा श्वास घेण्यास त्रास होत आहे.' },
        m_back: { label: 'पाठ / अंगदुखी', speech: 'माझी पाठ आणि अंग खूप दुखत आहे.' },
        m_med: { label: 'औषधाची वेळ', speech: 'माझ्या नियमित औषधाची वेळ झाली आहे का?' },
        m_doctor: { label: 'डॉक्टर / नर्सला बोलवा', speech: 'कृपया नर्स किंवा डॉक्टरांना बोलवा.' },
        s_talk: { label: 'कृपया जवळ बसा आणि बोला', speech: 'कृपया माझ्याजवळ बसा आणि बोला, मला तुमची सोबत आवडते.' },
        s_hand: { label: 'माझा हात धरा', speech: 'कृपया माझा हात हातात घ्या.' },
        s_yes: { label: 'होय / सहमत', speech: 'होय, मी सहमत आहे.' },
        s_no: { label: 'नाही / असहमत', speech: 'नाही, मला ते नको आहे किंवा मी असहमत आहे.' },
        s_thanks: { label: 'खूप खूप धन्यवाद', speech: 'माझी काळजी घेतल्याबद्दल तुमचे खूप खूप आभार.' },
        s_love: { label: 'माझे तुमच्यावर प्रेम आहे', speech: 'माझे तुमच्यावर खूप प्रेम आहे.' },
        sos_urgent: { label: '🚨 तातडीने नर्स बोलवा', speech: 'आणीबाणी! काळजीवाहक, कृपया ताबडतोब बेडजवळ या!' },
        sos_choke: { label: 'घसा अडकला / सक्शन', speech: 'मला घसा साफ करण्यासाठी सक्शन किंवा मदतीची गरज आहे!' }
      }
    },
    keyboard: {
      displayTitle: 'नेत्र-टायपिंग संदेश पडदा',
      translateBtn: '{{lang}} मध्ये भाषांतर करा',
      translating: 'भाषांतर होत आहे...',
      charactersCount: '{{count}} अक्षरे',
      placeholder: 'अक्षरे निवडण्यासाठी डावीकडे/उजवीकडे पहा • टाईप करण्यासाठी तीनदा मिचकावा...',
      translatedLabel: '{{lang}}:',
      suggestionsLabel: 'सूचना:',
      keyBadge: 'की',
      quickPhrasesTitle: 'जलद रुग्ण वाक्ये (त्वरित बोलण्यासाठी क्लिक करा किंवा निवडा):',
      typeFirstPrompt: 'कृपया आधी काहीतरी टाईप करा.',
      spokenPrefix: 'बोलले: "{{text}}"',
      eyeTypedLabel: 'नेत्र-टाईप केलेला संदेश',
      translationFailedNote: 'भाषांतर उपलब्ध नाही ({{reason}}). मूळ मजकूर वाचला.',
      utilityKeys: {
        SPACE: '␣ जागा',
        DEL: '⌫ पुसा',
        CLEAR: '🗑️ सर्व पुसा',
        SPEAK: '🗣️ बोला'
      },
      quickPhrases: [
        'माझे तुमच्यावर प्रेम आहे',
        'माझी काळजी घेतल्याबद्दल धन्यवाद',
        'कृपया माझी उशी नीट करा',
        'मला थकवा आला आहे, झोपायचे आहे',
        'आपण खिडकी उघडू शकतो का?',
        'आत्ता किती वाजले आहेत?'
      ]
    },
    games: {
      exitGame: 'खेळातून बाहेर पडा',
      headerMenu: 'बौद्धिक आणि नेत्र-हालचाल खेळ',
      headerPong: 'नेत्र-पॉन्ग आव्हान',
      headerMemory: 'कार्ड मेमरी जुळवा',
      headerRunner: 'रिफ्लेक्स लेन पायलट',
      controlsBadge: 'नेत्र हालचाली (डावे / उजवे) आणि मिचकावण्याद्वारे नियंत्रित',
      startingPong: 'नेत्र पॉन्ग खेळ सुरू होत आहे.',
      startingMemory: 'कार्ड मेमरी खेळ सुरू होत आहे.',
      startingRunner: 'लेन पायलट खेळ सुरू होत आहे.',
      pongTitle: 'नेत्र पॉन्ग',
      pongDesc: 'चेंडू अडवण्यासाठी डोळ्यांच्या नजरेने पॅडल डावीकडे आणि उजवीकडे हलवा!',
      pongBadge: 'पॅडल हलवण्यासाठी डावीकडे / उजवीकडे पहा',
      memoryTitle: 'मेमरी मॅच',
      memoryDesc: 'डावीकडे/उजवीकडे पाहून कार्ड निवडा आणि जोड्या जुळवण्यासाठी तीनदा मिचकावा!',
      memoryBadge: 'डावे / उजवे + तीनदा मिचकावा',
      runnerTitle: 'लेन पायलट',
      runnerDesc: 'डाव्या आणि उजव्या नेत्र हालचालींनी ३ लेनमध्ये अंतराळयान चालवा आणि तारे गोळा करा!',
      runnerBadge: 'वेगवान नेत्र प्रतिसाद',
      scoreLabel: 'गुण: {{score}}',
      bestLabel: 'सर्वोत्तम: {{score}}',
      gameOver: 'खेळ समाप्त!',
      finalScore: 'अंतिम गुण: {{score}}',
      playAgain: 'पुन्हा खेळा',
      pongHint: '👀 पॅडल हलवण्यासाठी डावीकडे / उजवीकडे पहा.',
      pairsFound: 'जुळलेल्या जोड्या: {{found}} / 4',
      resetBtn: 'रीसेट करा',
      memoryHint: '👀 कार्डवर जाण्यासाठी डावीकडे/उजवीकडे पहा • उलटण्यासाठी तीनदा मिचकावा.',
      memoryAllMatched: 'अभिनंदन! तुम्ही सर्व जोड्या जुळवल्या आहेत!',
      memoryMatchFound: 'जोडी सापडली!',
      laneHint: 'लेन बदलण्यासाठी डावीकडे/उजवीकडे पहा'
    },
    health: {
      title: 'काळजीवाहक आरोग्य आणि विनंती देखरेख',
      subtitle: 'रिअल-टाइम रुग्ण स्थिती, हार्डवेअर तपासणी आणि संवाद नोंद',
      patientStatus: 'रुग्णाची स्थिती',
      activeAwake: 'सक्रिय / जागे',
      communicatingEyes: 'डोळ्यांद्वारे संवाद सुरू',
      eyeActivity: 'नेत्र हालचाली',
      blinksDetected: 'मिचकावणे: {{count}} नोंदवले',
      batteryTitle: 'एनपीजी लाईट बॅटरी',
      batteryNormal: 'सामान्य (LiPo 1S ~4.0V)',
      hardwareSignal: 'हार्डवेअर सिग्नल',
      modeLabel: 'पद्धत: {{mode}}',
      feedTitle: 'थेट रुग्ण विनंती यादी',
      refreshBtn: 'ताजे करा',
      noRequests: 'आज अद्याप कोणतीही संवाद विनंती नोंदवलेली नाही.',
      urgentBadge: 'तातडीचे',
      justNow: 'आत्ताच',
      attended: 'पूर्ण झाले',
      markAttended: 'पूर्ण म्हणून नोंदवा',
      nurseCaregiver: 'परिचारिका / काळजीवाहक',
      footerConsole: 'लॉक्ड-इन सिंड्रोम काळजीवाहक देखरेख केंद्र',
      footerApi: 'पोर्ट 5000 एपीआय • थेट वेबसॉकेट'
    },
    settings: {
      title: 'काळजीवाहक कॅलिब्रेशन आणि सेटिंग्ज',
      subtitle: 'EOG मर्यादा, भाषा, आवाज आणि हार्डवेअर जोडणी व्यवस्थापित करा',
      tabs: {
        calibration: 'EOG कॅलिब्रेशन',
        dataset: '🧠 एआय डेटासेट (विभाग २)',
        speech: 'आवाज आणि भाषा',
        hardware: 'हार्डवेअर जोडणी',
        caregiver: 'काळजीवाहक माहिती'
      },
      calibration: {
        baselineTitle: 'विश्रांती बेसलाइन कॅलिब्रेशन',
        baselineDesc: 'रुग्णाला डोळ्यांचे स्नायू सैल सोडून २ सेकंद सरळ समोर पाहण्यास सांगा.',
        calibrateBtn: 'बेसलाइन कॅलिब्रेट करा',
        relaxCountdown: 'डोळे शांत ठेवा ({{sec}}से)...',
        startSpeech: 'कृपया २ सेकंद तुमचे डोळे पूर्णपणे शांत ठेवा.',
        doneSpeech: 'बेसलाइन कॅलिब्रेशन पूर्ण झाले आहे.',
        doneStatus: 'नेत्र बेसलाइन कॅलिब्रेशन पूर्ण झाले!',
        horizontalTitle: 'आडवी नेत्र संवेदनशीलता',
        horizontalDesc: 'कमी मूल्य = हलक्या डाव्या/उजव्या हालचालींना अधिक संवेदनशील.',
        blinkTitle: 'मिचकावणे सिग्नल मर्यादा',
        blinkDesc: 'जास्त मूल्य = हलके फडफडणे टाळते, ठाम मिचकावणे आवश्यक.',
        doubleBlinkTitle: 'दोनदा मिचकावणे कालावधी',
        doubleBlinkDesc: 'विभाग बदलण्यासाठी दुसऱ्या मिचकावण्याची वेळ मर्यादा.',
        tripleBlinkTitle: 'तीनदा मिचकावणे कालावधी',
        tripleBlinkDesc: 'पर्याय निवडण्यासाठी लागणारा वेळ कालावधी.'
      },
      speech: {
        multilingualTitle: 'जागतिक भाषा आणि सर्वम एआय आवाज',
        multilingualDesc: 'मुख्य शीर्षक पट्टीतील भाषा निवडीशी जोडलेले — संपूर्ण वेबपेज आणि आवाजासाठी.',
        sarvamReady: 'सर्वम एआय की सक्रिय आहे',
        sarvamMissing: 'SARVAM_API_KEY सेट नाही (ब्राउझर आवाज सक्रिय)',
        refreshStatusTitle: 'सर्वम एआय स्थिती तपासा',
        missingKeyHintPrefix: 'तुमची की येथे जोडा:',
        missingKeyHintMiddle: 'असे लिहून',
        missingKeyHintSuffix: 'आणि सर्वम भाषांतर व न्यूरल TTS सुरू करण्यासाठी बॅकएंड रीस्टार्ट करा.',
        activeLanguageLabel: 'जागतिक अ‍ॅप आणि आवाज भाषा',
        languageSyncNote: 'येथे बदल केल्यास संपूर्ण अ‍ॅप आणि सर्व संवादातील भाषा त्वरित बदलते.',
        useSarvamTitle: 'सर्वम न्यूरल TTS वापरा',
        useSarvamDesc: 'स्पीकर: {{speaker}} • उपलब्ध नसल्यास ब्राउझर आवाज वापरला जाईल',
        testerTitle: 'सर्वम एआय भाषांतर आणि आवाज चाचणी',
        testerPlaceholder: 'निवडलेल्या जागतिक भाषेत भाषांतर आणि बोलण्यासाठी वाक्य लिहा...',
        testSpeakBtn: 'भाषांतर करा आणि बोला',
        testingBtn: 'भाषांतर सुरू आहे...',
        translationLabel: 'आउटपुट ({{source}}):',
        audioEngineLabel: 'ऑडिओ: {{engine}}',
        sarvamTtsEngine: 'सर्वम न्यूरल TTS',
        browserTtsEngine: 'ब्राउझर आवाज पर्याय',
        fallbackVoiceLabel: 'ब्राउझर पर्यायी आवाज (सर्वम TTS बंद/अनुपलब्ध असताना)',
        fallbackVoiceHint: 'यामुळे वरील जागतिक भाषा बदलत नाही.',
        rateLabel: 'बोलण्याचा वेग (Rate)',
        pitchLabel: 'आवाजाची पट्टी (Pitch)',
        testPronunciationBtn: 'उच्चारण तपासा',
        testPronunciationPhrase: 'नमस्कार, मी तुमचा सहाय्यक आवाज आहे. मी तुमच्यासाठी बोलेन.'
      },
      hardware: {
        activeStatusTitle: 'सक्रिय जोडणी स्थिती',
        disconnectBtn: 'जोडणी तोडा',
        bleTitle: 'वेब ब्लूटूथ (BLE)',
        bleDesc: 'Upside Down Labs NPG Lite / ESP32-C6 शी वायरलेस जोडणी करा.',
        serialTitle: 'वेब सिरीयल (USB-C)',
        serialDesc: 'कमी विलंबाच्या सिरीयल डेटासाठी थेट USB-C केबलने जोडा.',
        scanningBle: 'NPG Lite ब्लूटूथ डिव्हाइस शोधत आहे...',
        connectedBle: 'ब्लूटूथद्वारे NPG Lite शी जोडले गेले!',
        bleError: 'BLE जोडणी त्रुटी: {{msg}}',
        openingSerial: 'USB सिरीयल पोर्ट उघडत आहे...',
        connectedSerial: 'USB सिरीयलद्वारे NPG Lite शी जोडले गेले!',
        serialError: 'सिरीयल जोडणी त्रुटी: {{msg}}',
        disconnectedMsg: 'हार्डवेअर जोडणी तोडली. सिम्युलेटर मोडवर परतले.',
        simMode: 'सिम्युलेटर मोड'
      },
      caregiver: {
        nameLabel: 'काळजीवाहकाचे नाव',
        roomLabel: 'खोली / बेड क्रमांक',
        contactLabel: 'आपत्कालीन संपर्क क्रमांक'
      },
      dataset: {
        title: 'विभाग २: 1D CNN डेटासेट संकलन',
        badge: 'थेट संकलन',
        desc: 'दुहेरी-चॅनेल EOG व्होल्टेज विंडो (CH0: आडवे, CH1: उभे) कॅप्चर करा, MongoDB मध्ये जतन करा आणि प्रशिक्षणासाठी निर्यात करा.',
        liveOn: 'थेट संकलन: सुरू',
        livePaused: 'थेट संकलन: थांबवले',
        refreshTitle: 'आकडेवारी ताजी करा',
        sourceLabel: 'स्रोत:',
        windowLabel: 'विंडो:',
        ch0Legend: 'CH0 (आडवे)',
        ch1Legend: 'CH1 (उभे)',
        shortcutsHint: '⌨ जतन करण्यासाठी [Enter] | रद्द करण्यासाठी [Esc] दाबा',
        savingBtn: 'डेटाबेसमध्ये जतन करत आहे...',
        saveBtn: 'निश्चित करा आणि डेटासेटमध्ये जतन करा (Enter ↵)',
        discardBtn: 'रद्द करा (Esc)',
        waitingTitle: 'थेट नेत्र हालचालीची प्रतीक्षा...',
        pausedTitle: 'संकलन सध्या थांबवले आहे',
        waitingDesc: 'जोडलेल्या NPG Lite बोर्डद्वारे डोळ्यांची हालचाल करा, कीबोर्ड (←, →, 2, 3) वापरा किंवा नमुना घेण्यासाठी खाली क्लिक करा.',
        manualLeft: '← डावीकडे पहा',
        manualRight: '→ उजवीकडे पहा',
        manualDouble: '👀 दोनदा मिचकावा',
        manualTriple: '👁️ तीनदा मिचकावा',
        manualRest: '💤 विश्रांती / बेसलाइन',
        distributionTitle: 'डेटासेट वर्ग वितरण',
        totalSamples: 'एकूण:',
        samplesWord: 'नमुने',
        classLeft: 'डावीकडे पहा',
        classRight: 'उजवीकडे पहा',
        classDouble: 'दोनदा मिचकावा',
        classTriple: 'तीनदा मिचकावा',
        classRest: 'विश्रांती बेसलाइन',
        exportHint: '1D CNN PyTorch/TensorFlow प्रशिक्षणासाठी निर्यात स्वरूप तयार आहे.',
        exportBtn: 'डेटासेट निर्यात करा (.JSON)',
        clearBtn: 'डेटासेट साफ करा',
        clearConfirm: 'तुम्हाला खात्री आहे की सर्व गोळा केलेले नमुने हटवायचे आहेत?',
        recentTitle: 'अलीकडे घेतलेले नमुने ({{count}})',
        recently: 'अलीकडे',
        deleteTitle: 'हा नमुना हटवा',
        savedToast: '"{{label}}" नमुना डेटासेटमध्ये जतन झाला!',
        resetToast: 'डेटासेट यशस्वीरित्या रीसेट केला.',
        exportedToast: 'डेटासेट यशस्वीरित्या निर्यात झाला!'
      },
      footerSynced: 'MongoDB सह समक्रमित सेटिंग्ज',
      saveChangesBtn: 'बदल जतन करा',
      savedSettingsMsg: 'सेटिंग्ज डेटाबेसमध्ये यशस्वीरित्या जतन झाल्या!'
    },
    analytics: {
      title: 'रुग्ण वर्तन आणि नेत्र हालचाल विश्लेषण',
      subtitle: '२४ तासांचे दैनंदिन आलेख, नेत्र हालचाल नमुने आणि स्वयंचलित विकृती ओळख',
      window24h: 'मागील २४ तास',
      window7d: 'मागील ७ दिवस',
      refreshBtn: 'ताजे करा',
      seedDemoBtn: '२४ तासांचा नमुना डेटा भरा',
      seedingBtn: 'डेटा भरत आहे...',
      seededToast: '२४ तासांचा नमुना डेटा डेटाबेसमध्ये जोडला!',
      healthScoreTitle: 'वर्तन आरोग्य गुण',
      statusNormal: 'सामान्य स्थिती',
      statusWarning: 'लक्ष देणे आवश्यक',
      statusCritical: 'तातडीचे लक्ष आवश्यक',
      totalRequestsTitle: 'दैनंदिन विनंत्या',
      urgentSub: '{{count}} तातडीचे / SOS',
      avgResponseLabel: 'सरासरी प्रतिसाद: {{sec}}से',
      eyeActivityTitle: 'नेत्र हालचाल दर',
      gesturesSub: 'एकूण {{count}} नेत्र संकेत',
      anomaliesTitle: 'विकृती सूचना',
      anomaliesNone: 'कोणतीही विकृती आढळली नाही',
      anomaliesDetected: '{{count}} असामान्य नमुने',
      dailyPatternTitle: 'रुग्णाची दैनंदिन हालचाल (तासानुसार)',
      dailyPatternDesc: 'तासानुसार सामान्य विनंत्या, तातडीच्या/SOS विनंत्या आणि नेत्र हालचाली',
      legendNormal: 'सामान्य विनंत्या',
      legendUrgent: 'तातडीचे / SOS',
      legendGestures: 'नेत्र संकेत',
      peakHourLabel: 'सर्वाधिक सक्रिय तास: {{hour}}',
      categoryBreakdownTitle: 'संवाद गरजांचे वर्गीकरण',
      categoryBreakdownDesc: 'सर्वाधिक मागितलेल्या रुग्ण सेवेच्या श्रेणी',
      noCategoryData: 'या कालावधीत अद्याप कोणतीही विनंती नोंदवलेली नाही.',
      eyePatternTitle: 'डोळे मिचकावण्याचा दर आणि सिग्नल नमुना',
      eyePatternDesc: 'प्रति मिनिट मिचकावणे आणि सामान्य मर्यादा (१०–२४ bpm पट्टा)',
      normalBlinkBand: 'सामान्य मर्यादा (10–24 bpm)',
      noBlinkData: 'टेलिमेट्री नोंदींची प्रतीक्षा...',
      gestureSymmetryTitle: 'नेत्र संकेत वितरण आणि समतोल',
      gestureSymmetryDesc: 'डाव्या आणि उजव्या नजरेतील समतोल व मिचकावण्याची संख्या',
      leftRightBalance: 'डावे / उजवे संतुलन: {{left}}% डावे • {{right}}% उजवे',
      sessionLiveLabel: 'थेट सत्र: {{left}} डावे • {{right}} उजवे • {{blinks}} मिचकावणे',
      abnormalitySectionTitle: 'विकृती ओळख आणि वैद्यकीय सूचना',
      abnormalitySectionDesc: 'डोळ्यांचा थकवा, एकांगी नजर, वेदना विनंत्यांचा वेग आणि EOG सिग्नल तंतोतंत तपासणी',
      allHealthyTitle: 'सर्व वर्तन आणि नेत्र निर्देशांक सामान्य मर्यादेत आहेत',
      allHealthyDesc: 'मिचकावण्याचा दर, नजर समतोल, सिग्नल गुणवत्ता आणि विनंत्यांचा वेग सामान्य आहे.',
      severityCritical: 'गंभीर',
      severityWarning: 'चेतावणी',
      severityInfo: 'सूचना',
      categoryNames: {
        food: 'अन्न',
        water: 'पाणी',
        toilet: 'स्वच्छतागृह',
        clothing: 'कपडे/तापमान',
        comfort: 'आराम/बेड',
        pain: 'वेदना/औषध',
        family: 'कुटुंब',
        sos: 'आपत्कालीन SOS',
        keyboard: 'कीबोर्ड',
        custom: 'इतर'
      },
      anomalyDetails: {
        low_blink_rate: {
          title: 'कमी मिचकावणे दर (डोळ्यांचा थकवा)',
          advice: 'मिचकावणे दर ८ bpm पेक्षा कमी झाला आहे. सुस्ती, डोळे कोरडे पडणे किंवा थकवा तपासा.'
        },
        high_blink_rate: {
          title: 'वाढलेला मिचकावणे दर (डोळ्यांवर ताण)',
          advice: 'मिचकावणे दर २८ bpm पेक्षा जास्त आहे. प्रकाश, डोळ्यांची जळजळ किंवा अस्वस्थता तपासा.'
        },
        signal_degradation: {
          title: 'कमकुवत EOG इलेक्ट्रोड सिग्नल गुणवत्ता',
          advice: 'अनेक सिग्नल नोंदी कमकुवत आहेत. कपाळावरील/कानाजवळील इलेक्ट्रोड संपर्क तपासा.'
        },
        saccade_asymmetry: {
          title: 'एकांगी नेत्र हालचाल असमानता',
          advice: 'एकाच बाजूला (>७२%) अधिक नजर आढळली. स्क्रीनची जागा किंवा डोळ्यांचा थकवा तपासा.'
        },
        gesture_burst: {
          title: 'जलद नेत्र संकेतांचा उद्रेक (सिग्नल अडथळा)',
          advice: 'प्रति मिनिट १८ पेक्षा जास्त संकेत — अनैच्छिक झटके किंवा इलेक्ट्रोड गोंगाट असू शकतो.'
        },
        urgent_cluster: {
          title: 'वारंवार वेदना / SOS विनंत्यांचा समूह',
          advice: 'कमी वेळात अनेक वेदना किंवा आपत्कालीन सूचना आल्या आहेत. तात्काळ रुग्णाची तपासणी करा.'
        },
        activity_spike: {
          title: 'तासानुसार असामान्य वाढलेली सक्रियता',
          advice: 'नेहमीच्या दैनंदिन सरासरीपेक्षा या तासात संवाद विनंत्यांमध्ये लक्षणीय वाढ झाली आहे.'
        },
        eog_amplitude_anomaly: {
          title: 'असामान्य EOG व्होल्टेज / RMS वाढ',
          advice: 'नोंदवलेला EOG सिग्नल सामान्य मर्यादेबाहेर गेला आहे; गरज असल्यास पुन्हा कॅलिब्रेट करा.'
        }
      },
      footerNote: 'थेट MongoDB + सत्र टेलिमेट्री • स्वयंचलित विकृती ओळख प्रणाली'
    }
  },

  hi: {
    app: {
      title: 'रीवॉइस (REVOICE)',
      badge: 'एलआईएस नेत्र सहायक',
      subtitle: 'लॉक्ड-इन सिंड्रोम रोगियों के लिए स्वायत्त नेत्र-संवाद प्रणाली',
      settingsBtn: 'देखभाल सेटिंग्स और कैलिब्रेशन',
      settingsBtnShort: 'सेटिंग्स',
      vitalsBtn: 'स्वास्थ्य निगरानी और संकेत',
      vitalsBtnShort: 'स्वास्थ्य',
      analyticsBtn: 'व्यवहार विश्लेषण',
      analyticsBtnShort: 'विश्लेषण',
      languageSelectorTitle: 'वैश्विक भाषा चुनें (इंटरफ़ेस और आवाज़)',
      sections: {
        daily: '१. दैनिक संवाद',
        keyboard: '२. कीबोर्ड सहायक',
        games: '३. सुलभ खेल'
      },
      switchedTo: '{{section}} अनुभाग पर गए',
      eyeSignal: 'नेत्र संकेत:',
      readyWaiting: 'तैयार (नेत्र संकेत की प्रतीक्षा)',
      singleBlinksPrefix: '(एक बार पलक झपकना:',
      singleBlinksSafe: 'सुरक्षित रूप से नियंत्रित)',
      simulatorLabel: 'सिम्युलेटर:',
      gestures: {
        LOOK_LEFT: 'बाएँ देखें',
        LOOK_RIGHT: 'दाएँ देखें',
        DOUBLE_BLINK: 'दो बार झपकी',
        TRIPLE_BLINK: 'तीन बार झपकी'
      },
      simButtons: {
        lookLeft: 'बाएँ देखें [←]',
        lookLeftTitle: "बायाँ तीर या 'A' दबाएँ",
        lookRight: 'दाएँ देखें [→]',
        lookRightTitle: "दायाँ तीर या 'D' दबाएँ",
        doubleBlink: '👁️👁️ दो बार झपकी [2]',
        doubleBlinkTitle: "'2' या 'B' दबाएँ (अनुभाग बदलने के लिए)",
        tripleBlink: '👁️👁️👁️ तीन बार झपकी [3]',
        tripleBlinkTitle: "'3', 'T' या Enter दबाएँ (चयन करने के लिए)"
      }
    },
    daily: {
      breadcrumbRoot: 'दैनिक गतिविधियाँ',
      navHint: 'घूमने के लिए बाएँ/दाएँ देखें • चुनने के लिए तीन बार पलक झपकाएँ',
      focusedTripleBlink: 'चयन के लिए तैयार (तीन बार झपकी)',
      focused: 'केंद्रित',
      optionsCount: '{{count}} विकल्प',
      backLabel: '⬅️ वापस जाएँ / पीछे',
      backSpeech: 'मुख्य मेनू पर वापस जा रहे हैं।',
      menuOpened: '{{label}} मेनू खुल गया है।',
      requestSentPrefix: 'अनुरोध भेजा गया: "{{label}}"',
      sosBanner: 'आपातकालीन एसओएस संदेश देखभालकर्ता को भेजा गया है!',
      sosSpeech: 'आपातकाल! रोगी के बिस्तर पर तुरंत सहायता की आवश्यकता है!',
      sosLabel: 'आपातकालीन मदद (SOS)',
      fallbackWarning: 'सर्वम आवाज़ उपलब्ध नहीं है; ब्राउज़र की आवाज़ का उपयोग किया गया।',
      categories: {
        food: { label: 'भोजन / खाना', speech: 'मुझे कुछ खाने के लिए चाहिए।' },
        water: { label: 'पानी / पेय', speech: 'मुझे प्यास लगी है, कृपया पानी दें।' },
        toilet: { label: 'शौचालय / वॉशरूम', speech: 'मुझे तुरंत वॉशरूम या बेडपैन का उपयोग करना है।' },
        clothing: { label: 'कपड़े और तापमान', speech: 'मुझे अपने कपड़े या कमरे का तापमान बदलना है।' },
        comfort: { label: 'स्थिति और आराम', speech: 'मुझे अपनी लेटने या बैठने की स्थिति बदलनी है।' },
        pain: { label: 'दर्द और दवा', speech: 'मुझे दर्द हो रहा है या दवा की आवश्यकता है।' },
        family: { label: 'परिवार और संवाद', speech: 'मैं अपने परिवार से बात करना चाहता हूँ।' },
        sos: { label: 'आपातकालीन मदद (SOS)', speech: 'आपातकाल! मुझे अभी तुरंत मदद की ज़रूरत है!' }
      },
      subItems: {
        f_meal: { label: 'मुख्य भोजन / चावल', speech: 'मैं अपना नियमित भोजन खाना चाहता हूँ।' },
        f_soup: { label: 'गर्म सूप', speech: 'कृपया मुझे थोड़ा गर्म सूप दें।' },
        f_soft: { label: 'नरम भोजन / दलिया', speech: 'मुझे नरम भोजन या दलिया चाहिए।' },
        f_fruit: { label: 'ताज़े फल', speech: 'मैं कुछ ताज़े फल खाना चाहता हूँ।' },
        f_snack: { label: 'नाश्ता / बिस्कुट', speech: 'क्या मुझे हल्का नाश्ता या बिस्कुट मिल सकता है?' },
        w_sip: { label: 'एक घूँट पानी', speech: 'कृपया मुझे स्ट्रॉ से एक घूँट पानी दें।' },
        w_warm: { label: 'गुनगुना पानी', speech: 'कृपया मुझे गुनगुना पानी दें।' },
        w_cold: { label: 'ठंडा पानी', speech: 'कृपया मुझे ठंडा ताज़ा पानी दें।' },
        w_juice: { label: 'ताज़ा जूस', speech: 'मुझे ताज़े फलों का जूस चाहिए।' },
        w_mouth: { label: 'होंठ गीले करें', speech: 'मेरा मुँह और होंठ सूख रहे हैं, कृपया उन्हें गीला करें।' },
        t_urgent: { label: 'तुरंत वॉशरूम', speech: 'मुझे अभी वॉशरूम जाना है, यह अत्यावश्यक है।' },
        t_bedpan: { label: 'बेडपैन चाहिए', speech: 'कृपया बेडपैन ले आएँ।' },
        t_wash: { label: 'हाथ / चेहरा धोना', speech: 'कृपया मेरे हाथ और चेहरा धोने में मदद करें।' },
        t_clean: { label: 'स्पंज / सफाई', speech: 'मुझे सफाई या स्पंज बाथ की आवश्यकता है।' },
        c_cold: { label: 'ठंड लग रही है / कंबल', speech: 'मुझे ठंड लग रही है। कृपया मुझे कंबल ओढ़ा दें।' },
        c_hot: { label: 'गर्मी लग रही है / पंखा', speech: 'मुझे गर्मी लग रही है। कृपया पंखा या एसी चालू करें।' },
        c_change: { label: 'कपड़े बदलें', speech: 'मेरे कपड़े असहज लग रहे हैं, कृपया इन्हें बदल दें।' },
        c_adjust: { label: 'कपड़े ठीक करें', speech: 'कृपया मेरी कमीज़ और चादर सीधी कर दें।' },
        p_turn_l: { label: 'बाएँ करवट लें', speech: 'कृपया मुझे धीरे से बाईं ओर करवट दिलाएँ।' },
        p_turn_r: { label: 'दाएँ करवट लें', speech: 'कृपया मुझे धीरे से दाईं ओर करवट दिलाएँ।' },
        p_sit: { label: 'सिर ऊपर उठाएँ / बैठें', speech: 'कृपया बिस्तर ऊपर करें ताकि मैं बैठ सकूँ।' },
        p_flat: { label: 'सीधा लिटाएँ', speech: 'कृपया बिस्तर नीचे करें ताकि मैं सीधा लेट सकूँ।' },
        p_pillow: { label: 'तकिया ठीक करें', speech: 'मेरा तकिया असहज है, कृपया इसे ठीक से लगा दें।' },
        m_head: { label: 'सिरदर्द', speech: 'मेरे सिर में बहुत दर्द हो रहा है।' },
        m_chest: { label: 'सीने / साँस की तकलीफ़', speech: 'मुझे सीने या साँस लेने में तकलीफ़ हो रही है।' },
        m_back: { label: 'पीठ / शरीर दर्द', speech: 'मेरी पीठ और शरीर में तेज़ दर्द हो रहा है।' },
        m_med: { label: 'दवा का समय', speech: 'क्या मेरी निर्धारित दवा का समय हो गया है?' },
        m_doctor: { label: 'डॉक्टर / नर्स को बुलाएँ', speech: 'कृपया नर्स या डॉक्टर को बुलाएँ।' },
        s_talk: { label: 'कृपया पास बैठें और बात करें', speech: 'कृपया मेरे पास बैठें और बात करें, मुझे आपका साथ अच्छा लगता है।' },
        s_hand: { label: 'मेरा हाथ पकड़ें', speech: 'कृपया मेरा हाथ पकड़ें।' },
        s_yes: { label: 'हाँ / सहमत', speech: 'हाँ, मैं सहमत हूँ।' },
        s_no: { label: 'नहीं / असहमत', speech: 'नहीं, मैं असहमत हूँ या मुझे यह नहीं चाहिए।' },
        s_thanks: { label: 'बहुत-बहुत धन्यवाद', speech: 'मेरी देखभाल करने के लिए आपका बहुत-बहुत धन्यवाद।' },
        s_love: { label: 'मैं आपसे प्यार करता हूँ', speech: 'मैं आपसे बहुत प्यार करता हूँ।' },
        sos_urgent: { label: '🚨 तुरंत नर्स बुलाएँ', speech: 'आपातकाल! देखभालकर्ता, कृपया तुरंत बिस्तर के पास आएँ!' },
        sos_choke: { label: 'गला अटकना / सक्शन', speech: 'मुझे गला साफ करने के लिए सक्शन या सहायता की आवश्यकता है!' }
      }
    },
    keyboard: {
      displayTitle: 'नेत्र-टाइपिंग संदेश स्क्रीन',
      translateBtn: '{{lang}} में अनुवाद करें',
      translating: 'अनुवाद हो रहा है...',
      charactersCount: '{{count}} अक्षर',
      placeholder: 'कुंजी चुनने के लिए बाएँ/दाएँ देखें • टाइप करने के लिए तीन बार पलक झपकाएँ...',
      translatedLabel: '{{lang}}:',
      suggestionsLabel: 'सुझाव:',
      keyBadge: 'कुंजी',
      quickPhrasesTitle: 'त्वरित रोगी वाक्य (तुरंत बोलने के लिए क्लिक करें या चुनें):',
      typeFirstPrompt: 'कृपया पहले कुछ टाइप करें।',
      spokenPrefix: 'बोला गया: "{{text}}"',
      eyeTypedLabel: 'नेत्र-टाइप किया गया संदेश',
      translationFailedNote: 'अनुवाद उपलब्ध नहीं ({{reason}})। मूल पाठ पढ़ा गया।',
      utilityKeys: {
        SPACE: '␣ स्पेस',
        DEL: '⌫ मिटाएँ',
        CLEAR: '🗑️ साफ़ करें',
        SPEAK: '🗣️ बोलें'
      },
      quickPhrases: [
        'मैं आपसे प्यार करता हूँ',
        'मेरी देखभाल के लिए धन्यवाद',
        'कृपया मेरा तकिया ठीक कर दें',
        'मैं थक गया हूँ, सोना चाहता हूँ',
        'क्या हम खिड़की खोल सकते हैं?',
        'अभी क्या समय हुआ है?'
      ]
    },
    games: {
      exitGame: 'खेल से बाहर निकलें',
      headerMenu: 'संज्ञानात्मक और नेत्र-गति खेल',
      headerPong: 'नेत्र-पॉन्ग चुनौती',
      headerMemory: 'कार्ड मेमोरी मिलान',
      headerRunner: 'रिफ्लेक्स लेन पायलट',
      controlsBadge: 'आँखों की गति (बाएँ / दाएँ) और पलक झपकाने से नियंत्रित',
      startingPong: 'आई पॉन्ग खेल शुरू हो रहा है।',
      startingMemory: 'कार्ड मेमोरी खेल शुरू हो रहा है।',
      startingRunner: 'लेन पायलट खेल शुरू हो रहा है।',
      pongTitle: 'आई पॉन्ग',
      pongDesc: 'गेंद उछालने के लिए आँखों की नज़र से पैडल को बाएँ और दाएँ ले जाएँ!',
      pongBadge: 'पैडल चलाने के लिए बाएँ / दाएँ देखें',
      memoryTitle: 'मेमोरी मैच',
      memoryDesc: 'बाएँ/दाएँ देखकर कार्ड पर जाएँ और जोड़े मिलाने के लिए तीन बार पलक झपकाएँ!',
      memoryBadge: 'बाएँ / दाएँ + तीन बार झपकी',
      runnerTitle: 'लेन पायलट',
      runnerDesc: 'बाएँ और दाएँ नेत्र गति से 3 लेन में अंतरिक्ष यान चलाएँ और सितारे पकड़ें!',
      runnerBadge: 'तेज़ नेत्र प्रतिक्रिया',
      scoreLabel: 'अंक: {{score}}',
      bestLabel: 'सर्वश्रेष्ठ: {{score}}',
      gameOver: 'खेल समाप्त!',
      finalScore: 'अंतिम अंक: {{score}}',
      playAgain: 'फिर से खेलें',
      pongHint: '👀 पैडल चलाने के लिए बाएँ / दाएँ देखें।',
      pairsFound: 'मिले जोड़े: {{found}} / 4',
      resetBtn: 'रीसेट',
      memoryHint: '👀 कार्ड देखने के लिए बाएँ/दाएँ देखें • पलटने के लिए तीन बार झपकी दें।',
      memoryAllMatched: 'बधाई हो! आपने सभी जोड़े मिला लिए हैं!',
      memoryMatchFound: 'जोड़ा मिल गया!',
      laneHint: 'लेन बदलने के लिए बाएँ/दाएँ देखें'
    },
    health: {
      title: 'देखभालकर्ता स्वास्थ्य और अनुरोध निगरानी',
      subtitle: 'रीयल-टाइम रोगी संकेत, हार्डवेयर जांच और संवाद लॉग',
      patientStatus: 'रोगी की स्थिति',
      activeAwake: 'सक्रिय / जाग्रत',
      communicatingEyes: 'आँखों द्वारा संवाद जारी',
      eyeActivity: 'नेत्र गतिविधि',
      blinksDetected: 'झपकी: {{count}} दर्ज',
      batteryTitle: 'एनपीजी लाइट बैटरी',
      batteryNormal: 'सामान्य (LiPo 1S ~4.0V)',
      hardwareSignal: 'हार्डवेयर सिग्नल',
      modeLabel: 'मोड: {{mode}}',
      feedTitle: 'लाइव रोगी अनुरोध सूची',
      refreshBtn: 'रिफ्रेश करें',
      noRequests: 'आज अभी तक कोई संवाद अनुरोध दर्ज नहीं हुआ है।',
      urgentBadge: 'अत्यावश्यक',
      justNow: 'अभी-अभी',
      attended: 'पूर्ण हुआ',
      markAttended: 'पूर्ण चिह्नित करें',
      nurseCaregiver: 'नर्स / देखभालकर्ता',
      footerConsole: 'लॉक्ड-इन सिंड्रोम देखभाल निगरानी कंसोल',
      footerApi: 'पोर्ट 5000 एपीआय • लाइव वेबसॉकेट'
    },
    settings: {
      title: 'देखभालकर्ता कैलिब्रेशन और सेटिंग्स',
      subtitle: 'EOG सीमाएँ, भाषा, आवाज़ और हार्डवेयर कनेक्शन समायोजित करें',
      tabs: {
        calibration: 'EOG कैलिब्रेशन',
        dataset: '🧠 एआई डेटासेट (मॉड्यूल 2)',
        speech: 'आवाज़ और भाषा',
        hardware: 'हार्डवेयर कनेक्शन',
        caregiver: 'देखभालकर्ता जानकारी'
      },
      calibration: {
        baselineTitle: 'विश्राम बेसलाइन कैलिब्रेशन',
        baselineDesc: 'रोगी से आँखों की मांसपेशियों को ढीला छोड़कर 2 सेकंड सीधा सामने देखने को कहें।',
        calibrateBtn: 'बेसलाइन कैलिब्रेट करें',
        relaxCountdown: 'आँखें शांत रखें ({{sec}}से)...',
        startSpeech: 'कृपया 2 सेकंड के लिए अपनी आँखें बिल्कुल शांत रखें।',
        doneSpeech: 'बेसलाइन कैलिब्रेशन पूरा हो गया है।',
        doneStatus: 'नेत्र बेसलाइन कैलिब्रेशन पूर्ण हुआ!',
        horizontalTitle: 'क्षैतिज नेत्र संवेदनशीलता',
        horizontalDesc: 'कम मान = हल्की बाईं/दाईं नज़र के प्रति अधिक संवेदनशील।',
        blinkTitle: 'झपकी सिग्नल सीमा',
        blinkDesc: 'अधिक मान = हल्की कंपन रोकता है, स्पष्ट झपकी आवश्यक।',
        doubleBlinkTitle: 'दो बार झपकी समय-सीमा',
        doubleBlinkDesc: 'अनुभाग बदलने के लिए दूसरी झपकी का अनुमत समय।',
        tripleBlinkTitle: 'तीन बार झपकी समय-सीमा',
        tripleBlinkDesc: 'विकल्प चुनने के लिए समय विंडो।'
      },
      speech: {
        multilingualTitle: 'वैश्विक भाषा और सर्वम एआई आवाज़',
        multilingualDesc: 'मुख्य शीर्ष पट्टी की भाषा से सिंक्रनाइज़ — पूरे वेबपेज और बोलने के लिए।',
        sarvamReady: 'सर्वम एआई कुंजी सक्रिय है',
        sarvamMissing: 'SARVAM_API_KEY सेट नहीं है (फ़ॉलबैक सक्रिय)',
        refreshStatusTitle: 'सर्वम एआई स्थिति रिफ्रेश करें',
        missingKeyHintPrefix: 'अपनी कुंजी यहाँ जोड़ें:',
        missingKeyHintMiddle: 'इस रूप में',
        missingKeyHintSuffix: 'और लाइव सर्वम अनुवाद व न्यूरल TTS के लिए बैकएंड पुनः प्रारंभ करें।',
        activeLanguageLabel: 'वैश्विक ऐप और आवाज़ भाषा',
        languageSyncNote: 'यहाँ किया गया बदलाव तुरंत पूरे ऐप और सभी बोले गए संदेशों पर लागू होता है।',
        useSarvamTitle: 'सर्वम न्यूरल TTS उपयोग करें',
        useSarvamDesc: 'स्पीकर: {{speaker}} • अनुपलब्ध होने पर ब्राउज़र आवाज़ का उपयोग होगा',
        testerTitle: 'सर्वम एआई अनुवाद और आवाज़ परीक्षण',
        testerPlaceholder: 'चयनित वैश्विक भाषा में अनुवाद और बोलने के लिए वाक्य लिखें...',
        testSpeakBtn: 'अनुवाद करें और बोलें',
        testingBtn: 'अनुवाद हो रहा है...',
        translationLabel: 'आउटपुट ({{source}}):',
        audioEngineLabel: 'ऑडियो: {{engine}}',
        sarvamTtsEngine: 'सर्वम न्यूरल TTS',
        browserTtsEngine: 'ब्राउज़र वॉइस फ़ॉलबैक',
        fallbackVoiceLabel: 'ब्राउज़र फ़ॉलबैक आवाज़ (जब सर्वम TTS बंद या अनुपलब्ध हो)',
        fallbackVoiceHint: 'यह ऊपर चयनित वैश्विक भाषा को नहीं बदलता।',
        rateLabel: 'बोलने की गति (Rate)',
        pitchLabel: 'आवाज़ का सुर (Pitch)',
        testPronunciationBtn: 'उच्चारण जाँचें',
        testPronunciationPhrase: 'नमस्ते, मैं आपकी सहायक आवाज़ हूँ। मैं आपके लिए बोलूँगा।'
      },
      hardware: {
        activeStatusTitle: 'सक्रिय कनेक्शन स्थिति',
        disconnectBtn: 'डिस्कनेक्ट करें',
        bleTitle: 'वेब ब्लूटूथ (BLE)',
        bleDesc: 'Upside Down Labs NPG Lite / ESP32-C6 से वायरलेस कनेक्ट करें।',
        serialTitle: 'वेब सीरियल (USB-C)',
        serialDesc: 'अति-कम विलंब सीरियल फ़ीड के लिए सीधे USB-C केबल से जुड़ें।',
        scanningBle: 'NPG Lite ब्लूटूथ डिवाइस खोज रहे हैं...',
        connectedBle: 'ब्लूटूथ के माध्यम से NPG Lite से जुड़ गया!',
        bleError: 'BLE कनेक्शन त्रुटि: {{msg}}',
        openingSerial: 'USB सीरियल पोर्ट खोल रहे हैं...',
        connectedSerial: 'USB सीरियल के माध्यम से NPG Lite से जुड़ गया!',
        serialError: 'सीरियल कनेक्शन त्रुटि: {{msg}}',
        disconnectedMsg: 'हार्डवेयर डिस्कनेक्ट हो गया। सिम्युलेटर मोड में लौट आए।',
        simMode: 'सिम्युलेटर मोड'
      },
      caregiver: {
        nameLabel: 'उपस्थित देखभालकर्ता का नाम',
        roomLabel: 'कमरा / बेड नंबर',
        contactLabel: 'आपातकालीन संपर्क नंबर'
      },
      dataset: {
        title: 'मॉड्यूल 2: 1D CNN डेटासेट संग्राहक',
        badge: 'रीयल-टाइम स्टेजिंग',
        desc: 'डुअल-चैनल EOG वोल्टेज विंडो (CH0: क्षैतिज, CH1: ऊर्ध्वाधर) कैप्चर करें, MongoDB में सहेजें और प्रशिक्षण के लिए निर्यात करें।',
        liveOn: 'लाइव कैप्चर: चालू',
        livePaused: 'लाइव कैप्चर: रुका हुआ',
        refreshTitle: 'आँकड़े रिफ्रेश करें',
        sourceLabel: 'स्रोत:',
        windowLabel: 'विंडो:',
        ch0Legend: 'CH0 (क्षैतिज)',
        ch1Legend: 'CH1 (ऊर्ध्वाधर)',
        shortcutsHint: '⌨ सहेजने के लिए [Enter] | हटाने के लिए [Esc] दबाएँ',
        savingBtn: 'डेटाबेस में सहेज रहे हैं...',
        saveBtn: 'पुष्टि करें और डेटासेट में सहेजें (Enter ↵)',
        discardBtn: 'हटाएँ (Esc)',
        waitingTitle: 'लाइव नेत्र संकेत की प्रतीक्षा...',
        pausedTitle: 'कैप्चर अभी रुका हुआ है',
        waitingDesc: 'कनेक्टेड NPG Lite बोर्ड से आँखों की गति करें, कीबोर्ड (←, →, 2, 3) का उपयोग करें, या नमूना लेने के लिए नीचे क्लिक करें।',
        manualLeft: '← बाएँ देखें',
        manualRight: '→ दाएँ देखें',
        manualDouble: '👀 दो बार झपकी',
        manualTriple: '👁️ तीन बार झपकी',
        manualRest: '💤 विश्राम / बेसलाइन',
        distributionTitle: 'डेटासेट वर्ग वितरण',
        totalSamples: 'कुल:',
        samplesWord: 'नमूने',
        classLeft: 'बाएँ देखें',
        classRight: 'दाएँ देखें',
        classDouble: 'दो बार झपकी',
        classTriple: 'तीन बार झपकी',
        classRest: 'विश्राम बेसलाइन',
        exportHint: '1D CNN PyTorch/TensorFlow प्रशिक्षण के लिए निर्यात प्रारूप तैयार है।',
        exportBtn: 'डेटासेट निर्यात करें (.JSON)',
        clearBtn: 'डेटासेट साफ़ करें',
        clearConfirm: 'क्या आप वाकई सभी एकत्रित नमूने हटाना चाहते हैं?',
        recentTitle: 'हाल ही में लिए गए नमूने ({{count}})',
        recently: 'हाल ही में',
        deleteTitle: 'यह नमूना हटाएँ',
        savedToast: 'नमूना "{{label}}" डेटासेट में सहेजा गया!',
        resetToast: 'डेटासेट सफलतापूर्वक रीसेट हो गया।',
        exportedToast: 'डेटासेट सफलतापूर्वक निर्यात हो गया!'
      },
      footerSynced: 'MongoDB से सिंक सेटिंग्स',
      saveChangesBtn: 'परिवर्तन सहेजें',
      savedSettingsMsg: 'सेटिंग्स डेटाबेस में सफलतापूर्वक सहेजी गईं!'
    },
    analytics: {
      title: 'रोगी व्यवहार और नेत्र गतिविधि विश्लेषण',
      subtitle: '24 घंटे के गतिविधि ग्राफ़, नेत्र संकेत पैटर्न और स्वचालित असामान्यता पहचान',
      window24h: 'पिछले 24 घंटे',
      window7d: 'पिछले 7 दिन',
      refreshBtn: 'रिफ्रेश करें',
      seedDemoBtn: '24 घंटे का नमूना डेटा भरें',
      seedingBtn: 'डेटा भर रहा है...',
      seededToast: '24 घंटे का नमूना डेटा डेटाबेस में जोड़ा गया!',
      healthScoreTitle: 'व्यवहार स्वास्थ्य स्कोर',
      statusNormal: 'सामान्य स्थिति',
      statusWarning: 'निगरानी आवश्यक',
      statusCritical: 'तत्काल ध्यान आवश्यक',
      totalRequestsTitle: 'दैनिक अनुरोध',
      urgentSub: '{{count}} अत्यावश्यक / SOS',
      avgResponseLabel: 'औसत प्रतिक्रिया: {{sec}}से',
      eyeActivityTitle: 'नेत्र गतिविधि दर',
      gesturesSub: 'कुल {{count}} नेत्र संकेत',
      anomaliesTitle: 'असामान्यता अलर्ट',
      anomaliesNone: 'कोई असामान्यता नहीं मिली',
      anomaliesDetected: '{{count}} चिह्नित पैटर्न',
      dailyPatternTitle: 'रोगी की दैनिक गतिविधि पैटर्न (घंटेवार)',
      dailyPatternDesc: 'प्रति घंटे सामान्य अनुरोध, अत्यावश्यक/SOS अनुरोध और नेत्र गतिविधि',
      legendNormal: 'सामान्य अनुरोध',
      legendUrgent: 'अत्यावश्यक / SOS',
      legendGestures: 'नेत्र संकेत',
      peakHourLabel: 'सर्वाधिक सक्रिय घंटा: {{hour}}',
      categoryBreakdownTitle: 'संवाद आवश्यकताओं का विभाजन',
      categoryBreakdownDesc: 'सबसे अधिक मांगे गए रोगी देखभाल वर्ग',
      noCategoryData: 'इस अवधि में अभी तक कोई अनुरोध दर्ज नहीं हुआ है।',
      eyePatternTitle: 'पलक झपकने की दर और सिग्नल पैटर्न',
      eyePatternDesc: 'प्रति मिनट झपकी बनाम सामान्य सीमा (10–24 bpm क्षेत्र)',
      normalBlinkBand: 'सामान्य सीमा (10–24 bpm)',
      noBlinkData: 'टेलीमेट्री डेटा की प्रतीक्षा...',
      gestureSymmetryTitle: 'नेत्र संकेत वितरण और संतुलन',
      gestureSymmetryDesc: 'बाएँ बनाम दाएँ नेत्र गति और पलक झपकने का अनुपात',
      leftRightBalance: 'बायाँ / दायाँ संतुलन: {{left}}% बाएँ • {{right}}% दाएँ',
      sessionLiveLabel: 'लाइव सत्र: {{left}} बाएँ • {{right}} दाएँ • {{blinks}} झपकी',
      abnormalitySectionTitle: 'असामान्यता पहचान और नैदानिक अलर्ट',
      abnormalitySectionDesc: 'नेत्र थकान, एकतरफ़ा झुकाव, दर्द अनुरोध समूह और EOG शोर का विश्लेषण',
      allHealthyTitle: 'सभी व्यवहार और नेत्र पैरामीटर सामान्य सीमा में हैं',
      allHealthyDesc: 'झपकी दर, दृष्टि संतुलन, सिग्नल गुणवत्ता और अनुरोध गति सामान्य है।',
      severityCritical: 'गंभीर',
      severityWarning: 'चेतावनी',
      severityInfo: 'सूचना',
      categoryNames: {
        food: 'भोजन',
        water: 'पानी',
        toilet: 'शौचालय',
        clothing: 'कपड़े/तापमान',
        comfort: 'आराम/बिस्तर',
        pain: 'दर्द/दवा',
        family: 'परिवार',
        sos: 'आपातकालीन SOS',
        keyboard: 'कीबोर्ड',
        custom: 'अन्य'
      },
      anomalyDetails: {
        low_blink_rate: {
          title: 'कम झपकी दर (नेत्र थकान / एकटक देखना)',
          advice: 'झपकी दर 8 bpm से कम है। नींद, आँखों के सूखेपन या थकान की जाँच करें।'
        },
        high_blink_rate: {
          title: 'अधिक झपकी दर (आँखों पर तनाव / जलन)',
          advice: 'झपकी दर 28 bpm से अधिक है। रोशनी, आँखों की जलन या असुविधा की जाँच करें।'
        },
        signal_degradation: {
          title: 'कमज़ोर EOG इलेक्ट्रोड सिग्नल गुणवत्ता',
          advice: 'कई कमज़ोर सिग्नल प्राप्त हुए हैं। माथे/कनपटी के इलेक्ट्रोड संपर्क की जाँच करें।'
        },
        saccade_asymmetry: {
          title: 'एकतरफ़ा नेत्र गति असंतुलन',
          advice: 'एक दिशा में (>72%) अधिक झुकाव मिला। स्क्रीन की स्थिति या एकतरफ़ा थकान जाँचें।'
        },
        gesture_burst: {
          title: 'तेज़ नेत्र संकेत उछाल (आर्टिफैक्ट / ऐंठन)',
          advice: 'प्रति मिनट 18 से अधिक संकेत — अनैच्छिक झटके या इलेक्ट्रोड शोर का संकेत हो सकता है।'
        },
        urgent_cluster: {
          title: 'लगातार दर्द / SOS अनुरोधों का समूह',
          advice: 'कम समय में कई दर्द या आपातकालीन अलर्ट मिले हैं। तुरंत रोगी के पास जाकर जाँच करें।'
        },
        activity_spike: {
          title: 'असामान्य घंटेवार गतिविधि उछाल',
          advice: 'रोगी की सामान्य घंटेवार औसत तुलना में संवाद अनुरोधों में अचानक वृद्धि हुई है।'
        },
        eog_amplitude_anomaly: {
          title: 'असामान्य EOG वोल्टेज / RMS उछाल',
          advice: 'EOG सिग्नल सामान्य माइक्रोवोल्ट सीमा से बाहर है; आवश्यकता होने पर पुनः कैलिब्रेट करें।'
        }
      },
      footerNote: 'रीयल-टाइम MongoDB + सत्र टेलीमेट्री • स्वचालित असामान्यता इंजन'
    }
  }
};

export function formatTemplate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) =>
    vars[key] !== undefined ? String(vars[key]) : `{{${key}}}`
  );
}
