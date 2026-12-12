import React, { useState, useEffect, useCallback } from 'react';
import {
  Utensils,
  Droplets,
  Bath,
  Shirt,
  Bed,
  AlertCircle,
  HeartHandshake,
  BellRing,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import { speechService } from '../services/speechService';
import { apiService } from '../services/apiService';
import type { PatientRequestData } from '../services/apiService';
import { useLanguage } from '../i18n/LanguageContext';
import { TRANSLATIONS } from '../i18n/translations';
import type { TranslationDict } from '../i18n/translations';

type CategoryId = keyof TranslationDict['daily']['categories'];
type SubItemId = keyof TranslationDict['daily']['subItems'];

interface CategoryConfig {
  id: CategoryId;
  icon: React.ReactNode;
  color: string;
  subItems: { id: SubItemId; icon: string }[];
}

interface DailyCommunicationProps {
  focusedIndex: number;
  isSubMenu: boolean;
  onEnterSubMenu: () => void;
  onExitSubMenu: () => void;
  triggerSelect: boolean;
  onSelectHandled: () => void;
  activeItemCount: (count: number) => void;
}

const CATEGORY_META: CategoryConfig[] = [
  {
    id: 'food',
    icon: <Utensils size={44} />,
    color: '#f97316',
    subItems: [
      { id: 'f_meal', icon: '🍚' },
      { id: 'f_soup', icon: '🥣' },
      { id: 'f_soft', icon: '🍲' },
      { id: 'f_fruit', icon: '🍎' },
      { id: 'f_snack', icon: '🍪' }
    ]
  },
  {
    id: 'water',
    icon: <Droplets size={44} />,
    color: '#06b6d4',
    subItems: [
      { id: 'w_sip', icon: '💧' },
      { id: 'w_warm', icon: '☕' },
      { id: 'w_cold', icon: '🧊' },
      { id: 'w_juice', icon: '🧃' },
      { id: 'w_mouth', icon: '👄' }
    ]
  },
  {
    id: 'toilet',
    icon: <Bath size={44} />,
    color: '#8b5cf6',
    subItems: [
      { id: 't_urgent', icon: '🚨' },
      { id: 't_bedpan', icon: '🛏️' },
      { id: 't_wash', icon: '🧼' },
      { id: 't_clean', icon: '🧽' }
    ]
  },
  {
    id: 'clothing',
    icon: <Shirt size={44} />,
    color: '#3b82f6',
    subItems: [
      { id: 'c_cold', icon: '🥶' },
      { id: 'c_hot', icon: '🥵' },
      { id: 'c_change', icon: '👕' },
      { id: 'c_adjust', icon: '🛏️' }
    ]
  },
  {
    id: 'comfort',
    icon: <Bed size={44} />,
    color: '#10b981',
    subItems: [
      { id: 'p_turn_l', icon: '⬅️' },
      { id: 'p_turn_r', icon: '➡️' },
      { id: 'p_sit', icon: '⬆️' },
      { id: 'p_flat', icon: '⬇️' },
      { id: 'p_pillow', icon: '🛋️' }
    ]
  },
  {
    id: 'pain',
    icon: <AlertCircle size={44} />,
    color: '#ef4444',
    subItems: [
      { id: 'm_head', icon: '🤕' },
      { id: 'm_chest', icon: '🫁' },
      { id: 'm_back', icon: '⚡' },
      { id: 'm_med', icon: '💊' },
      { id: 'm_doctor', icon: '🩺' }
    ]
  },
  {
    id: 'family',
    icon: <HeartHandshake size={44} />,
    color: '#ec4899',
    subItems: [
      { id: 's_talk', icon: '💬' },
      { id: 's_hand', icon: '🤝' },
      { id: 's_yes', icon: '✅' },
      { id: 's_no', icon: '❌' },
      { id: 's_thanks', icon: '🙏' },
      { id: 's_love', icon: '❤️' }
    ]
  },
  {
    id: 'sos',
    icon: <BellRing size={44} className="text-red-400 animate-pulse" />,
    color: '#dc2626',
    subItems: [
      { id: 'sos_urgent', icon: '🚨' },
      { id: 'sos_choke', icon: '⚠️' }
    ]
  }
];

export const DailyCommunication: React.FC<DailyCommunicationProps> = ({
  focusedIndex,
  isSubMenu,
  onEnterSubMenu,
  onExitSubMenu,
  triggerSelect,
  onSelectHandled,
  activeItemCount
}) => {
  const { language, dict, format } = useLanguage();
  const [activeCategoryIndex, setActiveCategoryIndex] = useState<number>(0);
  const [selectedNotification, setSelectedNotification] = useState<string | null>(null);

  const activeCategory = CATEGORY_META[activeCategoryIndex];
  const currentItemsCount = isSubMenu
    ? 1 + (activeCategory?.subItems.length || 0)
    : CATEGORY_META.length;

  useEffect(() => {
    activeItemCount(currentItemsCount);
  }, [currentItemsCount, activeItemCount]);

  const handleEmergencySOS = useCallback(async () => {
    speechService.playEmergencyAlarm();
    const localizedSosSpeech = dict.daily.sosSpeech;
    const englishSosSpeech = TRANSLATIONS.en.daily.sosSpeech;
    setSelectedNotification(dict.daily.sosBanner);

    const result = await speechService.speakLocalized(localizedSosSpeech, {
      targetLanguage: language
    });

    if (result.engine === 'browser-tts' && result.error) {
      setSelectedNotification(`${dict.daily.sosBanner} (${dict.daily.fallbackWarning})`);
    }

    const reqData: Partial<PatientRequestData> = {
      category: 'sos',
      label: dict.daily.sosLabel,
      speechText: englishSosSpeech,
      translatedText: language !== 'en' ? localizedSosSpeech : '',
      language,
      urgency: 'emergency',
      triggerMethod: 'triple_blink'
    };

    await apiService.createRequest(reqData);
    setTimeout(() => setSelectedNotification(null), 5000);
  }, [dict, language]);

  const triggerAction = useCallback(
    async (categoryId: CategoryId, subId: SubItemId) => {
      speechService.playSelectionTone();
      const localizedItem = dict.daily.subItems[subId];
      const englishItem = TRANSLATIONS.en.daily.subItems[subId];
      const baseToast = format(dict.daily.requestSentPrefix, { label: localizedItem.label });
      setSelectedNotification(
        language !== 'en' ? `${baseToast} • ${localizedItem.speech}` : baseToast
      );

      const result = await speechService.speakLocalized(localizedItem.speech, {
        targetLanguage: language
      });

      if (result.engine === 'browser-tts' && result.error) {
        setSelectedNotification(
          `${baseToast} • ${localizedItem.speech} (${dict.daily.fallbackWarning})`
        );
      }

      const reqData: Partial<PatientRequestData> = {
        category: categoryId,
        label: localizedItem.label,
        speechText: englishItem.speech,
        translatedText: language !== 'en' ? localizedItem.speech : '',
        language,
        urgency: categoryId === 'sos' || categoryId === 'pain' ? 'urgent' : 'normal',
        triggerMethod: 'triple_blink'
      };

      await apiService.createRequest(reqData);
      setTimeout(() => setSelectedNotification(null), 4000);
    },
    [dict, format, language]
  );

  // Handle selection (Triple Blink trigger)
  useEffect(() => {
    if (!triggerSelect) return;

    if (!isSubMenu) {
      const chosenCategory = CATEGORY_META[focusedIndex];
      if (chosenCategory) {
        if (chosenCategory.id === 'sos') {
          handleEmergencySOS();
        } else {
          const catLabel = dict.daily.categories[chosenCategory.id].label;
          setActiveCategoryIndex(focusedIndex);
          onEnterSubMenu();
          speechService.playSelectionTone();
          speechService.speakLocalized(format(dict.daily.menuOpened, { label: catLabel }), {
            targetLanguage: language
          });
        }
      }
    } else {
      if (focusedIndex === 0) {
        onExitSubMenu();
        speechService.playSelectionTone();
        speechService.speakLocalized(dict.daily.backSpeech, { targetLanguage: language });
      } else {
        const subItem = activeCategory?.subItems[focusedIndex - 1];
        if (subItem) {
          triggerAction(activeCategory.id, subItem.id);
        }
      }
    }

    onSelectHandled();
  }, [
    triggerSelect,
    isSubMenu,
    focusedIndex,
    activeCategory,
    dict,
    format,
    language,
    handleEmergencySOS,
    triggerAction,
    onEnterSubMenu,
    onExitSubMenu,
    onSelectHandled
  ]);

  return (
    <div className="w-full flex flex-col h-full">
      {/* Visual Feedback Toast Notification */}
      {selectedNotification && (
        <div className="mb-4 py-3 px-6 rounded-2xl bg-emerald-500/20 border border-emerald-400 text-emerald-300 font-bold flex items-center justify-center gap-3 animate-bounce shadow-lg text-center">
          <CheckCircle2 size={24} className="text-emerald-400 shrink-0" />
          <span className="text-base md:text-xl">{selectedNotification}</span>
        </div>
      )}

      {/* Header breadcrumb if in submenu */}
      {isSubMenu && (
        <div className="flex flex-wrap items-center gap-3 mb-4 text-cyan-400 font-bold text-lg md:text-xl">
          <span className="text-slate-400">{dict.daily.breadcrumbRoot}</span>
          <span>&gt;</span>
          <span className="text-white flex items-center gap-2">
            {dict.daily.categories[activeCategory.id].label}
          </span>
          <span className="text-xs ml-auto px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40">
            {dict.daily.navHint}
          </span>
        </div>
      )}

      {/* Main Categories Grid */}
      {!isSubMenu ? (
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 flex-1 items-stretch">
          {CATEGORY_META.map((cat, idx) => {
            const isFocused = focusedIndex === idx;
            const isSOS = cat.id === 'sos';
            const catText = dict.daily.categories[cat.id];

            return (
              <div
                key={cat.id}
                className={`
                  relative p-5 md:p-6 rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer
                  transition-all duration-300
                  ${
                    isSOS
                      ? 'bg-red-950/40 border-red-500/40 hover:bg-red-900/50'
                      : 'bg-slate-900/60 border-slate-700/60 hover:bg-slate-800/80'
                  }
                  border-2
                  ${isFocused ? 'eye-focus-active !border-cyan-300' : ''}
                `}
                onClick={() => {
                  if (isSOS) {
                    handleEmergencySOS();
                  } else {
                    setActiveCategoryIndex(idx);
                    onEnterSubMenu();
                    speechService.playSelectionTone();
                    speechService.speakLocalized(
                      format(dict.daily.menuOpened, { label: catText.label }),
                      { targetLanguage: language }
                    );
                  }
                }}
              >
                {isFocused && (
                  <div className="absolute -top-3 px-3 py-0.5 rounded-full bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-1 shadow-md">
                    <Sparkles size={12} /> {dict.daily.focusedTripleBlink}
                  </div>
                )}

                <div
                  className="w-16 h-16 md:w-20 md:h-20 rounded-2xl flex items-center justify-center mb-3 transition-transform duration-300"
                  style={{
                    backgroundColor: `${cat.color}22`,
                    color: cat.color,
                    border: `1px solid ${cat.color}44`
                  }}
                >
                  {cat.icon}
                </div>

                <h3 className="text-lg md:text-xl font-bold text-white mb-1">{catText.label}</h3>
                <p className="text-xs md:text-sm text-slate-400">{catText.speech}</p>

                {cat.subItems && (
                  <div className="mt-2 text-xs px-2.5 py-0.5 rounded-md bg-white/5 text-slate-400 border border-white/10">
                    {format(dict.daily.optionsCount, { count: cat.subItems.length })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* Sub-Menu Items Grid */
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 md:gap-5 flex-1 items-stretch">
          {/* Back Tile */}
          <div
            key="back"
            className={`
              relative p-4 md:p-6 rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer
              transition-all duration-300 bg-purple-950/40 border-purple-500/40 border-2
              ${focusedIndex === 0 ? 'eye-focus-active !border-cyan-300' : ''}
            `}
            onClick={() => {
              onExitSubMenu();
              speechService.playSelectionTone();
              speechService.speakLocalized(dict.daily.backSpeech, { targetLanguage: language });
            }}
          >
            {focusedIndex === 0 && (
              <div className="absolute -top-3 px-3 py-0.5 rounded-full bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-1 shadow-md">
                <Sparkles size={12} /> {dict.daily.focused}
              </div>
            )}
            <div className="text-4xl md:text-5xl mb-2">🔙</div>
            <h4 className="text-lg md:text-xl font-bold text-white mb-1">{dict.daily.backLabel}</h4>
            <p className="text-xs md:text-sm text-slate-400">{dict.daily.backSpeech}</p>
          </div>

          {activeCategory.subItems.map((item, sIdx) => {
            const idx = sIdx + 1;
            const isFocused = focusedIndex === idx;
            const itemText = dict.daily.subItems[item.id];

            return (
              <div
                key={item.id}
                className={`
                  relative p-4 md:p-6 rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer
                  transition-all duration-300 bg-slate-900/70 border-slate-700/60 border-2
                  ${isFocused ? 'eye-focus-active !border-cyan-300' : ''}
                `}
                onClick={() => triggerAction(activeCategory.id, item.id)}
              >
                {isFocused && (
                  <div className="absolute -top-3 px-3 py-0.5 rounded-full bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-1 shadow-md">
                    <Sparkles size={12} /> {dict.daily.focused}
                  </div>
                )}

                <div className="text-4xl md:text-5xl mb-2">{item.icon}</div>
                <h4 className="text-lg md:text-xl font-bold text-white mb-1">{itemText.label}</h4>
                <p className="text-xs md:text-sm text-slate-400">{itemText.speech}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
