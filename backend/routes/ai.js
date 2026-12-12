const express = require('express');
const router = express.Router();
const {
  translateText,
  synthesizeSpeech,
  isSarvamConfigured,
  toSarvamLanguageCode
} = require('../services/sarvamService');

const SUPPORTED_LANGUAGES = [
  { code: 'en', bcp47: 'en-IN', label: 'English', nativeLabel: 'English' },
  { code: 'mr', bcp47: 'mr-IN', label: 'Marathi', nativeLabel: 'मराठी' },
  { code: 'hi', bcp47: 'hi-IN', label: 'Hindi', nativeLabel: 'हिन्दी' }
];

/**
 * GET /api/ai/status
 * Reports Sarvam AI configuration status and supported languages (never exposes API key).
 */
router.get('/status', (req, res) => {
  res.json({
    success: true,
    sarvamConfigured: isSarvamConfigured(),
    translateModel: process.env.SARVAM_TRANSLATE_MODEL || 'sarvam-translate:v1',
    ttsModel: process.env.SARVAM_TTS_MODEL || 'bulbul:v3',
    ttsSpeaker: process.env.SARVAM_TTS_SPEAKER || 'ritu',
    supportedLanguages: SUPPORTED_LANGUAGES
  });
});

/**
 * POST /api/ai/translate
 * Body: { text, sourceLanguage?: 'en'|'mr'|'hi'|'auto', targetLanguage?: 'en'|'mr'|'hi' }
 */
router.post('/translate', async (req, res) => {
  try {
    const { text, sourceLanguage = 'en', targetLanguage = 'mr' } = req.body || {};
    const result = await translateText({ text, sourceLanguage, targetLanguage });
    res.json({ success: true, data: result });
  } catch (err) {
    const status = err.statusCode || 500;
    res.status(status).json({
      success: false,
      code: err.code || 'TRANSLATE_ERROR',
      error: err.message
    });
  }
});

/**
 * POST /api/ai/tts
 * Body: { text, language?: 'en'|'mr'|'hi', pace?: number }
 */
router.post('/tts', async (req, res) => {
  try {
    const { text, language = 'mr', pace = 1.0 } = req.body || {};
    const result = await synthesizeSpeech({ text, language, pace });
    res.json({ success: true, data: result });
  } catch (err) {
    const status = err.statusCode || 500;
    res.status(status).json({
      success: false,
      code: err.code || 'TTS_ERROR',
      error: err.message
    });
  }
});

/**
 * POST /api/ai/translate-and-speak
 * Convenience endpoint that translates text and synthesizes speech in targetLanguage.
 * Body: { text, sourceLanguage?: string, targetLanguage?: string, pace?: number }
 */
router.post('/translate-and-speak', async (req, res) => {
  try {
    const {
      text,
      sourceLanguage = 'en',
      targetLanguage = 'mr',
      pace = 1.0
    } = req.body || {};

    if (!toSarvamLanguageCode(targetLanguage)) {
      return res.status(400).json({
        success: false,
        code: 'UNSUPPORTED_LANGUAGE',
        error: `Unsupported target language: ${targetLanguage}`
      });
    }

    const translation = await translateText({ text, sourceLanguage, targetLanguage });
    const tts = await synthesizeSpeech({
      text: translation.translatedText,
      language: targetLanguage,
      pace
    });

    res.json({
      success: true,
      data: {
        originalText: text,
        translatedText: translation.translatedText,
        sourceLanguage: translation.sourceLanguage,
        targetLanguage: translation.targetLanguage,
        audioBase64: tts.audioBase64,
        mimeType: tts.mimeType,
        cached: {
          translation: !!translation.cached,
          tts: !!tts.cached
        }
      }
    });
  } catch (err) {
    const status = err.statusCode || 500;
    res.status(status).json({
      success: false,
      code: err.code || 'TRANSLATE_TTS_ERROR',
      error: err.message
    });
  }
});

module.exports = router;
