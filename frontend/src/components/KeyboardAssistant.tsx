import React, { useState, useEffect } from 'react';
import { Volume2, Check, Sparkles } from 'lucide-react';
import { speechService } from '../services/speechService';
import { apiService } from '../services/apiService';

interface KeyboardAssistantProps {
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

const QUICK_PHRASES = [
  'I love you',
  'Thank you for caring',
  'Please adjust my pillow',
  'I am tired, want to sleep',
  'Can we open the window?',
  'What time is it?'
];

// Layout with rows of letters, utility keys
const KEYBOARD_KEYS = [
  'A', 'B', 'C', 'D', 'E', 'F',
  'G', 'H', 'I', 'J', 'K', 'L',
  'M', 'N', 'O', 'P', 'Q', 'R',
  'S', 'T', 'U', 'V', 'W', 'X',
  'Y', 'Z', 'SPACE', 'DEL', 'CLEAR', 'SPEAK'
];

export const KeyboardAssistant: React.FC<KeyboardAssistantProps> = ({
  focusedIndex,
  triggerSelect,
  onSelectHandled,
  activeItemCount
}) => {
  const [text, setText] = useState<string>('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [sentenceSuggestions, setSentenceSuggestions] = useState<string[]>([
    'I need some water please.',
    'Please adjust my pillow, it is uncomfortable.',
    'I am feeling cold, please put a blanket on me.',
    'Thank you very much for taking care of me.'
  ]);
  const [recSource, setRecSource] = useState<string>('ux+general');
  const [lastActionToast, setLastActionToast] = useState<string | null>(null);

