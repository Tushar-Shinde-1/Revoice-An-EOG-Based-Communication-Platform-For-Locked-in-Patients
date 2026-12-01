import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  MessageSquare,
  Keyboard,
  Gamepad2,
  Settings,
  Activity,
  Eye,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { eyeInputManager } from './services/eyeInputManager';
import type { EyeGestureEvent } from './services/eyeInputManager';
import { speechService } from './services/speechService';
import { socketService } from './services/socketService';
import { apiService } from './services/apiService';
import { DailyCommunication } from './components/DailyCommunication';
import { KeyboardAssistant } from './components/KeyboardAssistant';
import { GamesSection } from './components/GamesSection';
import { HealthMonitoringModal } from './components/HealthMonitoringModal';
import { SettingsModal } from './components/SettingsModal';

const SECTIONS = [
  { id: 'daily', label: '1. Daily Communication', icon: <MessageSquare size={20} /> },
  { id: 'keyboard', label: '2. Keyboard Assistant', icon: <Keyboard size={20} /> },
  { id: 'games', label: '3. Accessible Games', icon: <Gamepad2 size={20} /> }
];

export const App: React.FC = () => {
  // Navigation state
  const [currentSectionIndex, setCurrentSectionIndex] = useState<number>(0);
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [activeItemCount, setActiveItemCount] = useState<number>(8);
  const [isSubMenu, setIsSubMenu] = useState<boolean>(false);
  const [triggerSelect, setTriggerSelect] = useState<boolean>(false);

  // Gesture feedback & stats
  const [lastGesture, setLastGesture] = useState<string | null>(null);
  const [gestureFlash, setGestureFlash] = useState<string | null>(null);
  const [saccadeStats, setSaccadeStats] = useState({ left: 0, right: 0, blinks: 0 });
  const [use1dCnn, setUse1dCnn] = useState<boolean>(eyeInputManager.getStatus().use1dCnn);
  const [lastClassificationTag, setLastClassificationTag] = useState<string | null>(null);

  // Caregiver Modals
  const [isHealthOpen, setIsHealthOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [unreadRequests, setUnreadRequests] = useState<number>(0);

  // Keep item count in sync
  const handleActiveItemCount = useCallback((count: number) => {
    setActiveItemCount(count);
  }, []);

  // ─── Sustained Gaze Navigation ───────────────────────────────────────────
  // Mirror activeItemCount into a ref so interval callbacks always see the
  // latest value without needing to be recreated.
  const activeItemCountRef = useRef(activeItemCount);
  useEffect(() => { activeItemCountRef.current = activeItemCount; }, [activeItemCount]);

  // Delay between each option while scanning in one direction (1.5s per step)
  const AUTO_ADVANCE_MS = 1500;
  // How long to hold position after stopping a scan with an opposite-direction look (ms)
  const STOP_HOLD_MS = 1200;

  const autoAdvanceRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const gazeDirectionRef = useRef<'left' | 'right' | null>(null);
  const stopHoldUntilRef = useRef<number>(0);

  /** Move exactly one step in the given direction (audio + state). */
  const advanceStep = useCallback((dir: 'left' | 'right') => {
    if (dir === 'left') {
      speechService.playNavigationTone('left');
      setSaccadeStats(prev => ({ ...prev, left: prev.left + 1 }));
      setFocusedIndex(prev => (prev > 0 ? prev - 1 : activeItemCountRef.current - 1));
    } else {
      speechService.playNavigationTone('right');
      setSaccadeStats(prev => ({ ...prev, right: prev.right + 1 }));
      setFocusedIndex(prev => (prev < activeItemCountRef.current - 1 ? prev + 1 : 0));
    }
  }, []);

  /** Stop any running auto-advance interval. */
  const stopAutoAdvance = useCallback(() => {
    if (autoAdvanceRef.current) {
      clearInterval(autoAdvanceRef.current);
      autoAdvanceRef.current = null;
    }
    gazeDirectionRef.current = null;
  }, []);

  /**
   * Starts continuous scanning in `dir` at `AUTO_ADVANCE_MS` (1.5s) per option
   * until the user looks in the opposite direction or triggers a blink action.
   */
  const startAutoAdvance = useCallback((dir: 'left' | 'right') => {
    if (gazeDirectionRef.current !== dir) {
      if (autoAdvanceRef.current) {
        clearInterval(autoAdvanceRef.current);
        autoAdvanceRef.current = null;
      }
      gazeDirectionRef.current = dir;
    }

    if (!autoAdvanceRef.current) {
      autoAdvanceRef.current = setInterval(() => {
        if (gazeDirectionRef.current) {
          advanceStep(gazeDirectionRef.current);
        }
      }, AUTO_ADVANCE_MS);
    }
  }, [advanceStep]);
  // ─────────────────────────────────────────────────────────────────────────

  // Central Eye Gesture Handler
  const handleEyeGesture = useCallback((event: EyeGestureEvent) => {
    const { gesture } = event;
    setLastGesture(gesture);
    setGestureFlash(gesture);
    setLastClassificationTag(
      event.classifiedBy === '1d-cnn' && event.confidence !== undefined
        ? `1D CNN (${Math.round(event.confidence * 100)}%)`
        : 'Direct'
    );
    setTimeout(() => setGestureFlash(null), 500);

    // Relay to socket for live caregiver view
    socketService.emitEyeGesture(gesture, event.source);

    if (gesture === 'LOOK_LEFT') {
      // If currently scanning RIGHT, looking LEFT acts as a BRAKE: stop & hold here
      if (gazeDirectionRef.current === 'right') {
        stopAutoAdvance();
        stopHoldUntilRef.current = Date.now() + STOP_HOLD_MS;
        return;
      }
      // Still inside post-stop hold window — keep waiting on the selected option
      if (Date.now() < stopHoldUntilRef.current) {
        return;
      }
      // Already scanning left — let the 1.5s timer pace the movement
      if (gazeDirectionRef.current === 'left') {
        return;
      }
      // Immediate first step + start continuous 1.5s scan left
      advanceStep('left');
      startAutoAdvance('left');

    } else if (gesture === 'LOOK_RIGHT') {
      // If currently scanning LEFT, looking RIGHT acts as a BRAKE: stop & hold here
      if (gazeDirectionRef.current === 'left') {
        stopAutoAdvance();
        stopHoldUntilRef.current = Date.now() + STOP_HOLD_MS;
        return;
      }
      // Still inside post-stop hold window — keep waiting on the selected option
      if (Date.now() < stopHoldUntilRef.current) {
        return;
      }
      // Already scanning right — let the 1.5s timer pace the movement
      if (gazeDirectionRef.current === 'right') {
        return;
      }
      advanceStep('right');
      startAutoAdvance('right');

    } else if (gesture === 'TRIPLE_BLINK') {
      // TRIPLE BLINK: Section Traveling (1 -> 2 -> 3 -> 1)
      stopAutoAdvance();                                   // freeze position first
      stopHoldUntilRef.current = 0;
      speechService.playSectionTone();
      setSaccadeStats(prev => ({ ...prev, blinks: prev.blinks + 3 }));
      setIsSubMenu(false);
      setFocusedIndex(0);
      setCurrentSectionIndex(prev => {
        const next = (prev + 1) % SECTIONS.length;
        speechService.speak(`Switched to ${SECTIONS[next].label}`);
        return next;
      });

    } else if (gesture === 'DOUBLE_BLINK') {
      // DOUBLE BLINK: Select / Speak current item
      stopAutoAdvance();                                   // freeze position first
      stopHoldUntilRef.current = 0;
      speechService.playSelectionTone();
      setSaccadeStats(prev => ({ ...prev, blinks: prev.blinks + 2 }));
      setTriggerSelect(true);
    }
  }, [advanceStep, startAutoAdvance, stopAutoAdvance]);

  // Subscribe to eye input manager + sync caretaker 1D CNN toggle from backend settings
  useEffect(() => {
    const unsubscribe = eyeInputManager.subscribe(handleEyeGesture);
    const unsubMode = eyeInputManager.subscribeMode((enabled) => setUse1dCnn(enabled));
    apiService.getSettings().then((s) => {
      if (s?.aiControl) {
        eyeInputManager.setClassificationMode(s.aiControl.use1dCnn, s.aiControl.minConfidence);
      }
    });
    return () => {
      unsubscribe();
      unsubMode();
    };
  }, [handleEyeGesture]);

  // Stop auto-advance when the component unmounts (safety cleanup)
  useEffect(() => {
    return () => stopAutoAdvance();
  }, [stopAutoAdvance]);

  // Subscribe to unread requests count for caregiver badge
  useEffect(() => {
    const unsub = socketService.onNewRequest(() => {
      setUnreadRequests(prev => prev + 1);
      speechService.playTone(800, 0.1);
    });
    return () => unsub();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink relative overflow-x-hidden">
      {/* TOP BAR: BRANDING + CORNER PANELS */}
      <header className="relative z-20 px-4 md:px-8 py-3 border-b border-hairline bg-surface flex items-center justify-between gap-4 shadow-xs">

        {/* Left Corner: Caregiver Settings & Hardware Calibration */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-inset hover:bg-subtle border border-hairline text-ink hover:text-teal-800 flex items-center gap-2 text-xs md:text-sm font-semibold transition-all cursor-pointer group"
          >
            <Settings size={17} className="group-hover:rotate-45 transition-transform text-teal-700" />
            <span className="hidden sm:inline">Caregiver Settings & Calibration</span>
            <span className="sm:hidden">Settings</span>
          </button>
        </div>

        {/* Center: Revoice Title & Patient Status Indicator */}
        <div className="flex flex-col items-center justify-center">
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl md:text-2xl font-extrabold tracking-tight text-ink">
              REVOICE
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 text-[10px] font-bold tracking-widest border border-teal-200 uppercase">
              LIS Eye Assistant
            </span>
          </div>
          <p className="text-[11px] text-muted hidden sm:block">
            Locked-In Syndrome Autonomous Eye-Communication System
          </p>
        </div>

        {/* Right Corner: Health Monitoring & Live Request Feed */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setIsHealthOpen(true);
              setUnreadRequests(0);
            }}
            className="relative px-3.5 py-2 rounded-xl bg-inset hover:bg-subtle border border-hairline text-ink hover:text-teal-800 flex items-center gap-2 text-xs md:text-sm font-semibold transition-all cursor-pointer"
          >
            <Activity size={17} className="text-emerald-700" />
            <span className="hidden sm:inline">Health Monitoring & Vitals</span>
            <span className="sm:hidden">Vitals</span>

            {/* Unread Alert Badge */}
            {unreadRequests > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center shadow">
                {unreadRequests}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* SECTION TABS (Section Traveling via Double-Blink) */}
      <nav className="relative z-10 px-4 md:px-8 py-3 bg-surface border-b border-hairline flex items-center justify-center gap-3 md:gap-5">
        {SECTIONS.map((sec, idx) => {
          const isActive = currentSectionIndex === idx;
          return (
            <button
              key={sec.id}
              onClick={() => {
                setCurrentSectionIndex(idx);
                setFocusedIndex(0);
                setIsSubMenu(false);
                speechService.playSectionTone();
                speechService.speak(`Switched to ${sec.label}`);
              }}
              className={`
                px-4 md:px-6 py-2.5 rounded-xl flex items-center gap-2.5 text-sm md:text-base font-semibold transition-all duration-200 border cursor-pointer
                ${isActive
                  ? 'section-tab-active'
                  : 'bg-inset border-hairline text-secondary hover:text-ink hover:border-strong'}
              `}
            >
              <span className={isActive ? 'text-white' : 'text-muted'}>{sec.icon}</span>
              <span>{sec.label}</span>
              {isActive && (
                <span className="w-2 h-2 rounded-full bg-white ml-1"></span>
              )}
            </button>
          );
        })}
      </nav>

      {/* MAIN CONTENT WORKSPACE */}
      <main className="flex-1 relative z-10 p-4 md:p-6 lg:p-8 flex flex-col max-w-7xl w-full mx-auto">
        {currentSectionIndex === 0 && (
          <DailyCommunication
            focusedIndex={focusedIndex}
            isSubMenu={isSubMenu}
            onEnterSubMenu={() => {
              setIsSubMenu(true);
              setFocusedIndex(0);
            }}
            onExitSubMenu={() => {
              setIsSubMenu(false);
              setFocusedIndex(0);
            }}
            triggerSelect={triggerSelect}
            onSelectHandled={() => setTriggerSelect(false)}
            activeItemCount={handleActiveItemCount}
          />
        )}

        {currentSectionIndex === 1 && (
          <KeyboardAssistant
            focusedIndex={focusedIndex}
            triggerSelect={triggerSelect}
            onSelectHandled={() => setTriggerSelect(false)}
            activeItemCount={handleActiveItemCount}
          />
        )}

        {currentSectionIndex === 2 && (
          <GamesSection
            focusedIndex={focusedIndex}
            triggerSelect={triggerSelect}
            onSelectHandled={() => setTriggerSelect(false)}
            activeItemCount={handleActiveItemCount}
          />
        )}
      </main>

      {/* EYE MOVEMENT SIMULATOR & HARDWARE STATUS FOOTER */}
      <footer className="relative z-20 px-4 md:px-8 py-3 bg-surface border-t border-hairline flex flex-col md:flex-row items-center justify-between gap-3">

        {/* Live Detected Eye Gesture Badge */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-xs text-secondary">
            <Eye size={16} className="text-teal-700" />
            <span className="font-semibold text-ink">Eye Signal:</span>
          </div>

          <div className={`
            px-3 py-1 rounded-lg font-mono text-xs md:text-sm font-bold tracking-wider transition-all duration-200 border
            ${gestureFlash === 'LOOK_LEFT' ? 'bg-teal-600 text-white border-teal-700' :
              gestureFlash === 'LOOK_RIGHT' ? 'bg-blue-600 text-white border-blue-600' :
                gestureFlash === 'DOUBLE_BLINK' ? 'bg-amber-500 text-white border-amber-500' :
                  gestureFlash === 'TRIPLE_BLINK' ? 'bg-emerald-600 text-white border-emerald-600' :
                    'bg-inset text-secondary border-hairline'}
          `}>
            {lastGesture || 'READY (WAITING FOR EYE GESTURE)'}
          </div>

          <button
            onClick={() => setIsSettingsOpen(true)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-all ${use1dCnn
              ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
              : 'bg-teal-50 text-teal-800 border-teal-200'
              }`}
            title="Change in Caregiver Settings"
          >
            {use1dCnn ? `1D CNN${lastClassificationTag?.startsWith('1D CNN') ? ` · ${lastClassificationTag.replace('1D CNN ', '')}` : ''}` : 'Direct Signal'}
          </button>

          <div className="text-[11px] text-muted hidden lg:block">
            (Single Blinks: <span className="text-emerald-700 font-medium">Safely Suppressed</span>)
          </div>
        </div>

        {/* Interactive Eye Simulator Buttons (Allows direct testing without hardware) */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-secondary font-semibold mr-1 hidden sm:inline">
            Simulator:
          </span>

          <button
            onClick={() => eyeInputManager.emitGesture('LOOK_LEFT', 'simulator')}
            className="px-2.5 py-1.5 rounded-lg bg-inset hover:bg-subtle text-ink text-xs font-semibold border border-hairline flex items-center gap-1 cursor-pointer transition-all active:scale-95"
            title="Press Left Arrow or 'A'"
          >
            <ChevronLeft size={14} className="text-teal-700" /> Look Left [←]
          </button>

          <button
            onClick={() => eyeInputManager.emitGesture('LOOK_RIGHT', 'simulator')}
            className="px-2.5 py-1.5 rounded-lg bg-inset hover:bg-subtle text-ink text-xs font-semibold border border-hairline flex items-center gap-1 cursor-pointer transition-all active:scale-95"
            title="Press Right Arrow or 'D'"
          >
            Look Right [→] <ChevronRight size={14} className="text-blue-700" />
          </button>

          <button
            onClick={() => eyeInputManager.emitGesture('DOUBLE_BLINK', 'simulator')}
            className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold border border-amber-200 flex items-center gap-1 cursor-pointer transition-all active:scale-95"
            title="Press '2' or 'B' (Double Blink selects/speaks)"
          >
            Double Blink [2]
          </button>

          <button
            onClick={() => eyeInputManager.emitGesture('TRIPLE_BLINK', 'simulator')}
            className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold border border-emerald-200 flex items-center gap-1 cursor-pointer transition-all active:scale-95"
            title="Press '3' or 'T' or Enter (Triple Blink switches sections)"
          >
            Triple Blink [3]
          </button>
        </div>
      </footer>

      {/* CORNER MODALS */}
      <HealthMonitoringModal
        isOpen={isHealthOpen}
        onClose={() => setIsHealthOpen(false)}
        saccadeStats={saccadeStats}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
};

export default App;
