/**
 * Sarvam AI Integration Service (Backend-only)
 * Handles AI-powered translation (https://api.sarvam.ai/translate)
 * and Text-to-Speech synthesis (https://api.sarvam.ai/text-to-speech).
 *
 * Security: Uses SARVAM_API_KEY from process.env only; never exposed to clients.
 */

const SARVAM_BASE_URL = 'https://api.sarvam.ai';
const DEFAULT_TRANSLATE_MODEL = process.env.SARVAM_TRANSLATE_MODEL || 'sarvam-translate:v1';
const DEFAULT_TTS_MODEL = process.env.SARVAM_TTS_MODEL || 'bulbul:v3';
const DEFAULT_TTS_SPEAKER = process.env.SARVAM_TTS_SPEAKER || 'ritu';

// Extensible mapping from Revoice app language codes to Sarvam BCP-47 codes
const LANGUAGE_CODE_MAP = {
  en: 'en-IN',
  mr: 'mr-IN',
  hi: 'hi-IN',
  'en-IN': 'en-IN',
  'mr-IN': 'mr-IN',
  'hi-IN': 'hi-IN'
};

// Bounded in-memory caches to reduce redundant API calls
const MAX_TRANSLATION_CACHE = 250;
const MAX_TTS_CACHE = 100;
const translationCache = new Map();
const ttsCache = new Map();

function setBoundedCache(cache, key, value, maxSize) {
  if (cache.has(key)) {
    cache.delete(key);
  } else if (cache.size >= maxSize) {
    const oldestKey = cache.keys().next().value;
    cache.delete(oldestKey);
  }
  cache.set(key, value);
}

function getSarvamApiKey() {
  return (process.env.SARVAM_API_KEY || '').trim();
}

function isSarvamConfigured() {
  return getSarvamApiKey().length > 0;
}

function toSarvamLanguageCode(lang) {
  if (!lang) return null;
  return LANGUAGE_CODE_MAP[lang] || LANGUAGE_CODE_MAP[String(lang).toLowerCase()] || null;
}

/**
 * Translate text using Sarvam AI POST /translate
 * Verified request format:
 *   Headers: api-subscription-key, Content-Type: application/json
 *   Body: { input, source_language_code, target_language_code, model }
 *   Response: { request_id, translated_text, source_language_code }
 */
