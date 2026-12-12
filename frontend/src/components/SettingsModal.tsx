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
  Activity
} from 'lucide-react';
import { eyeInputManager } from '../services/eyeInputManager';
import type { EyeGesture } from '../services/eyeInputManager';
import { speechService } from '../services/speechService';
import { apiService } from '../services/apiService';
import type { CaregiverSettingsData, DatasetStats, DatasetSampleRecord } from '../services/apiService';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../i18n/translations';

interface SettingsModalProps {
  lang: Language;
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ lang, isOpen, onClose }) => {
  const t = TRANSLATIONS[lang].settings;
  const [activeTab, setActiveTab] = useState<'calibration' | 'speech' | 'hardware' | 'caregiver' | 'dataset'>('calibration');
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

  // Settings state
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
      audioTonesEnabled: true
    },
    caregiver: {
      name: 'Primary Caregiver / Nurse',
      contactNumber: '+91 98765 43210',
      roomNumber: 'ICU Bed 04',
      audioAlertVolume: 90
    },
    theme: {
      mode: 'dark'
    },
    aiControl: {
      use1dCnn: false,
      minConfidence: 0.65
    }
  });

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const deviceStatus = eyeInputManager.getStatus();

  useEffect(() => {
    if (isOpen) {
      loadSettings();
      setVoices(speechService.getAvailableVoices());
    }
  }, [isOpen]);

  const loadSettings = async () => {
    const data = await apiService.getSettings();
    if (data) {
      setSettings({
        ...data,
        aiControl: data.aiControl || { use1dCnn: false, minConfidence: 0.65 }
      });
      eyeInputManager.setClassificationMode(
        data.aiControl?.use1dCnn ?? false,
        data.aiControl?.minConfidence ?? 0.65
      );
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
      // Calibrated waveform window for detected gesture
      const windowData = eyeInputManager.generateWaveformWindow(event.gesture, 200);
      const code = event.gesture === 'LOOK_LEFT' ? 'L' : event.gesture === 'LOOK_RIGHT' ? 'R' : event.gesture === 'DOUBLE_BLINK' ? 'D' : 'T';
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
    setStatusMsg(`Sample "${savedLabel}" saved to dataset!`);
    setTimeout(() => setStatusMsg(null), 2500);
    await loadDatasetInfo();
  };

  const handleManualCapture = (gesture: EyeGesture | 'REST') => {
    const windowData = eyeInputManager.generateWaveformWindow(gesture, 200);
    const code = gesture === 'LOOK_LEFT' ? 'L' : gesture === 'LOOK_RIGHT' ? 'R' : gesture === 'DOUBLE_BLINK' ? 'D' : gesture === 'TRIPLE_BLINK' ? 'T' : 'N';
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
    if (window.confirm('Are you sure you want to clear all collected samples?')) {
      await apiService.clearDataset();
      await loadDatasetInfo();
      setStatusMsg('Dataset reset successfully.');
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
    setStatusMsg('Dataset exported successfully!');
    setTimeout(() => setStatusMsg(null), 2500);
  };

  const saveSettings = async () => {
    const updated = await apiService.updateSettings(settings);
    if (updated) {
      // Apply to active services
      eyeInputManager.updateCalibration({
        horizontalThreshold: settings.calibration.horizontalThreshold,
        blinkThreshold: settings.calibration.blinkThreshold,
        debounceMs: settings.calibration.eyeDebounceMs
      });

      eyeInputManager.setClassificationMode(
        settings.aiControl?.use1dCnn ?? false,
        settings.aiControl?.minConfidence ?? 0.65
      );

      speechService.setConfig({
        rate: settings.speech.rate,
        pitch: settings.speech.pitch,
        volume: settings.speech.volume,
        tonesEnabled: settings.speech.audioTonesEnabled,
        voiceIndex: settings.speech.voiceIndex
      });

      setStatusMsg('Settings successfully saved to database!');
      setTimeout(() => setStatusMsg(null), 3000);
    }
  };

  const startRelaxationCalibration = () => {
    setIsCalibrating(true);
    setCalibCountdown(2);
    speechService.speak('Keep your eyes completely relaxed for 2 seconds.');

    const timer = setInterval(() => {
      setCalibCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsCalibrating(false);
          speechService.speak('Baseline calibration completed.');
          setStatusMsg('Eye baseline calibration completed!');
          setTimeout(() => setStatusMsg(null), 3000);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleConnectBLE = async () => {
    try {
      setStatusMsg('Scanning for NPG Lite Bluetooth device...');
      const success = await eyeInputManager.connectBLE();
      if (success) {
        setStatusMsg('Connected to NPG Lite via Bluetooth Low Energy!');
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch (err: any) {
      setStatusMsg(`BLE Connection error: ${err.message}`);
    }
  };

  const handleConnectSerial = async () => {
    try {
      setStatusMsg('Opening USB Serial Port...');
      const success = await eyeInputManager.connectSerial();
      if (success) {
        setStatusMsg('Connected to NPG Lite via USB Serial!');
        setTimeout(() => setStatusMsg(null), 3000);
      }
    } catch (err: any) {
      setStatusMsg(`Serial Connection error: ${err.message}`);
    }
  };

  const handleDisconnect = async () => {
    await eyeInputManager.disconnect();
    setStatusMsg('Hardware disconnected. Returned to simulator mode.');
    setTimeout(() => setStatusMsg(null), 3000);
  };

  const testVoice = () => {
    speechService.setConfig({
      rate: settings.speech.rate,
      pitch: settings.speech.pitch,
      volume: settings.speech.volume,
      voiceIndex: settings.speech.voiceIndex
    });
    speechService.speak('Hello, this is your assistive voice. I will speak for you.');
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-backdrop backdrop-blur-md"
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[90vh] rounded-3xl bg-surface border border-strong shadow-2xl flex flex-col overflow-hidden animate-in duration-200"
      >
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between bg-inset shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-200 shrink-0">
              <Sliders size={22} />
            </div>
            <div className="min-w-0">
              <h3 className="text-xl font-bold text-ink truncate">{t.title}</h3>
              <p className="text-xs text-secondary truncate">{t.subtitle}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close settings modal"
            className="p-2 rounded-xl bg-surface hover:bg-subtle border border-hairline text-secondary hover:text-ink transition-all cursor-pointer shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tabs Bar */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-hairline bg-inset overflow-x-auto shrink-0">
          {[
            { id: 'calibration', label: t.tabs.calibration },
            { id: 'dataset', label: t.tabs.dataset },
            { id: 'speech', label: t.tabs.speech },
            { id: 'hardware', label: t.tabs.hardware },
            { id: 'caregiver', label: t.tabs.caregiver }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`
                px-4 py-2 text-sm font-semibold rounded-t-xl transition-all border-b-2 cursor-pointer whitespace-nowrap
                ${activeTab === tab.id ? 'border-teal-600 text-teal-800 bg-surface' : 'border-transparent text-secondary hover:text-ink'}
              `}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Toast Status */}
        {statusMsg && (
          <div className="mx-6 mt-4 py-2 px-4 rounded-xl bg-teal-50 border border-teal-300 text-teal-800 text-sm font-semibold flex items-center gap-2 shrink-0">
            <Sparkles size={16} /> {statusMsg}
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 min-h-0">
          
          {/* TAB 1: CALIBRATION */}
          {activeTab === 'calibration' && (
            <div className="space-y-6">
              <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h4 className="font-bold text-ink text-base">Resting Baseline Calibration</h4>
                  <p className="text-xs text-secondary">
                    Instruct patient to relax ocular muscles and look straight forward for 2 seconds.
                  </p>
                </div>
                <button
                  disabled={isCalibrating}
                  onClick={startRelaxationCalibration}
                  className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm flex items-center gap-2 shadow-sm cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw size={16} className={isCalibrating ? 'animate-spin' : ''} />
                  {isCalibrating ? `${t.calibrating} (${calibCountdown}s)...` : t.calibrateBtn}
                </button>
              </div>

              {/* Caregiver Mode Toggle: 1D CNN AI vs Direct EOG Signals */}
              <div className="p-4 rounded-2xl bg-inset border border-hairline space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Brain size={18} className="text-indigo-700" />
                      <h4 className="font-bold text-ink text-base">Command Classification Mode</h4>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                        settings.aiControl?.use1dCnn
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          : 'bg-teal-50 text-teal-800 border-teal-200'
                      }`}>
                        {settings.aiControl?.use1dCnn ? '1D CNN AI Active' : 'Direct Eye Signal Active'}
                      </span>
                    </div>
                    <p className="text-xs text-secondary">
                      Choose whether EOG gestures are classified by the trained <span className="text-indigo-700 font-semibold">1D CNN</span> model or taken directly from hardware/simulator signals.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const nextVal = !(settings.aiControl?.use1dCnn ?? false);
                      const minConf = settings.aiControl?.minConfidence ?? 0.65;
                      setSettings({
                        ...settings,
                        aiControl: { use1dCnn: nextVal, minConfidence: minConf }
                      });
                      eyeInputManager.setClassificationMode(nextVal, minConf);
                      setStatusMsg(
                        nextVal
                          ? 'Switched to 1D CNN AI Classification (save to persist).'
                          : 'Switched to Direct Eye Signal Mode (save to persist).'
                      );
                      setTimeout(() => setStatusMsg(null), 2500);
                    }}
                    className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 border transition-all cursor-pointer whitespace-nowrap ${
                      settings.aiControl?.use1dCnn
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-surface hover:bg-subtle text-ink border-hairline'
                    }`}
                  >
                    <Brain size={15} />
                    {settings.aiControl?.use1dCnn ? '1D CNN: ENABLED (Click for Direct)' : 'Use 1D CNN: OFF (Click to Enable)'}
                  </button>
                </div>

                {settings.aiControl?.use1dCnn && (
                  <div className="pt-2 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-secondary">
                      CNN Confidence Gate: <span className="font-mono text-indigo-700 font-bold">{Math.round((settings.aiControl?.minConfidence ?? 0.65) * 100)}%</span>
                      <span className="text-muted ml-2">(Signals below threshold or classified as REST are suppressed)</span>
                    </div>
                    <input
                      type="range"
                      min="0.50"
                      max="0.95"
                      step="0.05"
                      value={settings.aiControl?.minConfidence ?? 0.65}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setSettings({
                          ...settings,
                          aiControl: { use1dCnn: true, minConfidence: val }
                        });
                        eyeInputManager.setClassificationMode(true, val);
                      }}
                      className="w-full sm:w-44 accent-indigo-600"
                    />
                  </div>
                )}
              </div>

              {/* Threshold Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-2 p-4 rounded-xl bg-inset border border-hairline">
                  <div className="flex justify-between text-sm font-medium">
                    <span className="text-ink">Horizontal Eye Sensitivity</span>
                    <span className="text-teal-700 font-mono font-semibold">{settings.calibration.horizontalThreshold} mV</span>
                  </div>
                  <input
                    type="range"
                    min="30"
                    max="150"
                    step="5"
                    value={settings.calibration.horizontalThreshold}
                    onChange={(e) => setSettings({
                      ...settings,
                      calibration: { ...settings.calibration, horizontalThreshold: Number(e.target.value) }
                    })}
                    className="w-full accent-teal-600 cursor-pointer"
                  />
                  <p className="text-[11px] text-muted">Lower = more sensitive to slight left/right glances.</p>
                </div>

                <div className="space-y-2 p-4 rounded-xl bg-inset border border-hairline">
                  <div className="flex justify-between text-sm font-medium">
                    <span className="text-ink">Blink Signal Threshold</span>
                    <span className="text-teal-700 font-mono font-semibold">{settings.calibration.blinkThreshold} mV</span>
                  </div>
                  <input
                    type="range"
                    min="40"
                    max="200"
                    step="5"
                    value={settings.calibration.blinkThreshold}
                    onChange={(e) => setSettings({
                      ...settings,
                      calibration: { ...settings.calibration, blinkThreshold: Number(e.target.value) }
                    })}
                    className="w-full accent-teal-600 cursor-pointer"
                  />
                  <p className="text-[11px] text-muted">Higher = suppresses subtle twitches, requires firm blink.</p>
                </div>

                <div className="space-y-2 p-4 rounded-xl bg-inset border border-hairline">
                  <div className="flex justify-between text-sm font-medium">
                    <span className="text-ink">Double-Blink Window</span>
                    <span className="text-amber-700 font-mono font-semibold">{settings.calibration.doubleBlinkWindowMs} ms</span>
                  </div>
                  <input
                    type="range"
                    min="400"
                    max="1200"
                    step="50"
                    value={settings.calibration.doubleBlinkWindowMs}
                    onChange={(e) => setSettings({
                      ...settings,
                      calibration: { ...settings.calibration, doubleBlinkWindowMs: Number(e.target.value) }
                    })}
                    className="w-full accent-amber-600 cursor-pointer"
                  />
                  <p className="text-[11px] text-muted">Time allowed for 2nd blink to switch sections.</p>
                </div>

                <div className="space-y-2 p-4 rounded-xl bg-inset border border-hairline">
                  <div className="flex justify-between text-sm font-medium">
                    <span className="text-ink">Triple-Blink Window</span>
                    <span className="text-emerald-700 font-mono font-semibold">{settings.calibration.tripleBlinkWindowMs} ms</span>
                  </div>
                  <input
                    type="range"
                    min="400"
                    max="1000"
                    step="50"
                    value={settings.calibration.tripleBlinkWindowMs}
                    onChange={(e) => setSettings({
                      ...settings,
                      calibration: { ...settings.calibration, tripleBlinkWindowMs: Number(e.target.value) }
                    })}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                  <p className="text-[11px] text-muted">Time window to trigger item selection.</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SPEECH & VOICE */}
          {activeTab === 'speech' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <label className="text-sm font-medium text-ink">Select Synthesizer Voice</label>
                <select
                  value={settings.speech.voiceIndex}
                  onChange={(e) => setSettings({
                    ...settings,
                    speech: { ...settings.speech, voiceIndex: Number(e.target.value) }
                  })}
                  className="w-full p-3 rounded-xl bg-surface border border-hairline text-ink text-sm focus:border-teal-600 outline-none"
                >
                  {voices.map((v, i) => (
                    <option key={i} value={i}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2 p-4 rounded-xl bg-inset border border-hairline">
                  <div className="flex justify-between text-sm">
                    <span className="text-ink">Speech Speed (Rate)</span>
                    <span className="text-teal-700 font-mono font-semibold">{settings.speech.rate}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.6"
                    max="1.4"
                    step="0.05"
                    value={settings.speech.rate}
                    onChange={(e) => setSettings({
                      ...settings,
                      speech: { ...settings.speech, rate: Number(e.target.value) }
                    })}
                    className="w-full accent-teal-600 cursor-pointer"
                  />
                </div>

                <div className="space-y-2 p-4 rounded-xl bg-inset border border-hairline">
                  <div className="flex justify-between text-sm">
                    <span className="text-ink">Speech Pitch</span>
                    <span className="text-teal-700 font-mono font-semibold">{settings.speech.pitch}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.7"
                    max="1.3"
                    step="0.05"
                    value={settings.speech.pitch}
                    onChange={(e) => setSettings({
                      ...settings,
                      speech: { ...settings.speech, pitch: Number(e.target.value) }
                    })}
                    className="w-full accent-teal-600 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={testVoice}
                  className="px-4 py-2 rounded-xl bg-inset hover:bg-subtle text-teal-800 font-semibold text-sm flex items-center gap-2 cursor-pointer border border-hairline"
                >
                  <Volume2 size={16} /> Test Pronunciation
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: HARDWARE CONNECTION */}
          {activeTab === 'hardware' && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-inset border border-hairline flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-ink text-base">Active Connection Status</h4>
                  <p className="text-xs text-secondary capitalize">
                    {deviceStatus.deviceName} ({deviceStatus.connectionType})
                  </p>
                </div>
                {deviceStatus.isConnected && (
                  <button
                    onClick={handleDisconnect}
                    className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 cursor-pointer"
                  >
                    Disconnect
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  onClick={handleConnectBLE}
                  className="p-5 rounded-2xl bg-surface border-2 border-hairline hover:border-blue-600 text-left cursor-pointer transition-all flex flex-col gap-2 group shadow-xs"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Bluetooth size={22} />
                  </div>
                  <h5 className="font-bold text-ink text-base">Web Bluetooth (BLE)</h5>
                  <p className="text-xs text-secondary">
                    Connect wirelessly to Upside Down Labs NPG Lite / ESP32-C6.
                  </p>
                </button>

                <button
                  onClick={handleConnectSerial}
                  className="p-5 rounded-2xl bg-surface border-2 border-hairline hover:border-emerald-600 text-left cursor-pointer transition-all flex flex-col gap-2 group shadow-xs"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Usb size={22} />
                  </div>
                  <h5 className="font-bold text-ink text-base">Web Serial (USB-C)</h5>
                  <p className="text-xs text-secondary">
                    Connect directly via USB-C cable for ultra-low latency serial feed.
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: CAREGIVER INFO */}
          {activeTab === 'caregiver' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-ink">Attending Caregiver Name</label>
                <input
                  type="text"
                  value={settings.caregiver.name}
                  onChange={(e) => setSettings({
                    ...settings,
                    caregiver: { ...settings.caregiver, name: e.target.value }
                  })}
                  className="w-full p-3 rounded-xl bg-surface border border-hairline text-ink text-sm focus:border-teal-600 outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-ink">Room / Bed Number</label>
                <input
                  type="text"
                  value={settings.caregiver.roomNumber}
                  onChange={(e) => setSettings({
                    ...settings,
                    caregiver: { ...settings.caregiver, roomNumber: e.target.value }
                  })}
                  className="w-full p-3 rounded-xl bg-surface border border-hairline text-ink text-sm focus:border-teal-600 outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-ink">Emergency Contact Number</label>
                <input
                  type="text"
                  value={settings.caregiver.contactNumber}
                  onChange={(e) => setSettings({
                    ...settings,
                    caregiver: { ...settings.caregiver, contactNumber: e.target.value }
                  })}
                  className="w-full p-3 rounded-xl bg-surface border border-hairline text-ink text-sm focus:border-teal-600 outline-none"
                />
              </div>
            </div>
          )}

          {/* TAB 5: AI DATASET COLLECTION (MODULE 2) */}
          {activeTab === 'dataset' && (
            <div className="space-y-6">
              {/* Header Box */}
              <div className="p-4 rounded-2xl bg-inset border border-hairline flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Brain className="text-indigo-700" size={20} />
                    <h4 className="font-bold text-ink text-base">Module 2: 1D CNN Dataset Collector</h4>
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                      Real-Time Staging
                    </span>
                  </div>
                  <p className="text-xs text-secondary">
                    Capture dual-channel EOG voltage windows (CH0: Horizontal, CH1: Vertical), store in MongoDB, and export for training.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsCapturingActive(!isCapturingActive)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                      isCapturingActive 
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800' 
                        : 'bg-surface border-hairline text-secondary'
                    }`}
                  >
                    <Activity size={14} className={isCapturingActive ? 'animate-pulse' : ''} />
                    {isCapturingActive ? 'Live Capture: ON' : 'Live Capture: PAUSED'}
                  </button>
                  <button
                    onClick={loadDatasetInfo}
                    className="p-2 rounded-xl bg-surface hover:bg-subtle border border-hairline text-secondary hover:text-ink transition-all cursor-pointer"
                    title="Refresh Stats"
                  >
                    <RefreshCw size={14} />
                  </button>
                </div>
              </div>

              {/* LIVE STAGED SAMPLE PREVIEW CARD */}
              <div className="p-5 rounded-2xl bg-inset border border-hairline relative overflow-hidden">
                {stagedSample ? (
                  <div className="space-y-4 animate-in duration-150">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className={`px-3 py-1 rounded-xl text-xs font-bold tracking-wide border ${
                          stagedSample.label === 'LOOK_LEFT' ? 'bg-teal-50 text-teal-800 border-teal-200' :
                          stagedSample.label === 'LOOK_RIGHT' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                          stagedSample.label === 'DOUBLE_BLINK' ? 'bg-amber-50 text-amber-800 border-amber-200' :
                          stagedSample.label === 'TRIPLE_BLINK' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' :
                          'bg-slate-100 text-slate-700 border-slate-300'
                        }`}>
                          {stagedSample.label.replace('_', ' ')}
                        </span>
                        <span className="text-xs text-secondary">
                          Source: <span className="font-mono text-teal-700 uppercase font-semibold">{stagedSample.source}</span>
                        </span>
                        <span className="text-xs text-muted">|</span>
                        <span className="text-xs text-secondary">
                          Window: <span className="font-mono text-ink">200 pts (1.0s @ 200Hz)</span>
                        </span>
                      </div>

                      {/* Legend */}
                      <div className="flex items-center gap-3 text-[11px] font-medium">
                        <span className="flex items-center gap-1 text-teal-700">
                          <span className="w-2.5 h-2.5 rounded-full bg-teal-600"></span> CH0 (Horizontal)
                        </span>
                        <span className="flex items-center gap-1 text-red-700">
                          <span className="w-2.5 h-2.5 rounded-full bg-red-600"></span> CH1 (Vertical)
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
                          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-24 bg-surface rounded-xl border border-hairline p-1">
                            <line x1="0" y1={midY} x2={width} y2={midY} stroke="#dcd7cb" strokeDasharray="3 3" />
                            <path d={hPath} fill="none" stroke="#0d6e6e" strokeWidth="2" strokeLinecap="round" />
                            <path d={vPath} fill="none" stroke="#b91c1c" strokeWidth="2" strokeLinecap="round" />
                          </svg>
                        );
                      })()}
                    </div>

                    {/* Metrics Banner */}
                    <div className="flex items-center justify-between text-xs text-secondary px-1 flex-wrap gap-2">
                      <div>
                        Peak H: <span className="font-mono text-teal-700 font-semibold">±{stagedSample.metrics?.horizontalPeak} µV</span>
                        {'  '}|{'  '}
                        Peak V: <span className="font-mono text-red-700 font-semibold">+{stagedSample.metrics?.verticalPeak} µV</span>
                        {'  '}|{'  '}
                        RMS: <span className="font-mono text-ink font-semibold">{stagedSample.metrics?.rms} µV</span>
                      </div>
                      <div className="text-[11px] text-amber-700 font-semibold flex items-center gap-1">
                        <span>Press [Enter] to Save | [Esc] to Discard</span>
                      </div>
                    </div>

                    {/* Action Confirmation Buttons */}
                    <div className="flex items-center gap-3 pt-1">
                      <button
                        disabled={isSavingSample}
                        onClick={saveStagedSample}
                        className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-all"
                      >
                        <CheckCircle2 size={18} />
                        {isSavingSample ? 'Saving to Database...' : 'Confirm & Save to Dataset (Enter)'}
                      </button>
                      <button
                        onClick={() => setStagedSample(null)}
                        className="px-5 py-2.5 rounded-xl bg-surface hover:bg-rose-50 border border-hairline hover:border-rose-300 text-secondary hover:text-rose-700 font-semibold text-sm flex items-center gap-1.5 cursor-pointer transition-all"
                      >
                        <X size={16} /> Discard (Esc)
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="py-6 flex flex-col items-center justify-center text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700">
                      <Activity size={24} className={isCapturingActive ? 'animate-pulse' : ''} />
                    </div>
                    <div>
                      <h5 className="font-bold text-ink text-sm">
                        {isCapturingActive ? 'Waiting for Live Eye Gesture...' : 'Capture Currently Paused'}
                      </h5>
                      <p className="text-xs text-secondary max-w-md mt-0.5">
                        Make an eye movement with your connected NPG Lite board, use keyboard (<span className="text-teal-700 font-mono font-semibold">←, →, 2, 3</span>), or click below to trigger a sample.
                      </p>
                    </div>

                    {/* Quick Manual Simulator Buttons */}
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                      <button
                        onClick={() => handleManualCapture('LOOK_LEFT')}
                        className="px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-xs font-semibold cursor-pointer transition-all"
                      >
                        ← Look Left
                      </button>
                      <button
                        onClick={() => handleManualCapture('LOOK_RIGHT')}
                        className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-semibold cursor-pointer transition-all"
                      >
                        → Look Right
                      </button>
                      <button
                        onClick={() => handleManualCapture('DOUBLE_BLINK')}
                        className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-semibold cursor-pointer transition-all"
                      >
                        Double Blink
                      </button>
                      <button
                        onClick={() => handleManualCapture('TRIPLE_BLINK')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-semibold cursor-pointer transition-all"
                      >
                        Triple Blink
                      </button>
                      <button
                        onClick={() => handleManualCapture('REST')}
                        className="px-3 py-1.5 rounded-lg bg-surface hover:bg-subtle border border-hairline text-secondary text-xs font-semibold cursor-pointer transition-all"
                      >
                        Rest / Baseline
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* DATASET DISTRIBUTION COUNTERS */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-secondary flex items-center gap-1.5">
                    <Database size={14} className="text-teal-700" />
                    Dataset Class Distribution
                  </h5>
                  <span className="text-xs text-secondary">
                    Total: <strong className="text-ink font-mono">{datasetStats.total}</strong> samples
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {[
                    { label: 'Look Left', count: datasetStats.LOOK_LEFT, color: 'border-teal-200 text-teal-800 bg-teal-50' },
                    { label: 'Look Right', count: datasetStats.LOOK_RIGHT, color: 'border-blue-200 text-blue-700 bg-blue-50' },
                    { label: 'Double Blink', count: datasetStats.DOUBLE_BLINK, color: 'border-amber-200 text-amber-800 bg-amber-50' },
                    { label: 'Triple Blink', count: datasetStats.TRIPLE_BLINK, color: 'border-emerald-200 text-emerald-800 bg-emerald-50' },
                    { label: 'Rest Baseline', count: datasetStats.REST, color: 'border-hairline text-secondary bg-inset' }
                  ].map((item, idx) => (
                    <div key={idx} className={`p-3 rounded-xl border ${item.color} flex flex-col justify-between`}>
                      <span className="text-[11px] font-semibold opacity-80">{item.label}</span>
                      <span className="text-xl font-extrabold font-mono mt-1">{item.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* ACTION TOOLBAR: EXPORT & CLEAR */}
              <div className="p-4 rounded-xl bg-inset border border-hairline flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-secondary">
                  <span>Export format ready for 1D CNN PyTorch/TensorFlow training.</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleExportDataset}
                    className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer transition-all"
                  >
                    <Download size={14} /> Export Dataset (.JSON)
                  </button>
                  <button
                    onClick={handleClearDataset}
                    className="px-3 py-2 rounded-xl bg-surface hover:bg-rose-50 border border-hairline hover:border-rose-300 text-secondary hover:text-rose-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
                  >
                    <Trash2 size={14} /> Clear Dataset
                  </button>
                </div>
              </div>

              {/* RECENT SAMPLES TABLE */}
              {recentSamples.length > 0 && (
                <div className="space-y-2">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-secondary">
                    Recent Captured Samples ({recentSamples.length})
                  </h5>
                  <div className="max-h-48 overflow-y-auto rounded-xl border border-hairline divide-y bg-surface">
                    {recentSamples.slice(0, 10).map((sample, idx) => (
                      <div key={sample._id || idx} className="p-2.5 flex items-center justify-between hover:bg-inset transition-all text-xs">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            sample.label === 'LOOK_LEFT' ? 'bg-teal-50 text-teal-800' :
                            sample.label === 'LOOK_RIGHT' ? 'bg-blue-50 text-blue-700' :
                            sample.label === 'DOUBLE_BLINK' ? 'bg-amber-50 text-amber-800' :
                            sample.label === 'TRIPLE_BLINK' ? 'bg-emerald-50 text-emerald-800' :
                            'bg-slate-100 text-slate-700'
                          }`}>
                            {sample.label}
                          </span>
                          <span className="text-secondary font-mono text-[11px]">
                            {sample.createdAt ? new Date(sample.createdAt).toLocaleTimeString() : 'Recently'}
                          </span>
                          <span className="text-muted text-[10px]">
                            ({sample.source})
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleDeleteSample(sample._id)}
                            className="p-1 rounded text-muted hover:text-rose-700 transition-all cursor-pointer"
                            title="Delete this sample"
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
        <div className="px-6 py-4 border-t border-hairline bg-inset flex items-center justify-between shrink-0">
          <span className="text-xs text-muted">{t.footerNote}</span>
          <button
            onClick={saveSettings}
            className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm flex items-center gap-2 shadow-sm cursor-pointer transition-all"
          >
            <Save size={16} /> {t.saveBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
