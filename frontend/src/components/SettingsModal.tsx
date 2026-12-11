import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Bluetooth,
  Usb,
  Volume2,
  Save,
  X,
  RefreshCw,
  Sparkles,
  Database,
  Brain,
  Download,
  Trash2,
  CheckCircle2,
  Activity,
  Languages
} from 'lucide-react';
import { eyeInputManager } from '../services/eyeInputManager';
import type { EyeGesture } from '../services/eyeInputManager';
import { speechService } from '../services/speechService';
import { apiService, SUPPORTED_LANGUAGES } from '../services/apiService';
import type {
  CaregiverSettingsData,
  DatasetStats,
  DatasetSampleRecord,
  SupportedLanguage,
  AiStatusData
} from '../services/apiService';
import { useLanguage } from '../i18n/LanguageContext';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { language, useSarvamAi, dict, setLanguage, setUseSarvamAi, format } = useLanguage();

  const [activeTab, setActiveTab] = useState<
    'calibration' | 'speech' | 'hardware' | 'caregiver' | 'dataset'
  >('calibration');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isCalibrating, setIsCalibrating] = useState<boolean>(false);
  const [calibCountdown, setCalibCountdown] = useState<number>(2);

  // ML Dataset Collection state (Module 2)
  const [datasetStats, setDatasetStats] = useState<DatasetStats>({
    LOOK_LEFT: 0,
    LOOK_RIGHT: 0,
    DOUBLE_BLINK: 0,
    TRIPLE_BLINK: 0,
    REST: 0,
    total: 0
  });
  const [recentSamples, setRecentSamples] = useState<DatasetSampleRecord[]>([]);
  const [isCapturingActive, setIsCapturingActive] = useState<boolean>(true);
  const [stagedSample, setStagedSample] = useState<DatasetSampleRecord | null>(null);
  const [isSavingSample, setIsSavingSample] = useState<boolean>(false);

  // Sarvam AI Multilingual Tester state (uses the SAME global language, no separate language state)
  const [aiStatus, setAiStatus] = useState<AiStatusData | null>(null);
  const [testPhrase, setTestPhrase] = useState<string>(
    'I am thirsty, please give me warm water.'
  );
  const [testResult, setTestResult] = useState<{
    translatedText?: string;
    engine?: string;
    translationSource?: string;
    error?: string;
  } | null>(null);
  const [isTestingAi, setIsTestingAi] = useState<boolean>(false);

  // Settings state (language & useSarvamAi stay synchronized with LanguageContext)
  const [settings, setSettings] = useState<CaregiverSettingsData>({
    calibration: {
      horizontalThreshold: 80,
      blinkThreshold: 100,
      eyeDebounceMs: 450,
      blinkDebounceMs: 220,
      doubleBlinkWindowMs: 750,
      tripleBlinkWindowMs: 650
    },
    speech: {
      voiceIndex: 0,
      rate: 0.95,
      pitch: 1.0,
      volume: 1.0,
      audioTonesEnabled: true,
      language,
      useSarvamAi
    },
    caregiver: {
      name: 'Primary Caregiver / Nurse',
      contactNumber: '+91 98765 43210',
      roomNumber: 'ICU Bed 04',
      audioAlertVolume: 90
    },
    theme: {
      mode: 'dark'
    }
  });

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const deviceStatus = eyeInputManager.getStatus();

  // Keep settings.speech synced with global LanguageContext
  useEffect(() => {
    setSettings((prev) => ({
      ...prev,
      speech: {
        ...prev.speech,
        language,
        useSarvamAi
      }
    }));
    setTestResult(null);
  }, [language, useSarvamAi]);

  useEffect(() => {
    if (isOpen) {
      loadSettings();
      loadAiStatus();
      setVoices(speechService.getAvailableVoices());
    }
  }, [isOpen]);

  const loadAiStatus = async () => {
    const status = await apiService.getAiStatus();
    setAiStatus(status);
  };

  const loadSettings = async () => {
    const data = await apiService.getSettings();
    if (data) {
      setSettings({
        ...data,
        speech: {
          ...data.speech,
          language,
          useSarvamAi
        }
      });
    }
  };

  const loadDatasetInfo = async () => {
    try {
      const stats = await apiService.getDatasetStats();
      setDatasetStats(stats);
      const samples = await apiService.getDatasetSamples();
      setRecentSamples(samples);
    } catch (e) {
      console.warn('Dataset load error:', e);
    }
  };

  useEffect(() => {
    if (isOpen && activeTab === 'dataset') {
      loadDatasetInfo();
    }
  }, [isOpen, activeTab]);

  // Subscribe to eye movements when Dataset tab is open & capturing is active
  useEffect(() => {
    if (!isOpen || activeTab !== 'dataset' || !isCapturingActive) return;

    const unsubscribe = eyeInputManager.subscribe((event) => {
      const windowData = eyeInputManager.generateWaveformWindow(event.gesture, 200);
      const code =
        event.gesture === 'LOOK_LEFT'
          ? 'L'
          : event.gesture === 'LOOK_RIGHT'
            ? 'R'
            : event.gesture === 'DOUBLE_BLINK'
              ? 'D'
              : 'T';
      const newSample: DatasetSampleRecord = {
        label: event.gesture,
        gestureCode: code,
        source: event.source,
        sampleRate: 200,
        windowSize: 200,
        signal: {
          horizontal: windowData.horizontal,
          vertical: windowData.vertical
        },
        metrics: windowData.metrics,
        subjectId: 'Patient_01',
        createdAt: new Date().toISOString()
      };
      setStagedSample(newSample);
    });

    return () => unsubscribe();
  }, [isOpen, activeTab, isCapturingActive]);

  // Keydown listener for Enter (save) and Escape (discard)
  useEffect(() => {
    if (!isOpen || activeTab !== 'dataset') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && stagedSample) {
        e.preventDefault();
        saveStagedSample();
      } else if (e.key === 'Escape' && stagedSample) {
        e.preventDefault();
        setStagedSample(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activeTab, stagedSample]);

  const saveStagedSample = async () => {
    if (!stagedSample) return;
    setIsSavingSample(true);
    await apiService.saveDatasetSample(stagedSample);
    const savedLabel = stagedSample.label;
    setStagedSample(null);
    setIsSavingSample(false);
    setStatusMsg(format(dict.settings.dataset.savedToast, { label: savedLabel }));
    setTimeout(() => setStatusMsg(null), 2500);
    await loadDatasetInfo();
  };

  const handleManualCapture = (gesture: EyeGesture | 'REST') => {
    const windowData = eyeInputManager.generateWaveformWindow(gesture, 200);
    const code =
      gesture === 'LOOK_LEFT'
        ? 'L'
        : gesture === 'LOOK_RIGHT'
          ? 'R'
          : gesture === 'DOUBLE_BLINK'
            ? 'D'
            : gesture === 'TRIPLE_BLINK'
              ? 'T'
              : 'N';
    const sample: DatasetSampleRecord = {
      label: gesture,
      gestureCode: code,
      source: 'guided',
      sampleRate: 200,
      windowSize: 200,
      signal: {
        horizontal: windowData.horizontal,
        vertical: windowData.vertical
      },
      metrics: windowData.metrics,
      subjectId: 'Patient_01',
      createdAt: new Date().toISOString()
    };
    setStagedSample(sample);
  };

  const handleDeleteSample = async (id?: string) => {
    if (!id) return;
    await apiService.deleteDatasetSample(id);
    await loadDatasetInfo();
  };

  const handleClearDataset = async () => {
    if (window.confirm(dict.settings.dataset.clearConfirm)) {
      await apiService.clearDataset();
      await loadDatasetInfo();
      setStatusMsg(dict.settings.dataset.resetToast);
      setTimeout(() => setStatusMsg(null), 2500);
    }
  };

  const handleExportDataset = async () => {
    const samples = await apiService.getDatasetSamples();
    const exportData = {
      datasetName: 'Revoice EOG 1D-CNN Training Dataset',
      exportedAt: new Date().toISOString(),
      numSamples: samples.length,
      classes: ['LOOK_LEFT', 'LOOK_RIGHT', 'DOUBLE_BLINK', 'TRIPLE_BLINK', 'REST'],
      samples
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `revoice_eog_dataset_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg(dict.settings.dataset.exportedToast);
    setTimeout(() => setStatusMsg(null), 2500);
  };

  const saveSettings = async () => {
    const payload: CaregiverSettingsData = {
      ...settings,
      speech: {
        ...settings.speech,
        language,
        useSarvamAi
      }
    };
    const updated = await apiService.updateSettings(payload);
    if (updated) {
      eyeInputManager.updateCalibration({
        horizontalThreshold: payload.calibration.horizontalThreshold,
        blinkThreshold: payload.calibration.blinkThreshold,
        debounceMs: payload.calibration.eyeDebounceMs
      });

      speechService.setConfig({
        rate: payload.speech.rate,
        pitch: payload.speech.pitch,
        volume: payload.speech.volume,
        tonesEnabled: payload.speech.audioTonesEnabled,
        voiceIndex: payload.speech.voiceIndex,
        language,
        useSarvamAi
      });

      setStatusMsg(dict.settings.savedSettingsMsg);
      setTimeout(() => setStatusMsg(null), 3000);
    }
  };

  const startRelaxationCalibration = () => {
    setIsCalibrating(true);
    setCalibCountdown(2);
    speechService.speakLocalized(dict.settings.calibration.startSpeech, {
      targetLanguage: language
    });

    const timer = setInterval(() => {
      setCalibCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsCalibrating(false);
          speechService.speakLocalized(dict.settings.calibration.doneSpeech, {
            targetLanguage: language
          });
          setStatusMsg(dict.settings.calibration.doneStatus);
          setTimeout(() => setStatusMsg(null), 3000);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleConnectBLE = async () => {
    try {
      setStatusMsg(dict.settings.hardware.scanningBle);
      const success = await eyeInputManager.connectBLE();
      if (success) {
        setStatusMsg(dict.settings.hardware.connectedBle);
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch (err: any) {
      setStatusMsg(format(dict.settings.hardware.bleError, { msg: err.message }));
    }
  };

  const handleConnectSerial = async () => {
    try {
      setStatusMsg(dict.settings.hardware.openingSerial);
      const success = await eyeInputManager.connectSerial();
      if (success) {
        setStatusMsg(dict.settings.hardware.connectedSerial);
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch (err: any) {
      setStatusMsg(format(dict.settings.hardware.serialError, { msg: err.message }));
    }
  };

  const handleDisconnect = async () => {
    await eyeInputManager.disconnect();
    setStatusMsg(dict.settings.hardware.disconnectedMsg);
    setTimeout(() => setStatusMsg(null), 3000);
  };

  const testVoice = async () => {
    speechService.setConfig({
      rate: settings.speech.rate,
      pitch: settings.speech.pitch,
      volume: settings.speech.volume,
      voiceIndex: settings.speech.voiceIndex,
      language,
      useSarvamAi
    });
    await speechService.speakLocalized(dict.settings.speech.testPronunciationPhrase, {
      targetLanguage: language
    });
  };

  const runMultilingualTest = async () => {
    if (!testPhrase.trim()) return;
    setIsTestingAi(true);
    setTestResult(null);
    speechService.setConfig({
      rate: settings.speech.rate,
      pitch: settings.speech.pitch,
      volume: settings.speech.volume,
      voiceIndex: settings.speech.voiceIndex,
      language,
      useSarvamAi
    });
    const res = await speechService.speakMultilingual(testPhrase, {
      sourceLanguage: 'auto',
      targetLanguage: language
    });
    setIsTestingAi(false);
    setTestResult({
      translatedText: res.translatedText,
      engine:
        res.engine === 'sarvam-tts'
          ? dict.settings.speech.sarvamTtsEngine
          : dict.settings.speech.browserTtsEngine,
      translationSource: res.translationSource,
      error: res.error
    });
  };

  if (!isOpen) return null;

  const activeLangMeta = SUPPORTED_LANGUAGES.find((l) => l.code === language);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="w-full max-w-3xl max-h-[90vh] rounded-3xl bg-slate-900 border-2 border-slate-700 shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center border border-purple-500/30">
              <Sliders size={22} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">{dict.settings.title}</h3>
              <p className="text-xs text-slate-400">{dict.settings.subtitle}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tabs Bar */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-800/80 bg-slate-950/40 overflow-x-auto">
          {[
            { id: 'calibration', label: dict.settings.tabs.calibration },
            { id: 'dataset', label: dict.settings.tabs.dataset },
            { id: 'speech', label: dict.settings.tabs.speech },
            { id: 'hardware', label: dict.settings.tabs.hardware },
            { id: 'caregiver', label: dict.settings.tabs.caregiver }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`
                px-4 py-2 text-sm font-semibold rounded-t-xl transition-all border-b-2 cursor-pointer whitespace-nowrap
                ${
                  activeTab === tab.id
                    ? 'border-cyan-400 text-cyan-300 bg-slate-900'
                    : 'border-transparent text-slate-400 hover:text-white'
                }
              `}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Toast Status */}
        {statusMsg && (
          <div className="mx-6 mt-4 py-2 px-4 rounded-xl bg-cyan-500/20 border border-cyan-400 text-cyan-300 text-sm font-semibold flex items-center gap-2">
            <Sparkles size={16} /> {statusMsg}
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* TAB 1: CALIBRATION */}
          {activeTab === 'calibration' && (
            <div className="space-y-6">
              <div className="p-4 rounded-2xl bg-cyan-950/30 border border-cyan-500/30 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-white text-base">
                    {dict.settings.calibration.baselineTitle}
                  </h4>
                  <p className="text-xs text-slate-400">
                    {dict.settings.calibration.baselineDesc}
                  </p>
                </div>
                <button
                  disabled={isCalibrating}
                  onClick={startRelaxationCalibration}
                  className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm flex items-center gap-2 shadow-lg cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw size={16} className={isCalibrating ? 'animate-spin' : ''} />
                  {isCalibrating
                    ? format(dict.settings.calibration.relaxCountdown, { sec: calibCountdown })
                    : dict.settings.calibration.calibrateBtn}
                </button>
              </div>

              {/* Threshold Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2 p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                  <div className="flex justify-between text-sm font-medium">
                    <span className="text-slate-300">
                      {dict.settings.calibration.horizontalTitle}
                    </span>
                    <span className="text-cyan-400 font-mono">
                      {settings.calibration.horizontalThreshold} mV
                    </span>
                  </div>
                  <input
                    type="range"
                    min="30"
                    max="150"
                    step="5"
                    value={settings.calibration.horizontalThreshold}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        calibration: {
                          ...settings.calibration,
                          horizontalThreshold: Number(e.target.value)
                        }
                      })
                    }
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                  <p className="text-[11px] text-slate-500">
                    {dict.settings.calibration.horizontalDesc}
                  </p>
                </div>

                <div className="space-y-2 p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                  <div className="flex justify-between text-sm font-medium">
                    <span className="text-slate-300">{dict.settings.calibration.blinkTitle}</span>
                    <span className="text-cyan-400 font-mono">
                      {settings.calibration.blinkThreshold} mV
                    </span>
                  </div>
                  <input
                    type="range"
                    min="40"
                    max="200"
                    step="5"
                    value={settings.calibration.blinkThreshold}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        calibration: {
                          ...settings.calibration,
                          blinkThreshold: Number(e.target.value)
                        }
                      })
                    }
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                  <p className="text-[11px] text-slate-500">
                    {dict.settings.calibration.blinkDesc}
                  </p>
                </div>

                <div className="space-y-2 p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                  <div className="flex justify-between text-sm font-medium">
                    <span className="text-slate-300">
                      {dict.settings.calibration.doubleBlinkTitle}
                    </span>
                    <span className="text-amber-400 font-mono">
                      {settings.calibration.doubleBlinkWindowMs} ms
                    </span>
                  </div>
                  <input
                    type="range"
                    min="400"
                    max="1200"
                    step="50"
                    value={settings.calibration.doubleBlinkWindowMs}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        calibration: {
                          ...settings.calibration,
                          doubleBlinkWindowMs: Number(e.target.value)
                        }
                      })
                    }
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                  <p className="text-[11px] text-slate-500">
                    {dict.settings.calibration.doubleBlinkDesc}
                  </p>
                </div>

                <div className="space-y-2 p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                  <div className="flex justify-between text-sm font-medium">
                    <span className="text-slate-300">
                      {dict.settings.calibration.tripleBlinkTitle}
                    </span>
                    <span className="text-emerald-400 font-mono">
                      {settings.calibration.tripleBlinkWindowMs} ms
                    </span>
                  </div>
                  <input
                    type="range"
                    min="400"
                    max="1000"
                    step="50"
                    value={settings.calibration.tripleBlinkWindowMs}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        calibration: {
                          ...settings.calibration,
                          tripleBlinkWindowMs: Number(e.target.value)
                        }
                      })
                    }
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                  <p className="text-[11px] text-slate-500">
                    {dict.settings.calibration.tripleBlinkDesc}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SPEECH & VOICE */}
          {activeTab === 'speech' && (
            <div className="space-y-5">
              {/* Multilingual & Sarvam AI Config Card */}
              <div className="p-4 rounded-2xl bg-slate-950/70 border border-purple-500/30 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center border border-purple-500/30">
                      <Languages size={18} />
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-sm md:text-base">
                        {dict.settings.speech.multilingualTitle}
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        {dict.settings.speech.multilingualDesc}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                        aiStatus?.sarvamConfigured
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                          : 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                      }`}
                    >
                      {aiStatus?.sarvamConfigured
                        ? dict.settings.speech.sarvamReady
                        : dict.settings.speech.sarvamMissing}
                    </span>
                    <button
                      onClick={loadAiStatus}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                      title={dict.settings.speech.refreshStatusTitle}
                    >
                      <RefreshCw size={13} />
                    </button>
                  </div>
                </div>

                {!aiStatus?.sarvamConfigured && (
                  <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-200 leading-relaxed">
                    {dict.settings.speech.missingKeyHintPrefix}{' '}
                    <code className="px-1.5 py-0.5 rounded bg-slate-900 text-amber-300">
                      backend/.env
                    </code>{' '}
                    {dict.settings.speech.missingKeyHintMiddle}{' '}
                    <code className="px-1.5 py-0.5 rounded bg-slate-900 text-amber-300">
                      SARVAM_API_KEY=...
                    </code>{' '}
                    {dict.settings.speech.missingKeyHintSuffix}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                      {dict.settings.speech.activeLanguageLabel}
                    </label>
                    <select
                      value={language}
                      onChange={(e) => {
                        const lang = e.target.value as SupportedLanguage;
                        setLanguage(lang);
                      }}
                      className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:border-cyan-400 outline-none"
                    >
                      {SUPPORTED_LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.label} — {l.nativeLabel} ({l.bcp47})
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-slate-400">
                      {dict.settings.speech.languageSyncNote}
                    </p>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {dict.settings.speech.useSarvamTitle}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {format(dict.settings.speech.useSarvamDesc, {
                          speaker: aiStatus?.ttsSpeaker || 'ritu'
                        })}
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={useSarvamAi}
                      onChange={(e) => setUseSarvamAi(e.target.checked)}
                      className="w-5 h-5 accent-purple-500 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Live Multilingual Translation & Voice Tester (locked to global language) */}
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                      {dict.settings.speech.testerTitle}
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                      {activeLangMeta?.label} ({activeLangMeta?.nativeLabel})
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={testPhrase}
                      onChange={(e) => setTestPhrase(e.target.value)}
                      placeholder={dict.settings.speech.testerPlaceholder}
                      className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:border-cyan-400 outline-none"
                    />
                    <button
                      onClick={runMultilingualTest}
                      disabled={isTestingAi}
                      className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      <Languages size={15} />
                      {isTestingAi
                        ? dict.settings.speech.testingBtn
                        : dict.settings.speech.testSpeakBtn}
                    </button>
                  </div>

                  {testResult && (
                    <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 space-y-1 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-slate-400">
                          {format(dict.settings.speech.translationLabel, {
                            source: testResult.translationSource || 'sarvam'
                          })}
                        </span>
                        <span className="font-mono text-[11px] text-cyan-300">
                          {format(dict.settings.speech.audioEngineLabel, {
                            engine: testResult.engine || ''
                          })}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-white">
                        {testResult.translatedText}
                      </div>
                      {testResult.error && (
                        <div className="text-amber-300 text-[11px]">{testResult.error}</div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-300">
                  {dict.settings.speech.fallbackVoiceLabel}
                </label>
                <select
                  value={settings.speech.voiceIndex}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      speech: { ...settings.speech, voiceIndex: Number(e.target.value) }
                    })
                  }
                  className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:border-cyan-400 outline-none"
                >
                  {voices.map((v, i) => (
                    <option key={i} value={i}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500">
                  {dict.settings.speech.fallbackVoiceHint}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2 p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-300">{dict.settings.speech.rateLabel}</span>
                    <span className="text-cyan-400 font-mono">{settings.speech.rate}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.6"
                    max="1.4"
                    step="0.05"
                    value={settings.speech.rate}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        speech: { ...settings.speech, rate: Number(e.target.value) }
                      })
                    }
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>

                <div className="space-y-2 p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-300">{dict.settings.speech.pitchLabel}</span>
                    <span className="text-cyan-400 font-mono">{settings.speech.pitch}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.7"
                    max="1.3"
                    step="0.05"
                    value={settings.speech.pitch}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        speech: { ...settings.speech, pitch: Number(e.target.value) }
                      })
                    }
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={testVoice}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold text-sm flex items-center gap-2 cursor-pointer border border-slate-700"
                >
                  <Volume2 size={16} /> {dict.settings.speech.testPronunciationBtn}
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: HARDWARE CONNECTION */}
          {activeTab === 'hardware' && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-white text-base">
                    {dict.settings.hardware.activeStatusTitle}
                  </h4>
                  <p className="text-xs text-slate-400 capitalize">
                    {deviceStatus.connectionType === 'simulator'
                      ? `${dict.settings.hardware.simMode} (${deviceStatus.connectionType})`
                      : `${deviceStatus.deviceName} (${deviceStatus.connectionType})`}
                  </p>
                </div>
                {deviceStatus.isConnected && (
                  <button
                    onClick={handleDisconnect}
                    className="px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-bold border border-rose-500/30 cursor-pointer"
                  >
                    {dict.settings.hardware.disconnectBtn}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  onClick={handleConnectBLE}
                  className="p-5 rounded-2xl bg-slate-900 border-2 border-slate-700 hover:border-blue-500 text-left cursor-pointer transition-all flex flex-col gap-2 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Bluetooth size={22} />
                  </div>
                  <h5 className="font-bold text-white text-base">
                    {dict.settings.hardware.bleTitle}
                  </h5>
                  <p className="text-xs text-slate-400">{dict.settings.hardware.bleDesc}</p>
                </button>

                <button
                  onClick={handleConnectSerial}
                  className="p-5 rounded-2xl bg-slate-900 border-2 border-slate-700 hover:border-emerald-500 text-left cursor-pointer transition-all flex flex-col gap-2 group"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Usb size={22} />
                  </div>
                  <h5 className="font-bold text-white text-base">
                    {dict.settings.hardware.serialTitle}
                  </h5>
                  <p className="text-xs text-slate-400">{dict.settings.hardware.serialDesc}</p>
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: CAREGIVER INFO */}
          {activeTab === 'caregiver' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-300">
                  {dict.settings.caregiver.nameLabel}
                </label>
                <input
                  type="text"
                  value={settings.caregiver.name}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      caregiver: { ...settings.caregiver, name: e.target.value }
                    })
                  }
                  className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:border-cyan-400 outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-300">
                  {dict.settings.caregiver.roomLabel}
                </label>
                <input
                  type="text"
                  value={settings.caregiver.roomNumber}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      caregiver: { ...settings.caregiver, roomNumber: e.target.value }
                    })
                  }
                  className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:border-cyan-400 outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-300">
                  {dict.settings.caregiver.contactLabel}
                </label>
                <input
                  type="text"
                  value={settings.caregiver.contactNumber}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      caregiver: { ...settings.caregiver, contactNumber: e.target.value }
                    })
                  }
                  className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:border-cyan-400 outline-none"
                />
              </div>
            </div>
          )}

          {/* TAB 5: AI DATASET COLLECTION (MODULE 2) */}
          {activeTab === 'dataset' && (
            <div className="space-y-6">
              {/* Header Box */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/40 via-blue-950/30 to-cyan-950/40 border border-purple-500/30 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Brain className="text-purple-400" size={20} />
                    <h4 className="font-bold text-white text-base">
                      {dict.settings.dataset.title}
                    </h4>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      {dict.settings.dataset.badge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{dict.settings.dataset.desc}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsCapturingActive(!isCapturingActive)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                      isCapturingActive
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    <Activity size={14} className={isCapturingActive ? 'animate-pulse' : ''} />
                    {isCapturingActive
                      ? dict.settings.dataset.liveOn
                      : dict.settings.dataset.livePaused}
                  </button>
                  <button
                    onClick={loadDatasetInfo}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer"
                    title={dict.settings.dataset.refreshTitle}
                  >
                    <RefreshCw size={14} />
                  </button>
                </div>
              </div>

              {/* LIVE STAGED SAMPLE PREVIEW CARD */}
              <div className="p-5 rounded-2xl bg-slate-950/80 border-2 border-slate-800 relative overflow-hidden shadow-xl">
                {stagedSample ? (
                  <div className="space-y-4 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`px-3 py-1 rounded-xl text-xs font-black tracking-wide border ${
                            stagedSample.label === 'LOOK_LEFT'
                              ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                              : stagedSample.label === 'LOOK_RIGHT'
                                ? 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/40'
                                : stagedSample.label === 'DOUBLE_BLINK'
                                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                  : stagedSample.label === 'TRIPLE_BLINK'
                                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                    : 'bg-slate-500/20 text-slate-300 border-slate-500/40'
                          }`}
                        >
                          {stagedSample.label.replace('_', ' ')}
                        </span>
                        <span className="text-xs text-slate-400">
                          {dict.settings.dataset.sourceLabel}{' '}
                          <span className="font-mono text-cyan-400 uppercase">
                            {stagedSample.source}
                          </span>
                        </span>
                        <span className="text-xs text-slate-500">|</span>
                        <span className="text-xs text-slate-400">
                          {dict.settings.dataset.windowLabel}{' '}
                          <span className="font-mono text-white">200 pts (1.0s @ 200Hz)</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-[11px] font-medium">
                        <span className="flex items-center gap-1 text-cyan-400">
                          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span>{' '}
                          {dict.settings.dataset.ch0Legend}
                        </span>
                        <span className="flex items-center gap-1 text-rose-400">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-400"></span>{' '}
                          {dict.settings.dataset.ch1Legend}
                        </span>
                      </div>
                    </div>

                    {/* SVG Waveform Visualizer */}
                    <div className="relative">
                      {(() => {
                        const width = 500;
                        const height = 90;
                        const midY = height / 2;
                        const len = stagedSample.signal.horizontal.length || 200;
                        const scale = 0.22;

                        let hPath = `M 0 ${midY}`;
                        let vPath = `M 0 ${midY}`;

                        for (let i = 0; i < len; i++) {
                          const x = (i / (len - 1)) * width;
                          const hy = midY - (stagedSample.signal.horizontal[i] || 0) * scale;
                          const vy = midY - (stagedSample.signal.vertical[i] || 0) * scale;
                          hPath += ` L ${x.toFixed(1)} ${hy.toFixed(1)}`;
                          vPath += ` L ${x.toFixed(1)} ${vy.toFixed(1)}`;
                        }

                        return (
                          <svg
                            viewBox={`0 0 ${width} ${height}`}
                            className="w-full h-24 bg-slate-950 rounded-xl border border-slate-800 p-1"
                          >
                            <line
                              x1="0"
                              y1={midY}
                              x2={width}
                              y2={midY}
                              stroke="#1e293b"
                              strokeDasharray="3 3"
                            />
                            <path
                              d={hPath}
                              fill="none"
                              stroke="#22d3ee"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                            <path
                              d={vPath}
                              fill="none"
                              stroke="#f43f5e"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                          </svg>
                        );
                      })()}
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-400 px-1 flex-wrap gap-2">
                      <div>
                        Peak H:{' '}
                        <span className="font-mono text-cyan-300">
                          ±{stagedSample.metrics?.horizontalPeak} µV
                        </span>
                        {'  '}|{'  '}
                        Peak V:{' '}
                        <span className="font-mono text-rose-300">
                          +{stagedSample.metrics?.verticalPeak} µV
                        </span>
                        {'  '}|{'  '}
                        RMS:{' '}
                        <span className="font-mono text-slate-300">
                          {stagedSample.metrics?.rms} µV
                        </span>
                      </div>
                      <div className="text-[11px] text-amber-300 font-semibold flex items-center gap-1">
                        <span>{dict.settings.dataset.shortcutsHint}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 pt-1">
                      <button
                        disabled={isSavingSample}
                        onClick={saveStagedSample}
                        className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-all"
                      >
                        <CheckCircle2 size={18} />
                        {isSavingSample
                          ? dict.settings.dataset.savingBtn
                          : dict.settings.dataset.saveBtn}
                      </button>
                      <button
                        onClick={() => setStagedSample(null)}
                        className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-500/40 text-slate-300 hover:text-rose-300 font-semibold text-sm flex items-center gap-1.5 cursor-pointer transition-all"
                      >
                        <X size={16} /> {dict.settings.dataset.discardBtn}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="py-6 flex flex-col items-center justify-center text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                      <Activity size={24} className={isCapturingActive ? 'animate-pulse' : ''} />
                    </div>
                    <div>
                      <h5 className="font-bold text-white text-sm">
                        {isCapturingActive
                          ? dict.settings.dataset.waitingTitle
                          : dict.settings.dataset.pausedTitle}
                      </h5>
                      <p className="text-xs text-slate-400 max-w-md mt-0.5">
                        {dict.settings.dataset.waitingDesc}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                      <button
                        onClick={() => handleManualCapture('LOOK_LEFT')}
                        className="px-3 py-1.5 rounded-lg bg-cyan-950/50 hover:bg-cyan-900/60 border border-cyan-500/40 text-cyan-300 text-xs font-semibold cursor-pointer transition-all"
                      >
                        {dict.settings.dataset.manualLeft}
                      </button>
                      <button
                        onClick={() => handleManualCapture('LOOK_RIGHT')}
                        className="px-3 py-1.5 rounded-lg bg-fuchsia-950/50 hover:bg-fuchsia-900/60 border border-fuchsia-500/40 text-fuchsia-300 text-xs font-semibold cursor-pointer transition-all"
                      >
                        {dict.settings.dataset.manualRight}
                      </button>
                      <button
                        onClick={() => handleManualCapture('DOUBLE_BLINK')}
                        className="px-3 py-1.5 rounded-lg bg-amber-950/50 hover:bg-amber-900/60 border border-amber-500/40 text-amber-300 text-xs font-semibold cursor-pointer transition-all"
                      >
                        {dict.settings.dataset.manualDouble}
                      </button>
                      <button
                        onClick={() => handleManualCapture('TRIPLE_BLINK')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-950/50 hover:bg-emerald-900/60 border border-emerald-500/40 text-emerald-300 text-xs font-semibold cursor-pointer transition-all"
                      >
                        {dict.settings.dataset.manualTriple}
                      </button>
                      <button
                        onClick={() => handleManualCapture('REST')}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-300 text-xs font-semibold cursor-pointer transition-all"
                      >
                        {dict.settings.dataset.manualRest}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* DATASET DISTRIBUTION COUNTERS */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Database size={14} className="text-cyan-400" />
                    {dict.settings.dataset.distributionTitle}
                  </h5>
                  <span className="text-xs text-slate-400">
                    {dict.settings.dataset.totalSamples}{' '}
                    <strong className="text-white font-mono">{datasetStats.total}</strong>{' '}
                    {dict.settings.dataset.samplesWord}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {[
                    {
                      label: dict.settings.dataset.classLeft,
                      count: datasetStats.LOOK_LEFT,
                      color: 'border-cyan-500/40 text-cyan-300 bg-cyan-950/20'
                    },
                    {
                      label: dict.settings.dataset.classRight,
                      count: datasetStats.LOOK_RIGHT,
                      color: 'border-fuchsia-500/40 text-fuchsia-300 bg-fuchsia-950/20'
                    },
                    {
                      label: dict.settings.dataset.classDouble,
                      count: datasetStats.DOUBLE_BLINK,
                      color: 'border-amber-500/40 text-amber-300 bg-amber-950/20'
                    },
                    {
                      label: dict.settings.dataset.classTriple,
                      count: datasetStats.TRIPLE_BLINK,
                      color: 'border-emerald-500/40 text-emerald-300 bg-emerald-950/20'
                    },
                    {
                      label: dict.settings.dataset.classRest,
                      count: datasetStats.REST,
                      color: 'border-slate-600 text-slate-300 bg-slate-900/40'
                    }
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border ${item.color} flex flex-col justify-between`}
                    >
                      <span className="text-[11px] font-semibold opacity-80">{item.label}</span>
                      <span className="text-xl font-black font-mono mt-1">{item.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* ACTION TOOLBAR: EXPORT & CLEAR */}
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-400">
                  <span>{dict.settings.dataset.exportHint}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleExportDataset}
                    className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer transition-all"
                  >
                    <Download size={14} /> {dict.settings.dataset.exportBtn}
                  </button>
                  <button
                    onClick={handleClearDataset}
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-rose-950/60 border border-slate-700 hover:border-rose-500/40 text-slate-400 hover:text-rose-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
                  >
                    <Trash2 size={14} /> {dict.settings.dataset.clearBtn}
                  </button>
                </div>
              </div>

              {/* RECENT SAMPLES TABLE */}
              {recentSamples.length > 0 && (
                <div className="space-y-2">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {format(dict.settings.dataset.recentTitle, { count: recentSamples.length })}
                  </h5>
                  <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-800 divide-y divide-slate-800/60 bg-slate-950/40">
                    {recentSamples.slice(0, 10).map((sample, idx) => (
                      <div
                        key={sample._id || idx}
                        className="p-2.5 flex items-center justify-between hover:bg-slate-900/60 transition-all text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              sample.label === 'LOOK_LEFT'
                                ? 'bg-cyan-500/20 text-cyan-300'
                                : sample.label === 'LOOK_RIGHT'
                                  ? 'bg-fuchsia-500/20 text-fuchsia-300'
                                  : sample.label === 'DOUBLE_BLINK'
                                    ? 'bg-amber-500/20 text-amber-300'
                                    : sample.label === 'TRIPLE_BLINK'
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-slate-500/20 text-slate-300'
                            }`}
                          >
                            {sample.label}
                          </span>
                          <span className="text-slate-400 font-mono text-[11px]">
                            {sample.createdAt
                              ? new Date(sample.createdAt).toLocaleTimeString()
                              : dict.settings.dataset.recently}
                          </span>
                          <span className="text-slate-500 text-[10px]">({sample.source})</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleDeleteSample(sample._id)}
                            className="p-1 rounded text-slate-500 hover:text-rose-400 transition-all cursor-pointer"
                            title={dict.settings.dataset.deleteTitle}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer with Save Button */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between">
          <span className="text-xs text-slate-500">{dict.settings.footerSynced}</span>
          <button
            onClick={saveSettings}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-sm flex items-center gap-2 shadow-lg cursor-pointer transition-all"
          >
            <Save size={16} /> {dict.settings.saveChangesBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
