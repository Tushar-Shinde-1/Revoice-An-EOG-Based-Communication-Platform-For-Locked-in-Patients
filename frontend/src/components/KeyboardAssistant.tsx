import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Volume2, Check, Sparkles, Languages } from 'lucide-react';
import { speechService } from '../services/speechService';
import { apiService, SUPPORTED_LANGUAGES } from '../services/apiService';
import type { SupportedLanguage } from '../services/apiService';
import { useLanguage } from '../i18n/LanguageContext';
import { TRANSLATIONS } from '../i18n/translations';

interface KeyboardAssistantProps {
  focusedIndex: number;
  triggerSelect: boolean;
  onSelectHandled: () => void;
  activeItemCount: (count: number) => void;
}

const WORD_DICTIONARIES: Record<SupportedLanguage, string[]> = {
  en: [
    'HELLO', 'HELP', 'HOW', 'HERE', 'HUNGRY', 'HURT',
    'THANK', 'THANKS', 'THE', 'THAT', 'THIS', 'THIRSTY', 'TIRED',
    'PLEASE', 'PAIN', 'PILLOW', 'POSITION', 'PHONE',
    'YES', 'NO', 'NEED', 'NURSE', 'NOT', 'NOW',
    'I', 'LOVE', 'YOU', 'LIKE', 'LATER', 'LITTLE',
    'WATER', 'WASHROOM', 'WANT', 'WHAT', 'WHEN', 'WHERE',
    'DOCTOR', 'MEDICINE', 'COLD', 'HOT', 'GOOD', 'BAD', 'FAMILY'
  ],
  mr: [
    'नमस्कार', 'मदत', 'पाणी', 'मला', 'माझे', 'माझी',
    'कृपया', 'धन्यवाद', 'दुखत', 'डोके', 'औषध', 'डॉक्टर', 'नर्स',
    'होय', 'नाही', 'जेवण', 'भात', 'सूप', 'थंडी', 'गरम',
    'पंखा', 'कंबल', 'उशी', 'बेड', 'झोप', 'थकवा',
    'कुटुंब', 'प्रेम', 'हात', 'चेहरा', 'आता', 'लवकर', 'स्वच्छतागृह'
  ],
  hi: [
    'नमस्ते', 'मदद', 'पानी', 'मुझे', 'मेरा', 'मेरी',
    'कृपया', 'धन्यवाद', 'दर्द', 'सिर', 'दवा', 'डॉक्टर', 'नर्स',
    'हाँ', 'नहीं', 'खाना', 'भोजन', 'सूप', 'ठंड', 'गर्मी',
    'पंखा', 'कंबल', 'तकिया', 'बिस्तर', 'नींद', 'थकान',
    'परिवार', 'प्यार', 'हाथ', 'चेहरा', 'अभी', 'जल्दी', 'वॉशरूम'
  ]
};

type KeyboardItem =
  | { kind: 'char'; value: string; display?: string; group?: 'vowel' | 'matra' | 'consonant' }
  | { kind: 'space' }
  | { kind: 'del' }
  | { kind: 'clear' }
  | { kind: 'speak' };

const ENGLISH_LAYOUT: KeyboardItem[] = [
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(
    (ch): KeyboardItem => ({ kind: 'char', value: ch, group: 'consonant' })
  ),
  { kind: 'space' },
  { kind: 'del' },
  { kind: 'clear' },
  { kind: 'speak' }
];

const DEVANAGARI_VOWELS: KeyboardItem[] = [
  'अ', 'आ', 'इ', 'ई', 'उ', 'ऊ', 'ए', 'ऐ', 'ओ', 'औ'
].map((ch) => ({ kind: 'char', value: ch, group: 'vowel' }));

