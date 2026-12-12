import React, { useState, useEffect } from 'react';
import { Volume2, Check, Sparkles } from 'lucide-react';
import { speechService } from '../services/speechService';
import { apiService } from '../services/apiService';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../i18n/translations';

interface KeyboardAssistantProps {
  lang: Language;
  focusedIndex: number;
  triggerSelect: boolean;
  onSelectHandled: () => void;
  activeItemCount: (count: number) => void;
}

const COMMON_WORDS_DICTIONARY = [
  'HELLO', 'HELP', 'HOW', 'HERE', 'HUNGRY', 'HURT',
  'THANK', 'THANKS', 'THE', 'THAT', 'THIS', 'THIRSTY', 'TIRED',
  'PLEASE', 'PAIN', 'PILLOW', 'POSITION', 'PHONE',
  'YES', 'NO', 'NEED', 'NURSE', 'NOT', 'NOW',
  'I', 'LOVE', 'YOU', 'LIKE', 'LATER', 'LITTLE',
  'WATER', 'WASHROOM', 'WANT', 'WHAT', 'WHEN', 'WHERE',
  'DOCTOR', 'MEDICINE', 'COLD', 'HOT', 'GOOD', 'BAD', 'FAMILY'
];

const MARATHI_WORDS_DICTIONARY = [
  'मला', 'पाणी', 'जेवण', 'औषध', 'मदत', 'डॉक्टर', 'नर्स', 'उशी',
  'पांघरूण', 'पंखा', 'थंडी', 'गरम', 'धन्यवाद', 'होय', 'नाही',
  'वेदना', 'डोके', 'झोप', 'स्वच्छतागृह', 'कुटुंब', 'कृपया'
];

// English layout: 3 rows of 11 columns with SPACE at the end of every row
const ENGLISH_KEYBOARD_KEYS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'SPACE',
  'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'SPACE',
  'U', 'V', 'W', 'X', 'Y', 'Z', 'DEL', 'CLEAR', 'SPEAK', 'SPACE'
];

// Marathi (Devanagari) layout: 3 rows of 17 columns with SPACE at the end of every row
const MARATHI_KEYBOARD_KEYS = [
  'अ', 'आ', 'इ', 'ई', 'उ', 'ए', 'ओ', 'ा', 'ि', 'ी', 'ु', 'ू', 'े', 'ै', 'ो', 'ौ', 'SPACE',
  'ं', '्', 'क', 'ख', 'ग', 'घ', 'च', 'ज', 'ट', 'ड', 'त', 'थ', 'द', 'ध', 'न', 'प', 'SPACE',
  'फ', 'ब', 'भ', 'म', 'य', 'र', 'ल', 'व', 'श', 'स', 'ह', 'ळ', 'DEL', 'CLEAR', 'SPEAK', 'SPACE'
];

