// API Client Service for Revoice LIS Dashboard

const API_BASE_URL = 'http://localhost:5000/api';

export type SupportedLanguage = 'en' | 'mr' | 'hi';

export const SUPPORTED_LANGUAGES: {
  code: SupportedLanguage;
  bcp47: string;
  label: string;
  nativeLabel: string;
}[] = [
    { code: 'en', bcp47: 'en-IN', label: 'English', nativeLabel: 'English' },
    { code: 'mr', bcp47: 'mr-IN', label: 'Marathi', nativeLabel: 'मराठी' },
    { code: 'hi', bcp47: 'hi-IN', label: 'Hindi', nativeLabel: 'हिन्दी' }
  ];

export interface PatientRequestData {
  _id?: string;
  category: 'food' | 'water' | 'toilet' | 'clothing' | 'comfort' | 'pain' | 'family' | 'sos' | 'keyboard' | 'custom';
  subCategory?: string;
  label: string;
  speechText: string;
  translatedText?: string;
  language?: SupportedLanguage;
  urgency?: 'normal' | 'urgent' | 'emergency';
  status?: 'pending' | 'in-progress' | 'attended';
  triggerMethod?: string;
  createdAt?: string;
  attendedAt?: string;
  attendedBy?: string;
}

export interface HealthTelemetryData {
  _id?: string;
  blinkRatePerMinute: number;
  saccadeCount: { left: number; right: number };
  batteryPercentage: number;
  signalQuality: 'excellent' | 'good' | 'moderate' | 'poor' | 'disconnected';
  connectionType: 'ble' | 'serial' | 'simulator' | 'disconnected';
  deviceState: 'active' | 'idle' | 'sleeping' | 'alert';
  createdAt?: string;
}

export interface CaregiverSettingsData {
  calibration: {
    horizontalThreshold: number;
    blinkThreshold: number;
    eyeDebounceMs: number;
    blinkDebounceMs: number;
    doubleBlinkWindowMs: number;
    tripleBlinkWindowMs: number;
  };
  speech: {
    voiceIndex: number;
    rate: number;
    pitch: number;
    volume: number;
    audioTonesEnabled: boolean;
    language?: SupportedLanguage;
    useSarvamAi?: boolean;
  };
  caregiver: {
    name: string;
    contactNumber: string;
    roomNumber: string;
    audioAlertVolume: number;
  };
  theme: {
    mode: 'dark' | 'light' | 'high-contrast';
  };
}

class ApiService {
  // Requests API
  async getRequests(status?: string): Promise<PatientRequestData[]> {
    try {
      const url = status ? `${API_BASE_URL}/requests?status=${status}` : `${API_BASE_URL}/requests`;
      const res = await fetch(url);
      const json = await res.json();
      return json.data || [];
    } catch (err) {
      console.warn('API getRequests fallback:', err);
      return [];
    }
  }