const COMMON_MATRAS: KeyboardItem[] = [
  { kind: 'char', value: 'ा', display: '◌ा', group: 'matra' },
  { kind: 'char', value: 'ि', display: '◌ि', group: 'matra' },
  { kind: 'char', value: 'ी', display: '◌ी', group: 'matra' },
  { kind: 'char', value: 'ु', display: '◌ु', group: 'matra' },
  { kind: 'char', value: 'ू', display: '◌ू', group: 'matra' },
  { kind: 'char', value: 'े', display: '◌े', group: 'matra' },
  { kind: 'char', value: 'ै', display: '◌ै', group: 'matra' },
  { kind: 'char', value: 'ो', display: '◌ो', group: 'matra' },
  { kind: 'char', value: 'ौ', display: '◌ौ', group: 'matra' },
  { kind: 'char', value: 'ं', display: '◌ं', group: 'matra' },
  { kind: 'char', value: '्', display: '◌्', group: 'matra' }
];

const MARATHI_LAYOUT: KeyboardItem[] = [
  ...DEVANAGARI_VOWELS,
  ...COMMON_MATRAS,
  { kind: 'char', value: 'ः', display: '◌ः', group: 'matra' },
  ...[
    'क', 'ख', 'ग', 'घ',
    'च', 'छ', 'ज', 'झ',
    'ट', 'ठ', 'ड', 'ढ', 'ण',
    'त', 'थ', 'द', 'ध', 'न',
    'प', 'फ', 'ब', 'भ', 'म',
    'य', 'र', 'ल', 'व',
    'श', 'ष', 'स', 'ह', 'ळ',
    'क्ष', 'ज्ञ'
  ].map((ch): KeyboardItem => ({ kind: 'char', value: ch, group: 'consonant' })),
  { kind: 'space' },
  { kind: 'del' },
  { kind: 'clear' },
  { kind: 'speak' }
];

const HINDI_LAYOUT: KeyboardItem[] = [
  ...DEVANAGARI_VOWELS,
  ...COMMON_MATRAS,
  { kind: 'char', value: 'ँ', display: '◌ँ', group: 'matra' },
  ...[
    'क', 'ख', 'ग', 'घ',
    'च', 'छ', 'ज', 'झ',
    'ट', 'ठ', 'ड', 'ढ', 'ण',
    'त', 'थ', 'द', 'ध', 'न',
    'प', 'फ', 'ब', 'भ', 'म',
    'य', 'र', 'ल', 'व',
    'श', 'ष', 'स', 'ह',
    'क्ष', 'त्र', 'ज्ञ'
  ].map((ch): KeyboardItem => ({ kind: 'char', value: ch, group: 'consonant' })),
  { kind: 'space' },
  { kind: 'del' },
  { kind: 'clear' },
  { kind: 'speak' }
];

const KEYBOARD_LAYOUTS: Record<SupportedLanguage, KeyboardItem[]> = {
  en: ENGLISH_LAYOUT,
  mr: MARATHI_LAYOUT,
  hi: HINDI_LAYOUT
};

function hasDevanagari(str: string): boolean {
  return /[\u0900-\u097F]/.test(str);
}

function hasLatin(str: string): boolean {
  return /[A-Za-z]/.test(str);
}

