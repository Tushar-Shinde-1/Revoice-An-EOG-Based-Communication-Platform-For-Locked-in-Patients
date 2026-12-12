import React, { useState, useEffect } from 'react';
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
  Sparkles,
  List,
  X
} from 'lucide-react';
import { speechService } from '../services/speechService';
import { apiService } from '../services/apiService';
import type { PatientRequestData, RecommendedNeed } from '../services/apiService';
import { TRANSLATIONS } from '../i18n/translations';
import type { Language } from '../i18n/translations';

export interface CategoryItem {
  id: string;
  label: string;
  speech: string;
  icon: React.ReactNode;
  color: string;
  subItems?: { id: string; label: string; speech: string; icon: string }[];
}

interface DailyCommunicationProps {
  lang: Language;
  focusedIndex: number;
  isSubMenu: boolean;
  onEnterSubMenu: () => void;
  onExitSubMenu: () => void;
  triggerSelect: boolean;
  onSelectHandled: () => void;
  activeItemCount: (count: number) => void;
}

export const CATEGORIES: CategoryItem[] = [
  {
    id: 'food',
    label: 'Food',
    speech: 'I would like something to eat.',
    icon: <Utensils size={58} />,
    color: '#f97316',
    subItems: [
      { id: 'f_meal', label: 'Main Meal / Rice', speech: 'I want to eat my regular meal.', icon: '🍚' },
      { id: 'f_soup', label: 'Warm Soup', speech: 'Please give me some warm soup.', icon: '🥣' },
      { id: 'f_soft', label: 'Soft Food / Porridge', speech: 'I would like soft food or porridge.', icon: '🍲' },
      { id: 'f_fruit', label: 'Fresh Fruits', speech: 'I want to eat some fresh fruits.', icon: '🍎' },
      { id: 'f_snack', label: 'Snack / Biscuit', speech: 'Can I have a light snack or biscuit?', icon: '🍪' }
    ]
  },
  {
    id: 'water',
    label: 'Water / Drink',
    speech: 'I am thirsty, please give me water.',
    icon: <Droplets size={58} />,
    color: '#06b6d4',
    subItems: [
      { id: 'w_sip', label: 'Sip of Water', speech: 'Please give me a sip of water with a straw.', icon: '💧' },
      { id: 'w_warm', label: 'Warm Water', speech: 'I need warm water please.', icon: '☕' },
      { id: 'w_cold', label: 'Cold Water', speech: 'Please give me cool fresh water.', icon: '🧊' },
      { id: 'w_juice', label: 'Fresh Juice', speech: 'I would like some fresh fruit juice.', icon: '🧃' },
      { id: 'w_mouth', label: 'Moisten Lips', speech: 'My mouth and lips are dry, please moisten them.', icon: '👄' }
    ]
  },
  {
    id: 'toilet',
    label: 'Washroom / Toilet',
    speech: 'I need to use the washroom or bedpan urgently.',
    icon: <Bath size={58} />,
    color: '#8b5cf6',
    subItems: [
      { id: 't_urgent', label: 'Urgent Toilet', speech: 'I need the washroom right now, urgent.', icon: '🚨' },
      { id: 't_bedpan', label: 'Bedpan Needed', speech: 'Please bring the bedpan.', icon: '🛏️' },
      { id: 't_wash', label: 'Wash Hands / Face', speech: 'Please help me wash my hands and face.', icon: '🧼' },
      { id: 't_clean', label: 'Sponge / Cleaning', speech: 'I need to be cleaned or sponge bathed.', icon: '🧽' }
    ]
  },
  {
    id: 'clothing',
    label: 'Clothing & Temp',
    speech: 'I need to adjust my clothing or room temperature.',
    icon: <Shirt size={58} />,
    color: '#3b82f6',
    subItems: [
      { id: 'c_cold', label: 'Feeling Cold / Blanket', speech: 'I am feeling cold. Please put a blanket on me.', icon: '🥶' },
      { id: 'c_hot', label: 'Feeling Warm / Fan', speech: 'I am feeling warm. Please turn on the fan or AC.', icon: '🥵' },
      { id: 'c_change', label: 'Change Clothes', speech: 'My clothes are uncomfortable, please change them.', icon: '👕' },
      { id: 'c_adjust', label: 'Straighten Clothes', speech: 'Please straighten my shirt and bedsheet.', icon: '🛏️' }
    ]
  },
  {
    id: 'comfort',
    label: 'Position & Comfort',
    speech: 'I need to change my posture or bed position.',
    icon: <Bed size={58} />,
    color: '#10b981',
    subItems: [
      { id: 'p_turn_l', label: 'Turn to Left', speech: 'Please gently turn my body to the left side.', icon: '⬅️' },
      { id: 'p_turn_r', label: 'Turn to Right', speech: 'Please gently turn my body to the right side.', icon: '➡️' },
      { id: 'p_sit', label: 'Elevate Head / Sit Up', speech: 'Please raise my bed so I can sit up higher.', icon: '⬆️' },
      { id: 'p_flat', label: 'Lay Flat Down', speech: 'Please lower the bed so I can lie down flat.', icon: '⬇️' },
      { id: 'p_pillow', label: 'Adjust Pillow', speech: 'My pillow is uncomfortable, please reposition it.', icon: '🛋️' }
    ]
  },
  {
    id: 'pain',
    label: 'Pain & Medicine',
    speech: 'I am experiencing pain or need medicine.',
    icon: <AlertCircle size={58} />,
    color: '#ef4444',
    subItems: [
      { id: 'm_head', label: 'Headache', speech: 'I have a painful headache.', icon: '🤕' },
      { id: 'm_chest', label: 'Chest / Breathing', speech: 'I have discomfort in my chest or breathing.', icon: '🫁' },
      { id: 'm_back', label: 'Back / Body Ache', speech: 'My back and body are aching severely.', icon: '⚡' },
      { id: 'm_med', label: 'Due for Medicine', speech: 'Is it time for my scheduled medication?', icon: '💊' },
      { id: 'm_doctor', label: 'Call Doctor / Nurse', speech: 'Please call the nurse or attending doctor.', icon: '🩺' }
    ]
  },
  {
    id: 'family',
    label: 'Family & Social',
    speech: 'I want to communicate with my family.',
    icon: <HeartHandshake size={58} />,
    color: '#ec4899',
    subItems: [
      { id: 's_talk', label: 'Please Stay & Talk', speech: 'Please sit with me and talk, I like your company.', icon: '💬' },
      { id: 's_hand', label: 'Hold My Hand', speech: 'Please hold my hand.', icon: '🤝' },
      { id: 's_yes', label: 'Yes / Agree', speech: 'Yes, I agree.', icon: '✅' },
      { id: 's_no', label: 'No / Disagree', speech: 'No, I disagree or do not want that.', icon: '❌' },
      { id: 's_thanks', label: 'Thank You So Much', speech: 'Thank you very much for taking care of me.', icon: '🙏' },
      { id: 's_love', label: 'I Love You', speech: 'I love you so much.', icon: '❤️' }
    ]
  },
  {
    id: 'sos',
    label: 'EMERGENCY SOS',
    speech: 'EMERGENCY! I need immediate help right now!',
    icon: <BellRing size={58} className="text-red-700 animate-pulse" />,
    color: '#dc2626',
    subItems: [
      { id: 'sos_urgent', label: '🚨 URGENT NURSE', speech: 'EMERGENCY! Caregiver, please come to the bed immediately!', icon: '🚨' },
      { id: 'sos_choke', label: 'Choking / Suction', speech: 'I need suction or assistance clearing my throat!', icon: '⚠️' }
    ]
  }
];