  // Keep KEYBOARD_KEYS at indices 0..29; append word & sentence suggestions after for EOG selection
  const totalSelectableCount = KEYBOARD_KEYS.length + suggestions.length + sentenceSuggestions.length;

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
      const matched = COMMON_WORDS_DICTIONARY.filter(w => w.startsWith(currentWord) && w !== currentWord).slice(0, 4);
      setSuggestions(matched);
    }

    const timer = setTimeout(async () => {
      const res = await apiService.getKeyboardRecommendations(text);
      if (res.wordSuggestions.length > 0) {
        setSuggestions(res.wordSuggestions);
      } else if (!currentWord) {
        setSuggestions(['I', 'PLEASE', 'WATER', 'NEED', 'HELP']);
      }
      if (res.sentenceSuggestions.length > 0) {
        setSentenceSuggestions(res.sentenceSuggestions);
      }
      if (res.source) {
        setRecSource(res.source);
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [text]);

  // Handle Triple Blink selection across keys + word suggestions + sentence suggestions
  useEffect(() => {
    if (!triggerSelect) return;

    if (focusedIndex < KEYBOARD_KEYS.length) {
      const selectedKey = KEYBOARD_KEYS[focusedIndex];
      if (selectedKey) handleKeyAction(selectedKey);
    } else if (focusedIndex < KEYBOARD_KEYS.length + suggestions.length) {
      const word = suggestions[focusedIndex - KEYBOARD_KEYS.length];
      if (word) insertSuggestion(word);
    } else {
      const sentIdx = focusedIndex - KEYBOARD_KEYS.length - suggestions.length;
      const sentence = sentenceSuggestions[sentIdx];
      if (sentence) insertPhrase(sentence);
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
        speechService.speak('Please type something first.');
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
    setLastActionToast(`Spoken: "${phrase}"`);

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
    setLastActionToast(`Spoken: "${phrase}"`);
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
            <Volume2 size={16} /> Eye-Typed Message Display
          </span>
          <span>{text.length} characters</span>
        </div>

        <div className="min-h-[60px] md:min-h-[72px] flex items-center px-4 py-2 rounded-xl bg-inset border border-hairline text-2xl md:text-3xl font-mono text-ink tracking-wide break-words">
          {text || (
            <span className="text-muted font-sans text-xl md:text-2xl font-normal">
              Look Left / Right to navigate keys • Triple-Blink to type...
            </span>
          )}
        </div>

        {/* Live Word Predictions (UX History + General + LLM) */}
        {suggestions.length > 0 && (
          <div className="flex items-center gap-2 pt-1 overflow-x-auto">
            <span className="text-xs text-secondary font-medium shrink-0">Word Suggestions:</span>
            {suggestions.map((sug, i) => {
              const isWordFocused = focusedIndex === KEYBOARD_KEYS.length + i;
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

      {/* Virtual Eye Keyboard Grid */}
      <div className="grid grid-cols-6 gap-2 sm:gap-2.5 md:gap-3 flex-1 items-stretch">
        {KEYBOARD_KEYS.map((key, idx) => {
          const isFocused = focusedIndex === idx;
          const isSpeak = key === 'SPEAK';
          const isDel = key === 'DEL';
          const isClear = key === 'CLEAR';
          const isSpace = key === 'SPACE';

          let keyColorClass = 'bg-surface border-hairline text-ink hover:border-strong';
          if (isSpeak) keyColorClass = 'bg-emerald-50 border-emerald-300 text-emerald-800 font-bold';
          else if (isDel) keyColorClass = 'bg-amber-50 border-amber-300 text-amber-800';
          else if (isClear) keyColorClass = 'bg-rose-50 border-rose-300 text-rose-700';
          else if (isSpace) keyColorClass = 'bg-blue-50 border-blue-300 text-blue-700';

          return (
            <div
              key={key}
              onClick={() => handleKeyAction(key)}
              className={`
                relative p-3 md:p-4 rounded-xl flex items-center justify-center text-center cursor-pointer select-none
                border-2 transition-all duration-200 text-lg md:text-2xl font-bold font-mono shadow-xs
                ${keyColorClass}
                ${isFocused ? 'eye-focus-active' : ''}
              `}
            >
              {isFocused && (
                <div className="absolute -top-2.5 px-2 py-0.5 rounded-full bg-teal-600 text-white font-bold text-[10px] tracking-wider shadow-xs">
                  KEY
                </div>
              )}
              {key}
            </div>
          );
        })}
      </div>

      {/* Recommended Sentences (UX History + General Actions) */}
      <div className="p-3 rounded-xl bg-teal-50 border border-teal-200">
        <div className="text-xs text-teal-800 mb-2 font-semibold flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5">
            <Sparkles size={14} className="text-teal-700" />
            Recommended Sentences (UX + General Actions):
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-surface text-secondary border border-hairline font-mono">
            {recSource}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {sentenceSuggestions.map((sentence, idx) => {
            const isSentFocused = focusedIndex === KEYBOARD_KEYS.length + suggestions.length + idx;
            return (
              <button
                key={idx}
                onClick={() => insertPhrase(sentence)}
                className={`px-3 py-1.5 rounded-lg border text-xs md:text-sm font-medium transition-all cursor-pointer ${
                  isSentFocused
                    ? 'eye-focus-active text-teal-800 font-semibold'
                    : 'bg-surface hover:bg-inset border-hairline hover:border-teal-600 text-ink'
                }`}
              >
                "{sentence}"
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Phrase Shortcuts (Caregiver / Patient presets) */}
      <div className="p-3 rounded-xl bg-surface border border-hairline">
        <div className="text-xs text-secondary mb-2 font-medium flex items-center gap-1.5">
          <Sparkles size={14} className="text-amber-700" />
          <span>Quick Patient Phrases (Click or select to speak immediately):</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {QUICK_PHRASES.map((phrase, idx) => (
            <button
              key={idx}
              onClick={() => insertPhrase(phrase)}
              className="px-3 py-1.5 rounded-lg bg-inset hover:bg-teal-50 border border-hairline hover:border-teal-600 text-ink text-xs md:text-sm font-medium transition-all cursor-pointer"
            >
              "{phrase}"
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