export const KeyboardAssistant: React.FC<KeyboardAssistantProps> = ({
  focusedIndex,
  triggerSelect,
  onSelectHandled,
  activeItemCount
}) => {
  const { language, dict, format } = useLanguage();
  const [text, setText] = useState<string>('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [lastActionToast, setLastActionToast] = useState<string | null>(null);
  const [translatedPreview, setTranslatedPreview] = useState<string | null>(null);
  const [translationMeta, setTranslationMeta] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState<boolean>(false);

  const activeLayout = useMemo(() => KEYBOARD_LAYOUTS[language], [language]);
  const activeLangMeta = SUPPORTED_LANGUAGES.find((l) => l.code === language);
  const isDevanagariLayout = language === 'mr' || language === 'hi';

  useEffect(() => {
    activeItemCount(activeLayout.length);
  }, [activeLayout.length, activeItemCount]);

  // Clear stale preview when global language switches
  useEffect(() => {
    setTranslatedPreview(null);
    setTranslationMeta(null);
  }, [language]);

  // Update suggestions in the active language as the patient types
  useEffect(() => {
    const words = text.trim().split(' ');
    const currentWord = words[words.length - 1] || '';

    if (currentWord.length >= 1) {
      const normalized = language === 'en' ? currentWord.toUpperCase() : currentWord;
      const dictionary = WORD_DICTIONARIES[language];
      const matched = dictionary.filter((w) => w.startsWith(normalized)).slice(0, 5);
      setSuggestions(matched);
    } else {
      setSuggestions([]);
    }
  }, [text, language]);

  const speakAndSend = useCallback(async () => {
    const phrase = text.trim();
    if (!phrase) return;

    const alreadyInTargetScript =
      (isDevanagariLayout && hasDevanagari(phrase) && !hasLatin(phrase)) ||
      (language === 'en' && hasLatin(phrase) && !hasDevanagari(phrase));

    setLastActionToast(format(dict.keyboard.spokenPrefix, { text: phrase }));

    let result;
    if (alreadyInTargetScript) {
      result = await speechService.speakLocalized(phrase, {
        targetLanguage: language
      });
      setTranslatedPreview(language !== 'en' ? phrase : null);
      setTranslationMeta(result.error ? `${result.engine}: ${result.error}` : result.engine);
    } else {
      setIsTranslating(true);
      result = await speechService.speakMultilingual(phrase, {
        sourceLanguage: 'auto',
        targetLanguage: language,
        onTranslated: (translated) => {
          setTranslatedPreview(translated);
        }
      });
      setIsTranslating(false);

      if (result.translationFailed) {
        setTranslatedPreview(null);
        setTranslationMeta(
          format(dict.keyboard.translationFailedNote, {
            reason: result.error || 'Error'
          })
        );
      } else if (result.translatedText && result.translatedText !== phrase) {
        setTranslatedPreview(result.translatedText);
        setLastActionToast(format(dict.keyboard.spokenPrefix, { text: result.translatedText }));
        setTranslationMeta(
          result.error
            ? `${result.engine} (${result.error})`
            : `${result.engine} • ${result.translationSource}`
        );
      } else {
        setTranslatedPreview(result.translatedText);
        setTranslationMeta(result.error ? `${result.engine}: ${result.error}` : result.engine);
      }
    }

    await apiService.createRequest({
      category: 'keyboard',
      label: dict.keyboard.eyeTypedLabel,
      speechText: phrase,
      translatedText: result.translatedText !== phrase ? result.translatedText : '',
      language: result.language,
      urgency: 'normal',
      triggerMethod: 'triple_blink'
    });

    setTimeout(() => setLastActionToast(null), 4500);
  }, [text, language, isDevanagariLayout, dict, format]);

  const handleKeyAction = useCallback(
    (item: KeyboardItem) => {
      speechService.playSelectionTone();

      if (item.kind === 'space') {
        setText((prev) => prev + ' ');
      } else if (item.kind === 'del') {
        setText((prev) => [...prev].slice(0, -1).join(''));
      } else if (item.kind === 'clear') {
        setText('');
        setTranslatedPreview(null);
        setTranslationMeta(null);
        speechService.playTone(300, 0.1, 'sawtooth');
      } else if (item.kind === 'speak') {
        if (text.trim()) {
          speakAndSend();
        } else {
          speechService.speakLocalized(dict.keyboard.typeFirstPrompt, { targetLanguage: language });
        }
      } else {
        setText((prev) => prev + item.value);
      }
    },
    [text, speakAndSend, dict, language]
  );

  // Handle Triple Blink selection
  useEffect(() => {
    if (!triggerSelect) return;

    const selectedItem = activeLayout[focusedIndex];
    if (selectedItem) {
      handleKeyAction(selectedItem);
    }

    onSelectHandled();
  }, [triggerSelect, focusedIndex, activeLayout, handleKeyAction, onSelectHandled]);

  const previewTranslationOnly = async () => {
    const phrase = text.trim();
    if (!phrase) return;
    setIsTranslating(true);
    const res = await apiService.translateText({
      text: phrase,
      sourceLanguage: 'auto',
      targetLanguage: language
    });
    setIsTranslating(false);
    if (res.ok) {
      setTranslatedPreview(res.data.translatedText);
      setTranslationMeta(res.data.cached ? 'Sarvam Translate (cached)' : 'Sarvam Translate');
    } else {
      setTranslatedPreview(null);
      setTranslationMeta(format(dict.keyboard.translationFailedNote, { reason: res.error }));
    }
  };

  const insertSuggestion = (word: string) => {
    speechService.playSelectionTone();
    const words = text.trim().split(' ');
    words.pop();
    words.push(word);
    setText(words.join(' ') + ' ');
  };

  const insertPhrase = async (phraseIdx: number) => {
    speechService.playSelectionTone();
    const localizedPhrase = dict.keyboard.quickPhrases[phraseIdx];
    const englishPhrase = TRANSLATIONS.en.keyboard.quickPhrases[phraseIdx];
    setText(localizedPhrase);
    setTranslatedPreview(language !== 'en' ? localizedPhrase : null);
    setLastActionToast(format(dict.keyboard.spokenPrefix, { text: localizedPhrase }));

    const result = await speechService.speakLocalized(localizedPhrase, {
      targetLanguage: language
    });

    setTranslationMeta(result.error ? `${result.engine}: ${result.error}` : result.engine);

    await apiService.createRequest({
      category: 'keyboard',
      label: dict.keyboard.eyeTypedLabel,
      speechText: englishPhrase,
      translatedText: language !== 'en' ? localizedPhrase : '',
      language,
      urgency: 'normal',
      triggerMethod: 'triple_blink'
    });

    setTimeout(() => setLastActionToast(null), 4500);
  };

  const getKeyDisplayLabel = (item: KeyboardItem): string => {
    if (item.kind === 'char') return item.display || item.value;
    if (item.kind === 'space') return dict.keyboard.utilityKeys.SPACE;
    if (item.kind === 'del') return dict.keyboard.utilityKeys.DEL;
    if (item.kind === 'clear') return dict.keyboard.utilityKeys.CLEAR;
    return dict.keyboard.utilityKeys.SPEAK;
  };

  return (
    <div className="w-full flex flex-col h-full gap-4">
      {/* Typed Output Display Screen */}
      <div className="p-4 md:p-5 rounded-2xl bg-slate-900/90 border-2 border-cyan-500/40 shadow-xl flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs md:text-sm font-semibold text-slate-400">
          <span className="flex items-center gap-1.5 text-cyan-400">
            <Volume2 size={16} /> {dict.keyboard.displayTitle} ({activeLangMeta?.nativeLabel})
          </span>
          <div className="flex items-center gap-3">
            {language !== 'en' && text.trim().length > 0 && hasLatin(text) && (
              <button
                onClick={previewTranslationOnly}
                disabled={isTranslating}
                className="px-2.5 py-1 rounded-lg bg-purple-950/60 hover:bg-purple-900/70 border border-purple-500/40 text-purple-300 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-all"
              >
                <Languages size={13} />
                {isTranslating
                  ? dict.keyboard.translating
                  : format(dict.keyboard.translateBtn, {
                      lang: activeLangMeta?.nativeLabel || language
                    })}
              </button>
            )}
            <span>{format(dict.keyboard.charactersCount, { count: [...text].length })}</span>
          </div>
        </div>

        <div className="min-h-[60px] md:min-h-[72px] flex items-center px-4 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-2xl md:text-3xl font-mono text-cyan-200 tracking-wide break-words">
          {text || (
            <span className="text-slate-600 font-sans text-lg md:text-2xl font-normal">
              {dict.keyboard.placeholder}
            </span>
          )}
        </div>

        {/* Translation / Speech Output Preview */}
        {(translatedPreview || translationMeta) && (
          <div className="px-3.5 py-2 rounded-xl bg-purple-950/30 border border-purple-500/30 flex flex-wrap items-center justify-between gap-2 text-xs md:text-sm">
            <div className="flex items-center gap-2 text-purple-200">
              <Languages size={15} className="text-purple-400 shrink-0" />
              <span className="font-semibold text-purple-300">
                {format(dict.keyboard.translatedLabel, {
                  lang: activeLangMeta?.label || language
                })}
              </span>
              <span className="font-medium text-white">{translatedPreview || '—'}</span>
            </div>
            {translationMeta && (
              <span className="text-[11px] font-mono text-slate-400">{translationMeta}</span>
            )}
          </div>
        )}

        {/* Live Word Predictions */}
        {suggestions.length > 0 && (
          <div className="flex items-center gap-2 pt-1 overflow-x-auto">
            <span className="text-xs text-slate-400 font-medium">
              {dict.keyboard.suggestionsLabel}
            </span>
            {suggestions.map((sug, i) => (
              <button
                key={i}
                onClick={() => insertSuggestion(sug)}
                className="px-3 py-1 rounded-lg bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 font-mono text-sm hover:bg-cyan-900/80 cursor-pointer transition-all"
              >
                + {sug}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Toast Notification */}
      {lastActionToast && (
        <div className="py-2.5 px-4 rounded-xl bg-emerald-500/20 border border-emerald-400 text-emerald-300 font-bold flex items-center justify-center gap-2 text-sm md:text-base animate-pulse">
          <Check size={18} /> {lastActionToast}
        </div>
      )}

      {/* Virtual Eye Keyboard Grid (adapts layout to active global language) */}
      <div
        className={`grid gap-2 sm:gap-2.5 flex-1 items-stretch ${
          isDevanagariLayout
            ? 'grid-cols-5 sm:grid-cols-6 md:grid-cols-10'
            : 'grid-cols-6'
        }`}
      >
        {activeLayout.map((item, idx) => {
          const isFocused = focusedIndex === idx;
          const label = getKeyDisplayLabel(item);
          const isUtility = item.kind !== 'char';

          let keyColorClass = 'bg-slate-900/70 border-slate-700/60 text-white';
          if (item.kind === 'speak')
            keyColorClass = 'bg-emerald-950/50 border-emerald-500/50 text-emerald-300 font-bold';
          else if (item.kind === 'del')
            keyColorClass = 'bg-amber-950/40 border-amber-500/50 text-amber-300';
          else if (item.kind === 'clear')
            keyColorClass = 'bg-rose-950/40 border-rose-500/50 text-rose-300';
          else if (item.kind === 'space')
            keyColorClass = 'bg-blue-950/40 border-blue-500/50 text-blue-300';
          else if (item.group === 'vowel')
            keyColorClass = 'bg-sky-950/40 border-sky-500/40 text-sky-200';
          else if (item.group === 'matra')
            keyColorClass = 'bg-violet-950/40 border-violet-500/40 text-violet-200';

          const sizeClass = isDevanagariLayout
            ? isUtility
              ? 'p-2 md:p-2.5 text-xs md:text-sm'
              : 'p-2 md:p-2.5 text-lg md:text-xl'
            : 'p-3 md:p-4 text-base md:text-xl';

          return (
            <div
              key={`${language}-${item.kind === 'char' ? item.value : item.kind}`}
              onClick={() => handleKeyAction(item)}
              className={`
                relative rounded-xl flex items-center justify-center text-center cursor-pointer select-none
                border-2 transition-all duration-200 font-bold font-mono
                ${sizeClass}
                ${keyColorClass}
                ${isFocused ? 'eye-focus-active !border-cyan-300 !scale-105' : 'hover:border-slate-500'}
              `}
            >
              {isFocused && (
                <div className="absolute -top-2.5 px-2 py-0.2 rounded-full bg-cyan-400 text-slate-950 font-black text-[10px] tracking-wider shadow">
                  {dict.keyboard.keyBadge}
                </div>
              )}
              {label}
            </div>
          );
        })}
      </div>

      {/* Quick Phrase Shortcuts */}
      <div className="p-3 rounded-xl bg-slate-900/50 border border-slate-800">
        <div className="text-xs text-slate-400 mb-2 font-medium flex items-center gap-1.5">
          <Sparkles size={14} className="text-amber-400" />
          <span>{dict.keyboard.quickPhrasesTitle}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {dict.keyboard.quickPhrases.map((phrase, idx) => (
            <button
              key={idx}
              onClick={() => insertPhrase(idx)}
              className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-cyan-900/40 border border-slate-700 hover:border-cyan-500/40 text-slate-300 text-xs md:text-sm font-medium transition-all cursor-pointer"
            >
              "{phrase}"
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