  async createRequest(reqData: Partial<PatientRequestData>): Promise<PatientRequestData | null> {
    try {
      const res = await fetch(`${API_BASE_URL}/requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqData)
      });
      const json = await res.json();
      return json.data || null;
    } catch (err) {
      console.warn('API createRequest fallback:', err);
      return null;
    }
  }

  async attendRequest(id: string, attendedBy: string = 'Caregiver'): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE_URL}/requests/${id}/attend`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendedBy })
      });
      const json = await res.json();
      return json.success;
    } catch (err) {
      console.warn('API attendRequest fallback:', err);
      return false;
    }
  }

  // Health API
  async getLatestHealth(): Promise<HealthTelemetryData | null> {
    try {
      const res = await fetch(`${API_BASE_URL}/health/latest`);
      const json = await res.json();
      return json.data || null;
    } catch (err) {
      console.warn('API getLatestHealth fallback:', err);
      return null;
    }
  }

  async sendTelemetry(data: Partial<HealthTelemetryData>): Promise<void> {
    try {
      await fetch(`${API_BASE_URL}/health/telemetry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } catch (err) {
      console.warn('API sendTelemetry fallback:', err);
    }
  }

  // Settings API
  async getSettings(): Promise<CaregiverSettingsData | null> {
    try {
      const res = await fetch(`${API_BASE_URL}/settings`);
      const json = await res.json();
      return json.data || null;
    } catch (err) {
      console.warn('API getSettings fallback:', err);
      return null;
    }
  }

  async updateSettings(data: Partial<CaregiverSettingsData>): Promise<CaregiverSettingsData | null> {
    try {
      const res = await fetch(`${API_BASE_URL}/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const json = await res.json();
      return json.data || null;
    } catch (err) {
      console.warn('API updateSettings fallback:', err);
      return null;
    }
  }

  // ==========================================
  // ML DATASET COLLECTION API (MODULE 2)
  // ==========================================
  async getDatasetStats(): Promise<DatasetStats> {
    try {
      const res = await fetch(`${API_BASE_URL}/dataset/stats`);
      const json = await res.json();
      if (json.success && json.data) {
        return json.data;
      }
    } catch (err) {
      console.warn('API getDatasetStats fallback to local cache:', err);
    }

    // LocalStorage fallback if backend/MongoDB offline
    const local = localStorage.getItem('revoice_dataset_samples');
    const samples: DatasetSampleRecord[] = local ? JSON.parse(local) : [];
    const stats: DatasetStats = {
      LOOK_LEFT: 0,
      LOOK_RIGHT: 0,
      DOUBLE_BLINK: 0,
      TRIPLE_BLINK: 0,
      REST: 0,
      total: samples.length
    };
    samples.forEach(s => {
      if (stats.hasOwnProperty(s.label)) {
        stats[s.label]++;
      }
    });
    return stats;
  }

  async getDatasetSamples(label?: string): Promise<DatasetSampleRecord[]> {
    try {
      const url = label ? `${API_BASE_URL}/dataset/samples?label=${label}` : `${API_BASE_URL}/dataset/samples`;
      const res = await fetch(url);
      const json = await res.json();
      if (json.success && json.data) {
        return json.data;
      }
    } catch (err) {
      console.warn('API getDatasetSamples fallback to local cache:', err);
    }

    const local = localStorage.getItem('revoice_dataset_samples');
    const samples: DatasetSampleRecord[] = local ? JSON.parse(local) : [];
    if (label) {
      return samples.filter(s => s.label === label);
    }
    return samples;
  }

  async saveDatasetSample(sample: DatasetSampleRecord): Promise<DatasetSampleRecord | null> {
    // 1. Save to localStorage as immediate backup
    try {
      const local = localStorage.getItem('revoice_dataset_samples');
      const samples: DatasetSampleRecord[] = local ? JSON.parse(local) : [];
      const backupSample = {
        ...sample,
        _id: sample._id || `local_${Date.now()}`,
        createdAt: sample.createdAt || new Date().toISOString()
      };
      samples.unshift(backupSample);
      localStorage.setItem('revoice_dataset_samples', JSON.stringify(samples.slice(0, 500)));
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }

    // 2. Persist to MongoDB
    try {
      const res = await fetch(`${API_BASE_URL}/dataset/samples`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sample)
      });
      const json = await res.json();
      return json.data || null;
    } catch (err) {
      console.warn('Backend offline, sample cached in localStorage:', err);
      return sample;
    }
  }

  async deleteDatasetSample(id: string): Promise<boolean> {
    // Delete from localStorage
    try {
      const local = localStorage.getItem('revoice_dataset_samples');
      if (local) {
        const samples: DatasetSampleRecord[] = JSON.parse(local);
        localStorage.setItem('revoice_dataset_samples', JSON.stringify(samples.filter(s => s._id !== id)));
      }
    } catch { }

    // Delete from Backend
    try {
      const res = await fetch(`${API_BASE_URL}/dataset/samples/${id}`, {
        method: 'DELETE'
      });
      const json = await res.json();
      return !!json.success;
    } catch (err) {
      return true;
    }
  }

  async clearDataset(): Promise<boolean> {
    localStorage.removeItem('revoice_dataset_samples');
    try {
      const res = await fetch(`${API_BASE_URL}/dataset/clear`, {
        method: 'DELETE'
      });
      const json = await res.json();
      return !!json.success;
    } catch (err) {
      return true;
    }
  }

  getDatasetExportUrl(): string {
    return `${API_BASE_URL}/dataset/export`;
  }

  // ==========================================
  // SARVAM AI MULTILINGUAL TRANSLATION & TTS
  // ==========================================
  async getAiStatus(): Promise<AiStatusData | null> {
    try {
      const res = await fetch(`${API_BASE_URL}/ai/status`);
      const json = await res.json();
      return json.success ? json : null;
    } catch (err) {
      console.warn('API getAiStatus fallback:', err);
      return null;
    }
  }

  async translateText(params: {
    text: string;
    sourceLanguage?: SupportedLanguage | 'auto';
    targetLanguage: SupportedLanguage;
  }): Promise<{ ok: true; data: TranslateResult } | { ok: false; error: string; code?: string }> {
    try {
      const res = await fetch(`${API_BASE_URL}/ai/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params)
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        return { ok: true, data: json.data };
      }
      return {
        ok: false,
        error: json.error || `Translation failed (${res.status})`,
        code: json.code
      };
    } catch (err: any) {
      return {
        ok: false,
        error: err?.message || 'Unable to reach backend translation API.',
        code: 'NETWORK_ERROR'
      };
    }
  }

  async synthesizeSpeech(params: {
    text: string;
    language: SupportedLanguage;
    pace?: number;
  }): Promise<{ ok: true; data: TtsResult } | { ok: false; error: string; code?: string }> {
    try {
      const res = await fetch(`${API_BASE_URL}/ai/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params)
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        return { ok: true, data: json.data };
      }
      return {
        ok: false,
        error: json.error || `Sarvam TTS failed (${res.status})`,
        code: json.code
      };
    } catch (err: any) {
      return {
        ok: false,
        error: err?.message || 'Unable to reach backend TTS API.',
        code: 'NETWORK_ERROR'
      };
    }
  }

  // ==========================================
  // PATIENT ANALYTICS & ABNORMALITY DETECTION
  // ==========================================
  async getAnalyticsSummary(hours: number = 24): Promise<AnalyticsSummaryData | null> {
    try {
      const res = await fetch(`${API_BASE_URL}/analytics/summary?hours=${hours}`);
      const json = await res.json();
      return json.success ? json.data : null;
    } catch (err) {
      console.warn('API getAnalyticsSummary fallback:', err);
      return null;
    }
  }

  async logEyeEvent(
    gesture: 'LOOK_LEFT' | 'LOOK_RIGHT' | 'DOUBLE_BLINK' | 'TRIPLE_BLINK',
    source: 'ble' | 'serial' | 'simulator' | 'keyboard'
  ): Promise<void> {
    try {
      await fetch(`${API_BASE_URL}/analytics/eye-event`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gesture, source })
      });
    } catch {
      // Non-blocking telemetry log
    }
  }

  async seedAnalyticsDemo(): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE_URL}/analytics/seed-demo`, { method: 'POST' });
      const json = await res.json();
      return !!json.success;
    } catch {
      return false;
    }
  }
}

export interface AnalyticsHourlyBucket {
  hour: number;
  label: string;
  normal: number;
  urgent: number;
  total: number;
  eyeGestures: number;
}

export interface AnalyticsBlinkPoint {
  time: string;
  blinkRate: number;
  leftSaccades: number;
  rightSaccades: number;
  signalQuality: string;
  battery: number;
}

export interface AnalyticsAnomaly {
  id:
  | 'low_blink_rate'
  | 'high_blink_rate'
  | 'signal_degradation'
  | 'saccade_asymmetry'
  | 'gesture_burst'
  | 'urgent_cluster'
  | 'activity_spike'
  | 'eog_amplitude_anomaly';
  type: string;
  severity: 'critical' | 'warning' | 'info';
  metric: string;
  detectedAt: string;
}

export interface AnalyticsSummaryData {
  windowHours: number;
  generatedAt: string;
  overview: {
    totalRequests: number;
    attendedRequests: number;
    pendingRequests: number;
    urgentRequests: number;
    avgResponseSec: number | null;
    peakHourLabel: string | null;
    totalEyeGestures: number;
    avgBlinkRate: number;
  };
  dailyActivity: {
    hourlyBuckets: AnalyticsHourlyBucket[];
    categories: { category: string; count: number }[];
  };
  eyeActivity: {
    gestureCounts: {
      LOOK_LEFT: number;
      LOOK_RIGHT: number;
      DOUBLE_BLINK: number;
      TRIPLE_BLINK: number;
    };
    blinkTimeline: AnalyticsBlinkPoint[];
    totalSaccades: number;
    leftRatioPct: number;
  };
  abnormalityDetection: {
    healthScore: number;
    status: 'normal' | 'warning' | 'critical';
    anomalies: AnalyticsAnomaly[];
  };
}

export interface AiStatusData {
  success: boolean;
  sarvamConfigured: boolean;
  translateModel: string;
  ttsModel: string;
  ttsSpeaker: string;
  supportedLanguages: {
    code: SupportedLanguage;
    bcp47: string;
    label: string;
    nativeLabel: string;
  }[];
}

export interface TranslateResult {
  translatedText: string;
  sourceLanguage: string;
  targetLanguage: string;
  cached: boolean;
  requestId: string | null;
}

export interface TtsResult {
  audioBase64: string;
  mimeType: string;
  language: string;
  cached: boolean;
  requestId: string | null;
}

export interface DatasetStats {
  LOOK_LEFT: number;
  LOOK_RIGHT: number;
  DOUBLE_BLINK: number;
  TRIPLE_BLINK: number;
  REST: number;
  total: number;
}

export interface DatasetSampleRecord {
  _id?: string;
  label: 'LOOK_LEFT' | 'LOOK_RIGHT' | 'DOUBLE_BLINK' | 'TRIPLE_BLINK' | 'REST';
  gestureCode?: string;
  source?: 'ble' | 'serial' | 'simulator' | 'keyboard' | 'guided';
  sampleRate?: number;
  windowSize?: number;
  signal: {
    horizontal: number[];
    vertical: number[];
  };
  metrics?: {
    horizontalPeak: number;
    verticalPeak: number;
    rms: number;
  };
  subjectId?: string;
  notes?: string;
  createdAt?: string;
}

export const apiService = new ApiService();