export const DailyCommunication: React.FC<DailyCommunicationProps> = ({
  lang,
  focusedIndex,
  isSubMenu,
  onEnterSubMenu,
  onExitSubMenu,
  triggerSelect,
  onSelectHandled,
  activeItemCount
}) => {
  const t = TRANSLATIONS[lang].daily;
  const getCatText = (id: string) => t.categories[id as keyof typeof t.categories];
  const getSubText = (id: string) => t.subItems[id as keyof typeof t.subItems];
  const [activeCategoryIndex, setActiveCategoryIndex] = useState<number>(0);
  const [selectedNotification, setSelectedNotification] = useState<string | null>(null);
  const [suggestedNeeds, setSuggestedNeeds] = useState<RecommendedNeed[]>([]);
  const [modelTag, setModelTag] = useState<string>('TimeAwareSASRec');
  const [showAllActivities, setShowAllActivities] = useState<boolean>(false);

  const loadPersonalizedNeeds = async () => {
    const res = await apiService.getPersonalizedNeeds(4);
    if (res.ready && res.suggestions.length > 0) {
      setSuggestedNeeds(res.suggestions);
      if (res.modelName) setModelTag(res.modelName);
    }
  };

  useEffect(() => {
    loadPersonalizedNeeds();
  }, []);

  // Compute active list
  const currentItems = isSubMenu
    ? [
        { id: 'back', label: t.backLabel, speech: t.backSpeech, icon: '⬅️' },
        ...(CATEGORIES[activeCategoryIndex]?.subItems || []).map(sub => {
          const loc = getSubText(sub.id);
          return loc ? { ...sub, label: loc.label, speech: loc.speech } : sub;
        })
      ]
    : CATEGORIES;

  const mainItemCount = suggestedNeeds.length + CATEGORIES.length;

  // Inform parent of current item count for navigation bounds
  useEffect(() => {
    activeItemCount(isSubMenu ? currentItems.length : mainItemCount);
  }, [isSubMenu, activeCategoryIndex, currentItems.length, mainItemCount, activeItemCount]);

  // Handle selection (Triple Blink trigger)
  useEffect(() => {
    if (!triggerSelect) return;

    if (!isSubMenu) {
      if (focusedIndex < suggestedNeeds.length) {
        // Direct 1-step SASRec Personalized Quick Need
        const rec = suggestedNeeds[focusedIndex];
        if (rec) {
          triggerAction(rec.category, rec.label, rec.speechText);
        }
      } else {
        // Main category list -> Enter sub-menu
        const catIdx = focusedIndex - suggestedNeeds.length;
        const chosenCategory = CATEGORIES[catIdx];
        if (chosenCategory) {
          if (chosenCategory.id === 'sos') {
            handleEmergencySOS();
          } else {
            setActiveCategoryIndex(catIdx);
            onEnterSubMenu();
            speechService.playSelectionTone();
            const catText = getCatText(chosenCategory.id);
            speechService.speak(`${catText?.label || chosenCategory.label} ${t.menuOpened}`);
          }
        }
      }
    } else {
      // We are inside sub-menu
      if (focusedIndex === 0) {
        // "Return / Back" selected
        onExitSubMenu();
        speechService.playSelectionTone();
      } else {
        const subItem = CATEGORIES[activeCategoryIndex]?.subItems?.[focusedIndex - 1];
        if (subItem) {
          const loc = getSubText(subItem.id);
          triggerAction(CATEGORIES[activeCategoryIndex].id, loc?.label || subItem.label, loc?.speech || subItem.speech);
        }
      }
    }

    onSelectHandled();
  }, [triggerSelect]);

  const handleEmergencySOS = async () => {
    speechService.playEmergencyAlarm();
    speechService.speak(t.sosSpeech);
    setSelectedNotification(t.sosToast);

    const reqData: Partial<PatientRequestData> = {
      category: 'sos',
      label: t.categories.sos.label,
      speechText: t.sosSpeech,
      urgency: 'emergency',
      triggerMethod: 'triple_blink'
    };

    await apiService.createRequest(reqData);
    setTimeout(() => setSelectedNotification(null), 5000);
  };

  const triggerAction = async (category: string, label: string, speechText: string) => {
    speechService.playSelectionTone();
    speechService.speak(speechText);
    setSelectedNotification(`${t.requestSent} "${label}"`);

    const reqData: Partial<PatientRequestData> = {
      category: category as any,
      label,
      speechText,
      urgency: category === 'sos' || category === 'pain' ? 'urgent' : 'normal',
      triggerMethod: 'triple_blink'
    };

    await apiService.createRequest(reqData);
    loadPersonalizedNeeds();
    setTimeout(() => setSelectedNotification(null), 4000);
  };

  return (
    <div className="w-full flex flex-col h-full">
      {/* Visual Feedback Toast Notification */}
      {selectedNotification && (
        <div className="mb-4 py-3 px-6 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-800 font-bold flex items-center justify-center gap-3 shadow-sm">
          <CheckCircle2 size={24} className="text-emerald-700" />
          <span className="text-lg md:text-xl">{selectedNotification}</span>
        </div>
      )}

      {/* Header breadcrumb if in submenu */}
      {isSubMenu && (
        <div className="flex items-center gap-3 mb-4 text-teal-700 font-bold text-lg md:text-xl flex-wrap">
          <span className="text-muted">{t.activitiesBreadcrumb}</span>
          <span>&gt;</span>
          <span className="text-ink flex items-center gap-2">
            {getCatText(CATEGORIES[activeCategoryIndex]?.id)?.label || CATEGORIES[activeCategoryIndex]?.label}
          </span>
          <span className="text-xs ml-auto px-3 py-1 rounded-full bg-surface text-secondary border border-hairline">
            {t.navHint}
          </span>
        </div>
      )}

      {/* Main Categories Grid + Personalized SASRec Bar */}
      {!isSubMenu ? (
        <div className="flex flex-col gap-5 flex-1">
          {suggestedNeeds.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-teal-50 border border-teal-200">
              <div className="flex items-center justify-between mb-2.5 px-1">
                <span className="text-xs md:text-sm font-bold text-teal-800 flex items-center gap-1.5">
                  <Sparkles size={14} className="text-teal-700" />
                  {t.quickNeedsTitle} ({modelTag})
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-secondary hidden sm:inline">
                    {t.quickNeedsHint}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAllActivities(true)}
                    className="px-2.5 py-1 rounded-lg bg-surface hover:bg-subtle border border-teal-300 text-teal-800 text-xs font-bold flex items-center gap-1 cursor-pointer transition-all shadow-xs"
                  >
                    <List size={13} />
                    <span>{t.viewAllBtn}</span>
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {suggestedNeeds.map((rec, idx) => {
                  const isFocused = focusedIndex === idx;
                  return (
                    <button
                      key={rec.id}
                      onClick={() => triggerAction(rec.category, rec.label, rec.speechText)}
                      className={`
                        relative p-3 rounded-xl border-2 text-left flex items-center gap-3 cursor-pointer transition-all shadow-xs
                        bg-surface border-teal-200 hover:border-teal-600
                        ${isFocused ? 'eye-focus-active' : ''}
                      `}
                    >
                      {isFocused && (
                        <div className="absolute -top-2.5 right-2 px-2 py-0.5 rounded-full bg-teal-600 text-white font-bold text-[10px] uppercase tracking-wider shadow-xs">
                          {t.quickSelectBadge}
                        </div>
                      )}
                      <span className="text-2xl md:text-3xl shrink-0">{rec.icon}</span>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-ink truncate">{rec.label}</div>
                        <div className="text-[11px] text-teal-700 truncate">{rec.reason}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 flex-1 items-stretch">
            {CATEGORIES.map((cat, idx) => {
              const effectiveIdx = suggestedNeeds.length + idx;
              const isFocused = focusedIndex === effectiveIdx;
              const isSOS = cat.id === 'sos';
              const catText = getCatText(cat.id);

            return (
              <div
                key={cat.id}
                className={`
                  relative p-5 md:p-6 rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer
                  transition-all duration-200 shadow-xs
                  ${isSOS ? 'bg-red-50 border-red-300 hover:bg-red-100' : 'bg-surface border-hairline hover:bg-inset hover:border-strong'}
                  border-2
                  ${isFocused ? 'eye-focus-active' : ''}
                `}
                onClick={() => {
                  if (isSOS) handleEmergencySOS();
                  else {
                    setActiveCategoryIndex(idx);
                    onEnterSubMenu();
                  }
                }}
              >
                {/* Active Halo Tag */}
                {isFocused && (
                  <div className="absolute -top-3 px-3 py-0.5 rounded-full bg-teal-600 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-1 shadow-sm">
                    <Sparkles size={12} /> {t.focusedTripleBadge}
                  </div>
                )}

                <div 
                  className="w-24 h-24 md:w-28 md:h-28 rounded-2xl flex items-center justify-center mb-4 transition-transform duration-300"
                  style={{ 
                    backgroundColor: `${cat.color}16`, 
                    color: cat.color,
                    border: `1px solid ${cat.color}38` 
                  }}
                >
                  {cat.icon}
                </div>

                <h3 className={`text-2xl md:text-3xl font-extrabold mb-1.5 ${isSOS ? 'text-red-800' : 'text-ink'}`}>
                  {catText?.label || cat.label}
                </h3>
                <p className={`text-sm md:text-base font-medium line-clamp-2 ${isSOS ? 'text-red-700' : 'text-secondary'}`}>
                  {catText?.speech || cat.speech}
                </p>

                {/* Submenu count badge */}
                {cat.subItems && (
                  <div className={`mt-2 text-xs px-2.5 py-0.5 rounded-md border ${isSOS ? 'bg-red-100 text-red-800 border-red-200' : 'bg-inset text-muted border-hairline'}`}>
                    {cat.subItems.length} {t.optionsCount}
                  </div>
                )}
              </div>
            );
          })}
          </div>
        </div>
      ) : (
        /* Sub-Menu Items Grid */
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 md:gap-5 flex-1 items-stretch">
          {currentItems.map((item: any, idx) => {
            const isFocused = focusedIndex === idx;
            const isBack = item.id === 'back';

            return (
              <div
                key={item.id}
                className={`
                  relative p-4 md:p-6 rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer
                  transition-all duration-200 shadow-xs
                  ${isBack ? 'bg-subtle border-strong hover:bg-slate-200' : 'bg-surface border-hairline hover:bg-inset hover:border-strong'}
                  border-2
                  ${isFocused ? 'eye-focus-active' : ''}
                `}
                onClick={() => {
                  if (isBack) onExitSubMenu();
                  else triggerAction(CATEGORIES[activeCategoryIndex].id, item.label, item.speech);
                }}
              >
                {isFocused && (
                  <div className="absolute -top-3 px-3 py-0.5 rounded-full bg-teal-600 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-1 shadow-sm">
                    <Sparkles size={12} /> {t.focusedBadge}
                  </div>
                )}

                <div className="text-5xl md:text-6xl mb-3 font-bold text-ink">
                  {item.icon}
                </div>
                <h4 className="text-2xl md:text-3xl font-extrabold text-ink mb-1.5">
                  {item.label}
                </h4>
                <p className="text-sm md:text-base font-medium text-secondary">
                  {item.speech}
                </p>
              </div>
            );
          })}
        </div>
      )}
      {/* All Activities Modal (Inaccessible to eye movement — mouse/touch only) */}
      {showAllActivities && (
        <div
          onClick={() => setShowAllActivities(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-backdrop backdrop-blur-md"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[88vh] rounded-3xl bg-surface border border-strong shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-hairline bg-inset flex items-center justify-between gap-3 shrink-0">
              <div>
                <h3 className="text-xl font-bold text-ink">{t.allActivitiesTitle}</h3>
                <p className="text-xs text-secondary">{t.allActivitiesSub}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAllActivities(false)}
                className="px-3 py-1.5 rounded-xl bg-surface hover:bg-subtle border border-hairline text-ink text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <X size={15} /> {t.closeBtn}
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 flex-1 min-h-0">
              {CATEGORIES.map(cat => {
                const catText = getCatText(cat.id);
                return (
                  <div key={cat.id} className="p-4 rounded-2xl bg-inset border border-hairline space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-base md:text-lg font-extrabold text-ink">
                        {catText?.label || cat.label}
                      </h4>
                      <span className="text-xs text-muted">
                        {cat.subItems?.length || 0} {t.optionsCount}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(cat.subItems || []).map(sub => {
                        const subLoc = getSubText(sub.id);
                        const label = subLoc?.label || sub.label;
                        const speech = subLoc?.speech || sub.speech;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              triggerAction(cat.id, label, speech);
                              setShowAllActivities(false);
                            }}
                            className="px-3 py-2 rounded-xl bg-surface hover:bg-teal-50 border border-hairline hover:border-teal-600 text-ink text-sm font-semibold flex items-center gap-2 cursor-pointer transition-all"
                          >
                            <span className="text-lg">{sub.icon}</span>
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