async function translateText({ text, sourceLanguage = 'en', targetLanguage = 'mr' }) {
  const cleanText = typeof text === 'string' ? text.trim() : '';
  if (!cleanText) {
    const err = new Error('Text to translate cannot be empty.');
    err.statusCode = 400;
    err.code = 'EMPTY_INPUT';
    throw err;
  }

  const maxChars = DEFAULT_TRANSLATE_MODEL === 'mayura:v1' ? 1000 : 2000;
  if (cleanText.length > maxChars) {
    const err = new Error(`Text exceeds maximum length of ${maxChars} characters for ${DEFAULT_TRANSLATE_MODEL}.`);
    err.statusCode = 400;
    err.code = 'INPUT_TOO_LONG';
    throw err;
  }

  const sourceCode = sourceLanguage === 'auto' ? 'auto' : toSarvamLanguageCode(sourceLanguage);
  const targetCode = toSarvamLanguageCode(targetLanguage);

  if (!sourceCode || !targetCode) {
    const err = new Error(`Unsupported language pair: ${sourceLanguage} -> ${targetLanguage}`);
    err.statusCode = 400;
    err.code = 'UNSUPPORTED_LANGUAGE';
    throw err;
  }

  if (sourceCode === targetCode) {
    return {
      translatedText: cleanText,
      sourceLanguage: sourceCode,
      targetLanguage: targetCode,
      cached: true,
      requestId: null
    };
  }

  const cacheKey = `${sourceCode}|${targetCode}|${DEFAULT_TRANSLATE_MODEL}|${cleanText}`;
  if (translationCache.has(cacheKey)) {
    return {
      ...translationCache.get(cacheKey),
      cached: true
    };
  }

  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    const err = new Error('Sarvam AI API key is not configured on the server (SARVAM_API_KEY).');
    err.statusCode = 503;
    err.code = 'SARVAM_NOT_CONFIGURED';
    throw err;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(`${SARVAM_BASE_URL}/translate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-subscription-key': apiKey
      },
      body: JSON.stringify({
        input: cleanText,
        source_language_code: sourceCode,
        target_language_code: targetCode,
        model: DEFAULT_TRANSLATE_MODEL
      }),
      signal: controller.signal
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const msg = data?.error?.message || data?.message || data?.detail || `Sarvam AI translation failed (${response.status})`;
      const err = new Error(msg);
      err.statusCode = response.status === 403 ? 502 : response.status;
      err.code = response.status === 403 ? 'SARVAM_AUTH_ERROR' : 'SARVAM_API_ERROR';
      throw err;
    }

    if (!data || typeof data.translated_text !== 'string') {
      const err = new Error('Unexpected response format from Sarvam AI translate API.');
      err.statusCode = 502;
      err.code = 'SARVAM_INVALID_RESPONSE';
      throw err;
    }

    const result = {
      translatedText: data.translated_text,
      sourceLanguage: data.source_language_code || sourceCode,
      targetLanguage: targetCode,
      requestId: data.request_id || null,
      cached: false
    };

    setBoundedCache(translationCache, cacheKey, result, MAX_TRANSLATION_CACHE);
    return result;
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error('Sarvam AI translation request timed out.');
      timeoutErr.statusCode = 504;
      timeoutErr.code = 'SARVAM_TIMEOUT';
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Synthesize speech using Sarvam AI POST /text-to-speech
 * Verified request format:
 *   Headers: api-subscription-key, Content-Type: application/json
 *   Body: { text, target_language_code, model, speaker, pace, speech_sample_rate, output_audio_codec }
 *   Response: { request_id, audios: [base64String] }
 */
async function synthesizeSpeech({ text, language = 'mr', pace = 1.0 }) {
  const cleanText = typeof text === 'string' ? text.trim() : '';
  if (!cleanText) {
    const err = new Error('Text for speech synthesis cannot be empty.');
    err.statusCode = 400;
    err.code = 'EMPTY_INPUT';
    throw err;
  }

  if (cleanText.length > 2500) {
    const err = new Error('Text exceeds maximum length of 2500 characters for Sarvam TTS.');
    err.statusCode = 400;
    err.code = 'INPUT_TOO_LONG';
    throw err;
  }

  const targetCode = toSarvamLanguageCode(language);
  if (!targetCode) {
    const err = new Error(`Unsupported TTS language: ${language}`);
    err.statusCode = 400;
    err.code = 'UNSUPPORTED_LANGUAGE';
    throw err;
  }

  const numericPace = Number.isFinite(Number(pace))
    ? Math.min(2.0, Math.max(0.5, Number(pace)))
    : 1.0;

  const cacheKey = `${targetCode}|${DEFAULT_TTS_MODEL}|${DEFAULT_TTS_SPEAKER}|${numericPace.toFixed(2)}|${cleanText}`;
  if (ttsCache.has(cacheKey)) {
    return {
      ...ttsCache.get(cacheKey),
      cached: true
    };
  }

  const apiKey = getSarvamApiKey();
  if (!apiKey) {
    const err = new Error('Sarvam AI API key is not configured on the server (SARVAM_API_KEY).');
    err.statusCode = 503;
    err.code = 'SARVAM_NOT_CONFIGURED';
    throw err;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(`${SARVAM_BASE_URL}/text-to-speech`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-subscription-key': apiKey
      },
      body: JSON.stringify({
        text: cleanText,
        target_language_code: targetCode,
        model: DEFAULT_TTS_MODEL,
        speaker: DEFAULT_TTS_SPEAKER,
        pace: numericPace,
        speech_sample_rate: 22050,
        output_audio_codec: 'wav'
      }),
      signal: controller.signal
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const msg = data?.error?.message || data?.message || data?.detail || `Sarvam AI speech synthesis failed (${response.status})`;
      const err = new Error(msg);
      err.statusCode = response.status === 403 ? 502 : response.status;
      err.code = response.status === 403 ? 'SARVAM_AUTH_ERROR' : 'SARVAM_API_ERROR';
      throw err;
    }

    const audioBase64 = Array.isArray(data?.audios) ? data.audios[0] : null;
    if (!audioBase64 || typeof audioBase64 !== 'string') {
      const err = new Error('Sarvam AI text-to-speech returned no audio data.');
      err.statusCode = 502;
      err.code = 'SARVAM_INVALID_RESPONSE';
      throw err;
    }

    const result = {
      audioBase64,
      mimeType: 'audio/wav',
      language: targetCode,
      requestId: data.request_id || null,
      cached: false
    };

    setBoundedCache(ttsCache, cacheKey, result, MAX_TTS_CACHE);
    return result;
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error('Sarvam AI speech synthesis request timed out.');
      timeoutErr.statusCode = 504;
      timeoutErr.code = 'SARVAM_TIMEOUT';
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = {
  translateText,
  synthesizeSpeech,
  isSarvamConfigured,
  toSarvamLanguageCode
};
