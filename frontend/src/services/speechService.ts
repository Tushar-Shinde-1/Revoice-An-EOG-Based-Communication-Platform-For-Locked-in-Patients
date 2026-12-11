// Speech and Audio Synthesis Service for Locked-In Syndrome Assistive Dashboard
import { apiService, SUPPORTED_LANGUAGES } from './apiService';
import type { SupportedLanguage } from './apiService';

export interface MultilingualSpeakResult {
  originalText: string;
  translatedText: string;
  language: SupportedLanguage;
  engine: 'sarvam-tts' | 'browser-tts';
  translationSource: 'identity' | 'localized' | 'sarvam' | 'cache' | 'fallback';
  translationFailed?: boolean;
  error?: string;
}

class SpeechAudioService {
  private audioCtx: AudioContext | null = null;
  private voice: SpeechSynthesisVoice | null = null;
  private rate: number = 0.95;
  private pitch: number = 1.0;
  private volume: number = 1.0;
  private tonesEnabled: boolean = true;
  private language: SupportedLanguage = 'en';
  private useSarvamAi: boolean = true;
  private currentAudio: HTMLAudioElement | null = null;
  private translationCache: Map<string, string> = new Map();
  private speechSeq: number = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      this.initVoices();
      if ('speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = () => {
          this.initVoices();
        };
      }
    }
  }

  private getAudioContext(): AudioContext {
    if (!this.audioCtx) {
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioCtxClass();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  private initVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    if (voices.length > 0) {
      const preferred = voices.find(
        (v) =>
          v.lang.startsWith('en') &&
          (v.name.includes('Natural') ||
            v.name.includes('Google') ||
            v.name.includes('Samantha') ||
            v.name.includes('Daniel'))
      );
      this.voice = preferred || voices.find((v) => v.lang.startsWith('en')) || voices[0];
    }
  }

  public setConfig(options: {
    rate?: number;
    pitch?: number;
    volume?: number;
    tonesEnabled?: boolean;
    voiceIndex?: number;
    language?: SupportedLanguage;
    useSarvamAi?: boolean;
  }) {
    if (options.rate !== undefined) this.rate = options.rate;
    if (options.pitch !== undefined) this.pitch = options.pitch;
    if (options.volume !== undefined) this.volume = options.volume;
    if (options.tonesEnabled !== undefined) this.tonesEnabled = options.tonesEnabled;
    if (options.language !== undefined) this.language = options.language;
    if (options.useSarvamAi !== undefined) this.useSarvamAi = options.useSarvamAi;
    if (options.voiceIndex !== undefined && typeof window !== 'undefined') {
      const voices = window.speechSynthesis.getVoices();
      if (voices[options.voiceIndex]) {
        this.voice = voices[options.voiceIndex];
      }
    }
  }

  public getLanguage(): SupportedLanguage {
    return this.language;
  }

  public getUseSarvamAi(): boolean {
    return this.useSarvamAi;
  }

  public getAvailableVoices(): SpeechSynthesisVoice[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    return window.speechSynthesis.getVoices();
  }

  // Play synthesized audio tone
  public playTone(
    frequency: number,
    duration: number = 0.08,
    type: OscillatorType = 'sine',
    gainVal: number = 0.15
  ) {
    if (!this.tonesEnabled || typeof window === 'undefined') return;
    try {
      const ctx = this.getAudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);

      gain.gain.setValueAtTime(gainVal * this.volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Ignore audio autoplay restrictions before first user gesture
    }
  }

  public playNavigationTone(direction: 'left' | 'right') {
    const freq = direction === 'left' ? 440 : 587;
    this.playTone(freq, 0.06, 'triangle', 0.12);
  }

  public playSectionTone() {
    this.playTone(523.25, 0.08, 'sine', 0.2);
    setTimeout(() => this.playTone(659.25, 0.12, 'sine', 0.22), 80);
  }

  public playSelectionTone() {
    this.playTone(587.33, 0.07, 'sine', 0.2);
    setTimeout(() => this.playTone(739.99, 0.08, 'sine', 0.22), 70);
    setTimeout(() => this.playTone(880.0, 0.15, 'sine', 0.25), 140);
  }

  public playEmergencyAlarm() {
    for (let i = 0; i < 4; i++) {
      setTimeout(() => {
        this.playTone(900, 0.12, 'sawtooth', 0.35);
        setTimeout(() => this.playTone(600, 0.12, 'sawtooth', 0.35), 130);
      }, i * 280);
    }
  }

  private stopActiveAudio() {
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  private getBcp47(lang: SupportedLanguage): string {
    return SUPPORTED_LANGUAGES.find((l) => l.code === lang)?.bcp47 || 'en-IN';
  }

  private findBrowserVoiceForLanguage(targetLang: SupportedLanguage): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (voices.length === 0) return null;

    if (targetLang === 'en') {
      return this.voice || voices.find((v) => v.lang.toLowerCase().startsWith('en')) || voices[0];
    }

    const exact = voices.find((v) => v.lang.toLowerCase().startsWith(targetLang));
    if (exact) return exact;

    // Marathi and Hindi both use Devanagari script; if OS lacks mr-IN, hi-IN is the closest fallback.
    if (targetLang === 'mr') {
      const hindi = voices.find((v) => v.lang.toLowerCase().startsWith('hi'));
      if (hindi) return hindi;
    }

    return null;
  }

  private playBase64Audio(
    audioBase64: string,
    mimeType: string = 'audio/wav',
    onEnd?: () => void
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      if (typeof window === 'undefined') {
        resolve();
        return;
      }
      const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
      audio.volume = Math.min(1, Math.max(0, this.volume));
      this.currentAudio = audio;
      audio.onended = () => {
        if (this.currentAudio === audio) this.currentAudio = null;
        onEnd?.();
        resolve();
      };
      audio.onerror = () => {
        if (this.currentAudio === audio) this.currentAudio = null;
        reject(new Error('Failed to play synthesized Sarvam audio.'));
      };
      audio.play().catch(reject);
    });
  }

  /**
   * Browser Web Speech Synthesis fallback matched to the active global language.
   */
  public speakWithBrowserFallback(
    text: string,
    onEnd?: () => void,
    langOverride?: SupportedLanguage
  ) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      this.stopActiveAudio();
      const utterance = new SpeechSynthesisUtterance(text);
      const targetLang = langOverride || this.language;
      utterance.lang = this.getBcp47(targetLang);

      const matchedVoice = this.findBrowserVoiceForLanguage(targetLang);
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      utterance.rate = this.rate;
      utterance.pitch = this.pitch;
      utterance.volume = this.volume;

      if (onEnd) {
        utterance.onend = onEnd;
      }

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.error('Speech synthesis error:', err);
    }
  }

  /**
   * Speak text that is ALREADY in the currently selected global language (e.g. from the i18n dictionary).
   * Uses Sarvam Neural TTS when enabled/configured and falls back to matching browser voice.
   */
  public async speakLocalized(
    localizedText: string,
    options?: {
      targetLanguage?: SupportedLanguage;
      onEnd?: () => void;
    }
  ): Promise<MultilingualSpeakResult> {
    const cleanText = localizedText.trim();
    const targetLanguage = options?.targetLanguage ?? this.language;
    const seq = ++this.speechSeq;

    if (!cleanText) {
      return {
        originalText: '',
        translatedText: '',
        language: targetLanguage,
        engine: 'browser-tts',
        translationSource: 'localized'
      };
    }

    let lastError: string | undefined;

    if (this.useSarvamAi) {
      const ttsRes = await apiService.synthesizeSpeech({
        text: cleanText,
        language: targetLanguage,
        pace: this.rate
      });

      if (seq !== this.speechSeq) {
        return {
          originalText: cleanText,
          translatedText: cleanText,
          language: targetLanguage,
          engine: 'sarvam-tts',
          translationSource: 'localized'
        };
      }

      if (ttsRes.ok) {
        try {
          this.stopActiveAudio();
          await this.playBase64Audio(
            ttsRes.data.audioBase64,
            ttsRes.data.mimeType,
            options?.onEnd
          );
          return {
            originalText: cleanText,
            translatedText: cleanText,
            language: targetLanguage,
            engine: 'sarvam-tts',
            translationSource: 'localized'
          };
        } catch (playErr: unknown) {
          lastError =
            playErr instanceof Error ? playErr.message : 'Audio playback blocked by browser';
        }
      } else {
        lastError = ttsRes.error;
      }
    }

    if (seq === this.speechSeq) {
      this.speakWithBrowserFallback(cleanText, options?.onEnd, targetLanguage);
    }

    return {
      originalText: cleanText,
      translatedText: cleanText,
      language: targetLanguage,
      engine: 'browser-tts',
      translationSource: 'localized',
      error: lastError
    };
  }

  /**
   * Translate free-form text (e.g., Keyboard Assistant input or Caregiver tester) to targetLanguage
   * via Sarvam AI and speak via Sarvam Neural TTS with browser fallback.
   */
  public async speakMultilingual(
    text: string,
    options?: {
      sourceLanguage?: SupportedLanguage | 'auto';
      targetLanguage?: SupportedLanguage;
      onTranslated?: (translatedText: string) => void;
      onEnd?: () => void;
    }
  ): Promise<MultilingualSpeakResult> {
    const cleanText = text.trim();
    const targetLanguage = options?.targetLanguage ?? this.language;
    const sourceLanguage = options?.sourceLanguage ?? 'auto';
    const seq = ++this.speechSeq;

    let translatedText = cleanText;
    let translationSource: MultilingualSpeakResult['translationSource'] = 'identity';
    let translationFailed = false;
    let lastError: string | undefined;

    const needsTranslation =
      cleanText.length > 0 &&
      (sourceLanguage === 'auto' || sourceLanguage !== targetLanguage);

    if (needsTranslation) {
      const cacheKey = `${sourceLanguage}|${targetLanguage}|${cleanText}`;
      const cached = this.translationCache.get(cacheKey);
      if (cached) {
        translatedText = cached;
        translationSource = 'cache';
        options?.onTranslated?.(translatedText);
      } else {
        const res = await apiService.translateText({
          text: cleanText,
          sourceLanguage,
          targetLanguage
        });
        if (res.ok) {
          translatedText = res.data.translatedText;
          this.translationCache.set(cacheKey, translatedText);
          translationSource = res.data.cached ? 'cache' : 'sarvam';
          options?.onTranslated?.(translatedText);
        } else {
          translationSource = 'fallback';
          translationFailed = true;
          lastError = res.error;
        }
      }
    }

    if (seq !== this.speechSeq) {
      return {
        originalText: cleanText,
        translatedText,
        language: targetLanguage,
        engine: 'sarvam-tts',
        translationSource,
        translationFailed,
        error: lastError
      };
    }

    if (this.useSarvamAi && translatedText.length > 0) {
      const ttsRes = await apiService.synthesizeSpeech({
        text: translatedText,
        language: targetLanguage,
        pace: this.rate
      });

      if (seq !== this.speechSeq) {
        return {
          originalText: cleanText,
          translatedText,
          language: targetLanguage,
          engine: 'sarvam-tts',
          translationSource,
          translationFailed,
          error: lastError
        };
      }

      if (ttsRes.ok) {
        try {
          this.stopActiveAudio();
          await this.playBase64Audio(
            ttsRes.data.audioBase64,
            ttsRes.data.mimeType,
            options?.onEnd
          );
          return {
            originalText: cleanText,
            translatedText,
            language: targetLanguage,
            engine: 'sarvam-tts',
            translationSource,
            translationFailed,
            error: lastError
          };
        } catch (playErr: unknown) {
          lastError =
            lastError ||
            (playErr instanceof Error ? playErr.message : 'Audio playback blocked by browser');
        }
      } else {
        lastError = lastError || ttsRes.error;
      }
    }

    if (seq === this.speechSeq) {
      this.speakWithBrowserFallback(translatedText, options?.onEnd, targetLanguage);
    }

    return {
      originalText: cleanText,
      translatedText,
      language: targetLanguage,
      engine: 'browser-tts',
      translationSource,
      translationFailed,
      error: lastError
    };
  }
}

export const speechService = new SpeechAudioService();
