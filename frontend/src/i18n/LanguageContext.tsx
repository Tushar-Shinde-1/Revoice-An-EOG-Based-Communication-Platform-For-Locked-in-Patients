import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiService } from '../services/apiService';
import type { SupportedLanguage, CaregiverSettingsData } from '../services/apiService';
import { socketService } from '../services/socketService';
import { speechService } from '../services/speechService';
import { eyeInputManager } from '../services/eyeInputManager';
import { TRANSLATIONS, formatTemplate } from './translations';
import type { TranslationDict } from './translations';

const LANGUAGE_STORAGE_KEY = 'revoice_language';
const SARVAM_TTS_STORAGE_KEY = 'revoice_use_sarvam_ai';

function isValidLanguage(value: unknown): value is SupportedLanguage {
  return value === 'en' || value === 'mr' || value === 'hi';
}

function readStoredLanguage(): SupportedLanguage | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isValidLanguage(stored) ? stored : null;
  } catch {
    return null;
  }
}

function readStoredSarvamFlag(): boolean | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem(SARVAM_TTS_STORAGE_KEY);
    if (stored === 'true') return true;
    if (stored === 'false') return false;
    return null;
  } catch {
    return null;
  }
}

interface LanguageContextValue {
  language: SupportedLanguage;
  useSarvamAi: boolean;
  dict: TranslationDict;
  setLanguage: (lang: SupportedLanguage, options?: { persistToDb?: boolean }) => Promise<void>;
  setUseSarvamAi: (enabled: boolean, options?: { persistToDb?: boolean }) => Promise<void>;
  format: (template: string, vars?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<SupportedLanguage>(() => {
    const initial = readStoredLanguage() ?? 'en';
    speechService.setConfig({ language: initial });
    if (typeof document !== 'undefined') {
      document.documentElement.lang = initial;
    }
    return initial;
  });

  const [useSarvamAi, setUseSarvamAiState] = useState<boolean>(() => {
    const initial = readStoredSarvamFlag() ?? true;
    speechService.setConfig({ useSarvamAi: initial });
    return initial;
  });

  const applyLocalLanguage = useCallback((lang: SupportedLanguage) => {
    setLanguageState(lang);
    speechService.setConfig({ language: lang });
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // Ignore storage quota errors
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, []);

  const applyLocalSarvamFlag = useCallback((enabled: boolean) => {
    setUseSarvamAiState(enabled);
    speechService.setConfig({ useSarvamAi: enabled });
    try {
      localStorage.setItem(SARVAM_TTS_STORAGE_KEY, String(enabled));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  // Load persisted settings from backend on mount & sync WebSocket updates
  useEffect(() => {
    let cancelled = false;

    const applyRemoteSettings = (
      data: CaregiverSettingsData | null,
      isInitialLoad: boolean
    ) => {
      if (!data || cancelled) return;

      const storedLang = readStoredLanguage();
      const remoteLang = isValidLanguage(data.speech?.language) ? data.speech.language : null;

      if (isInitialLoad && storedLang && remoteLang && storedLang !== remoteLang) {
        // Keep local explicit choice if backend hadn't received it (e.g. offline toggle),
        // or sync DB to match the local source of truth.
        apiService.updateSettings({
          speech: {
            ...data.speech,
            language: storedLang
          }
        });
      } else if (remoteLang) {
        applyLocalLanguage(remoteLang);
      }

      const remoteSarvam = typeof data.speech?.useSarvamAi === 'boolean' ? data.speech.useSarvamAi : true;
      const storedSarvam = readStoredSarvamFlag();
      if (!(isInitialLoad && storedSarvam !== null && storedSarvam !== remoteSarvam)) {
        applyLocalSarvamFlag(remoteSarvam);
      }

      speechService.setConfig({
        rate: data.speech?.rate,
        pitch: data.speech?.pitch,
        volume: data.speech?.volume,
        tonesEnabled: data.speech?.audioTonesEnabled,
        voiceIndex: data.speech?.voiceIndex
      });

      if (data.calibration) {
        eyeInputManager.updateCalibration({
          horizontalThreshold: data.calibration.horizontalThreshold,
          blinkThreshold: data.calibration.blinkThreshold,
          debounceMs: data.calibration.eyeDebounceMs
        });
      }
    };

    apiService.getSettings().then((data) => applyRemoteSettings(data, true));
    const unsubSettings = socketService.onSettingsUpdated((data) =>
      applyRemoteSettings(data, false)
    );

    return () => {
      cancelled = true;
      unsubSettings();
    };
  }, [applyLocalLanguage, applyLocalSarvamFlag]);

  const setLanguage = useCallback(
    async (lang: SupportedLanguage, options?: { persistToDb?: boolean }) => {
      if (!isValidLanguage(lang)) return;
      applyLocalLanguage(lang);

      if (options?.persistToDb !== false) {
        const current = await apiService.getSettings();
        if (current) {
          await apiService.updateSettings({
            speech: {
              ...current.speech,
              language: lang
            }
          });
        }
      }
    },
    [applyLocalLanguage]
  );

  const setUseSarvamAi = useCallback(
    async (enabled: boolean, options?: { persistToDb?: boolean }) => {
      applyLocalSarvamFlag(enabled);

      if (options?.persistToDb !== false) {
        const current = await apiService.getSettings();
        if (current) {
          await apiService.updateSettings({
            speech: {
              ...current.speech,
              useSarvamAi: enabled
            }
          });
        }
      }
    },
    [applyLocalSarvamFlag]
  );

  return (
    <LanguageContext.Provider
      value={{
        language,
        useSarvamAi,
        dict: TRANSLATIONS[language],
        setLanguage,
        setUseSarvamAi,
        format: formatTemplate
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