export const KeyboardAssistant: React.FC<KeyboardAssistantProps> = ({
  lang,
  focusedIndex,
  triggerSelect,
  onSelectHandled,
  activeItemCount
}) => {
  const t = TRANSLATIONS[lang].keyboard;
  const activeKeys = lang === 'mr' ? MARATHI_KEYBOARD_KEYS : ENGLISH_KEYBOARD_KEYS;
  const [text, setText] = useState<string>('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [lastActionToast, setLastActionToast] = useState<string | null>(null);

  // Keep activeKeys first; append word & quick phrase suggestions after for EOG selection
  const totalSelectableCount = activeKeys.length + suggestions.length + t.quickPhrases.length;

  useEffect(() => {
    activeItemCount(totalSelectableCount);
  }, [totalSelectableCount, activeItemCount]);

  // Update word + sentence predictions from UX history + general actions (+ LLM if configured)
  useEffect(() => {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/) : [];
    const hasTrailingSpace = /\s$/.test(text);
    const currentWord = !hasTrailingSpace && words.length > 0 ? words[words.length - 1].toUpperCase() : '';

    // Instant local prefix fallback so UI feels immediate
    if (currentWord.length >= 1) {
      const dict = lang === 'mr' ? MARATHI_WORDS_DICTIONARY : COMMON_WORDS_DICTIONARY;
      const matched = dict.filter(w => w.startsWith(currentWord) && w !== currentWord).slice(0, 4);
      setSuggestions(matched);
    }

    const timer = setTimeout(async () => {
      if (lang === 'mr') {
        if (!currentWord) {
          setSuggestions(['मला', 'पाणी', 'मदत', 'औषध', 'धन्यवाद']);
        }
        return;
      }
      const res = await apiService.getKeyboardRecommendations(text);
      if (res.wordSuggestions.length > 0) {
        setSuggestions(res.wordSuggestions);
      } else if (!currentWord) {
        setSuggestions(['I', 'PLEASE', 'WATER', 'NEED', 'HELP']);
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [text, lang]);

  // Handle Double/Triple Blink selection across keys + word suggestions + quick phrases
  useEffect(() => {
    if (!triggerSelect) return;

    if (focusedIndex < activeKeys.length) {
      const selectedKey = activeKeys[focusedIndex];
      if (selectedKey) handleKeyAction(selectedKey);
    } else if (focusedIndex < activeKeys.length + suggestions.length) {
      const word = suggestions[focusedIndex - activeKeys.length];
      if (word) insertSuggestion(word);
    } else {
      const quickIdx = focusedIndex - activeKeys.length - suggestions.length;
      const phrase = t.quickPhrases[quickIdx];
      if (phrase) insertPhrase(phrase);
    }

    onSelectHandled();
  }, [triggerSelect]);

  const handleKeyAction = (key: string) => {
    speechService.playSelectionTone();

    if (key === 'SPACE') {
      setText(prev => prev + ' ');
    } else if (key === 'DEL') {
      setText(prev => prev.slice(0, -1));
    } else if (key === 'CLEAR') {
      setText('');
      speechService.playTone(300, 0.1, 'sawtooth');
    } else if (key === 'SPEAK') {
      if (text.trim()) {
        speakAndSend();
      } else {
        speechService.speak(t.typeFirst);
      }
    } else {
      // Normal character
      setText(prev => prev + key);
    }
  };

  const speakAndSend = async () => {
    const phrase = text.trim();
    if (!phrase) return;

    speechService.speak(phrase);
    setLastActionToast(`${t.spokenToast} "${phrase}"`);

    await apiService.createRequest({
      category: 'keyboard',
      label: 'Eye-Typed Message',
      speechText: phrase,
      urgency: 'normal',
      triggerMethod: 'triple_blink'
    });

    setTimeout(() => setLastActionToast(null), 4000);
  };

  const insertSuggestion = (word: string) => {
    speechService.playSelectionTone();
    if (!text.trim() || /\s$/.test(text)) {
      setText(prev => prev + word + ' ');
    } else {
      const words = text.trim().split(/\s+/);
      words.pop(); // replace partial prefix
      words.push(word);
      setText(words.join(' ') + ' ');
    }
  };

  const insertPhrase = async (phrase: string) => {
    speechService.playSelectionTone();
    setText(phrase);
    speechService.speak(phrase);
    setLastActionToast(`${t.spokenToast} "${phrase}"`);
    await apiService.createRequest({
      category: 'keyboard',
      label: 'Eye-Typed Message',
      speechText: phrase,
      urgency: 'normal',
      triggerMethod: 'triple_blink'
    });
    setTimeout(() => setLastActionToast(null), 4000);
  };

  return (
    <div className="w-full flex flex-col h-full gap-4">
      {/* Typed Output Display Screen */}
      <div className="p-4 md:p-5 rounded-2xl bg-surface border-2 border-teal-600 shadow-sm flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs md:text-sm font-semibold text-secondary">
          <span className="flex items-center gap-1.5 text-teal-800">
            <Volume2 size={16} /> {t.title}
          </span>
          <span>{text.length} {t.chars}</span>
        </div>

        <div className="min-h-[60px] md:min-h-[72px] flex items-center px-4 py-2 rounded-xl bg-inset border border-hairline text-2xl md:text-3xl font-mono text-ink tracking-wide break-words">
          {text || (
            <span className="text-muted font-sans text-xl md:text-2xl font-normal">
              {t.placeholder}
            </span>
          )}
        </div>

        {/* Live Word Predictions (UX History + General + LLM) */}
        {suggestions.length > 0 && (
          <div className="flex items-center gap-2 pt-1 overflow-x-auto">
            <span className="text-xs text-secondary font-medium shrink-0">{t.wordSuggestions}</span>
            {suggestions.map((sug, i) => {
              const isWordFocused = focusedIndex === activeKeys.length + i;
              return (
                <button
                  key={i}
                  onClick={() => insertSuggestion(sug)}
                  className={`px-3 py-1 rounded-lg border font-mono text-sm cursor-pointer transition-all shrink-0 ${
                    isWordFocused
                      ? 'eye-focus-active text-teal-800 font-bold'
                      : 'bg-teal-50 border-teal-200 text-teal-800 hover:bg-teal-100'
                  }`}
                >
                  + {sug}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Toast Notification */}
      {lastActionToast && (
        <div className="py-2.5 px-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 font-bold flex items-center justify-center gap-2 text-sm md:text-base">
          <Check size={18} /> {lastActionToast}
        </div>
      )}

      {/* Virtual Eye Keyboard Grid (3 compact rows) */}
      <div className={`grid ${lang === 'mr' ? 'grid-cols-17' : 'grid-cols-11'} gap-1.5 items-stretch`}>
        {activeKeys.map((key, idx) => {
          const isFocused = focusedIndex === idx;
          const isSpeak = key === 'SPEAK';
          const isDel = key === 'DEL';
          const isClear = key === 'CLEAR';
          const isSpace = key === 'SPACE';
          const isUtility = isSpeak || isDel || isClear || isSpace;

          let keyColorClass = 'bg-surface border-hairline text-ink hover:border-strong';
          if (isSpeak) keyColorClass = 'col-span-2 bg-emerald-50 border-emerald-300 text-emerald-800 font-bold';
          else if (isDel) keyColorClass = 'bg-amber-50 border-amber-300 text-amber-800';
          else if (isClear) keyColorClass = 'bg-rose-50 border-rose-300 text-rose-700';
          else if (isSpace) keyColorClass = 'bg-blue-50 border-blue-300 text-blue-700';

          return (
            <div
              key={`${key}-${idx}`}
              onClick={() => handleKeyAction(key)}
              className={`
                relative px-1.5 py-2 md:px-2 md:py-2.5 rounded-xl flex items-center justify-center text-center cursor-pointer select-none
                border-2 transition-all duration-200 font-black font-mono shadow-xs
                ${keyColorClass}
                ${isFocused ? 'eye-focus-active' : ''}
              `}
            >
              {isFocused && (
                <div className="absolute -top-2.5 px-2 py-0.5 rounded-full bg-teal-600 text-white font-bold text-[10px] tracking-wider shadow-xs">
                  KEY
                </div>
              )}
              <span className={isUtility ? 'text-xs md:text-base font-extrabold whitespace-nowrap' : 'text-xl md:text-2xl font-black'}>
                {t.keyLabels[key] || key}
              </span>
            </div>
          );
        })}
      </div>

      {/* Quick Phrase Shortcuts (Caregiver / Patient presets) */}
      <div className="p-3 rounded-xl bg-surface border border-hairline">
        <div className="text-sm md:text-base text-secondary mb-2.5 font-bold flex items-center gap-1.5">
          <Sparkles size={16} className="text-amber-700" />
          <span>{t.quickPhrasesTitle}</span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {t.quickPhrases.map((phrase, idx) => {
            const isQuickFocused = focusedIndex === activeKeys.length + suggestions.length + idx;
            return (
              <button
                key={idx}
                onClick={() => insertPhrase(phrase)}
                className={`px-4 py-2 rounded-xl border-2 text-base md:text-lg font-bold transition-all cursor-pointer ${
                  isQuickFocused
                    ? 'eye-focus-active text-teal-800 font-extrabold'
                    : 'bg-inset hover:bg-teal-50 border-hairline hover:border-teal-600 text-ink'
                }`}
              >
                "{phrase}"
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
