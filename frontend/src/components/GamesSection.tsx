import React, { useState, useEffect, useRef } from 'react';
import { Trophy, RotateCcw, ArrowLeft } from 'lucide-react';
import confetti from 'canvas-confetti';
import { speechService } from '../services/speechService';
import { useLanguage } from '../i18n/LanguageContext';

interface GamesSectionProps {
  focusedIndex: number;
  triggerSelect: boolean;
  onSelectHandled: () => void;
  activeItemCount: (count: number) => void;
  lastGesture: string | null;
}

export const GamesSection: React.FC<GamesSectionProps> = ({
  focusedIndex,
  triggerSelect,
  onSelectHandled,
  activeItemCount,
  lastGesture
}) => {
  const { language, dict } = useLanguage();
  const [activeGame, setActiveGame] = useState<'menu' | 'pong' | 'memory' | 'runner'>('menu');

  useEffect(() => {
    if (activeGame === 'menu') {
      activeItemCount(3);
    }
  }, [activeGame, activeItemCount]);

  useEffect(() => {
    if (!triggerSelect) return;

    if (activeGame === 'menu') {
      if (focusedIndex === 0) {
        setActiveGame('pong');
        speechService.speakLocalized(dict.games.startingPong, { targetLanguage: language });
      } else if (focusedIndex === 1) {
        setActiveGame('memory');
        speechService.speakLocalized(dict.games.startingMemory, { targetLanguage: language });
      } else if (focusedIndex === 2) {
        setActiveGame('runner');
        speechService.speakLocalized(dict.games.startingRunner, { targetLanguage: language });
      }
    }

    onSelectHandled();
  }, [triggerSelect, activeGame, focusedIndex, dict, language, onSelectHandled]);

  return (
    <div className="w-full flex flex-col h-full gap-4">
      {/* Header / Game Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
        <div className="flex items-center gap-3">
          {activeGame !== 'menu' && (
            <button
              onClick={() => setActiveGame('menu')}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 flex items-center gap-1.5 text-sm font-semibold border border-slate-700 transition-all cursor-pointer"
            >
              <ArrowLeft size={16} /> {dict.games.exitGame}
            </button>
          )}
          <h2 className="text-xl md:text-2xl font-bold text-white flex items-center gap-2">
            <Trophy className="text-amber-400" size={24} />
            {activeGame === 'menu' && dict.games.headerMenu}
            {activeGame === 'pong' && dict.games.headerPong}
            {activeGame === 'memory' && dict.games.headerMemory}
            {activeGame === 'runner' && dict.games.headerRunner}
          </h2>
        </div>

        <div className="text-xs text-slate-400 bg-white/5 px-3 py-1 rounded-full border border-white/10">
          {dict.games.controlsBadge}
        </div>
      </div>

      {/* Game Menu Selection */}
      {activeGame === 'menu' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-1 items-center">
          {/* Pong Game Card */}
          <div
            onClick={() => {
              setActiveGame('pong');
              speechService.speakLocalized(dict.games.startingPong, { targetLanguage: language });
            }}
            className={`
              p-6 rounded-2xl bg-slate-900/80 border-2 flex flex-col items-center text-center cursor-pointer transition-all duration-300
              ${focusedIndex === 0 ? 'eye-focus-active !border-cyan-300' : 'border-slate-700/60 hover:border-slate-500'}
            `}
          >
            <div className="w-24 h-24 rounded-2xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 flex items-center justify-center text-5xl mb-4">
              🏓
            </div>
            <h3 className="text-2xl font-bold text-white mb-2">{dict.games.pongTitle}</h3>
            <p className="text-sm text-slate-400 mb-4">{dict.games.pongDesc}</p>
            <span className="px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-semibold">
              {dict.games.pongBadge}
            </span>
          </div>

          {/* Memory Match Card */}
          <div
            onClick={() => {
              setActiveGame('memory');
              speechService.speakLocalized(dict.games.startingMemory, { targetLanguage: language });
            }}
            className={`
              p-6 rounded-2xl bg-slate-900/80 border-2 flex flex-col items-center text-center cursor-pointer transition-all duration-300
              ${focusedIndex === 1 ? 'eye-focus-active !border-cyan-300' : 'border-slate-700/60 hover:border-slate-500'}
            `}
          >
            <div className="w-24 h-24 rounded-2xl bg-purple-500/20 text-purple-400 border border-purple-500/40 flex items-center justify-center text-5xl mb-4">
              🃏
            </div>
            <h3 className="text-2xl font-bold text-white mb-2">{dict.games.memoryTitle}</h3>
            <p className="text-sm text-slate-400 mb-4">{dict.games.memoryDesc}</p>
            <span className="px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 text-xs font-semibold">
              {dict.games.memoryBadge}
            </span>
          </div>

          {/* Lane Runner Card */}
          <div
            onClick={() => {
              setActiveGame('runner');
              speechService.speakLocalized(dict.games.startingRunner, { targetLanguage: language });
            }}
            className={`
              p-6 rounded-2xl bg-slate-900/80 border-2 flex flex-col items-center text-center cursor-pointer transition-all duration-300
              ${focusedIndex === 2 ? 'eye-focus-active !border-cyan-300' : 'border-slate-700/60 hover:border-slate-500'}
            `}
          >
            <div className="w-24 h-24 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center text-5xl mb-4">
              🚀
            </div>
            <h3 className="text-2xl font-bold text-white mb-2">{dict.games.runnerTitle}</h3>
            <p className="text-sm text-slate-400 mb-4">{dict.games.runnerDesc}</p>
            <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold">
              {dict.games.runnerBadge}
            </span>
          </div>
        </div>
      )}

      {activeGame === 'pong' && <EyePongGame lastGesture={lastGesture} />}

      {activeGame === 'memory' && (
        <CardMemoryGame
          focusedIndex={focusedIndex}
          triggerSelect={triggerSelect}
          onSelectHandled={onSelectHandled}
          activeItemCount={activeItemCount}
        />
      )}

      {activeGame === 'runner' && <LaneRunnerGame lastGesture={lastGesture} />}
    </div>
  );
};

// ========================================================
// SUB-GAME 1: EYE PONG (Canvas-based Reflex Pong)
// ========================================================
const EyePongGame: React.FC<{ lastGesture: string | null }> = ({ lastGesture }) => {
  const { dict, format } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [gameOver, setGameOver] = useState<boolean>(false);

  const stateRef = useRef({
    paddleX: 250,
    paddleWidth: 100,
    ballX: 300,
    ballY: 150,
    ballSpeedX: 3.5,
    ballSpeedY: -3.5,
    score: 0,
    isPlaying: true
  });

  useEffect(() => {
    if (!lastGesture) return;
    const s = stateRef.current;
    if (lastGesture === 'LOOK_LEFT') {
      s.paddleX = Math.max(10, s.paddleX - 45);
      speechService.playTone(350, 0.04);
    } else if (lastGesture === 'LOOK_RIGHT') {
      s.paddleX = Math.min(600 - s.paddleWidth - 10, s.paddleX + 45);
      speechService.playTone(450, 0.04);
    }
  }, [lastGesture]);

  const restart = () => {
    stateRef.current = {
      paddleX: 250,
      paddleWidth: 100,
      ballX: 300,
      ballY: 150,
      ballSpeedX: (Math.random() > 0.5 ? 1 : -1) * 3.5,
      ballSpeedY: -3.5,
      score: 0,
      isPlaying: true
    };
    setScore(0);
    setGameOver(false);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const loop = () => {
      const s = stateRef.current;

      if (s.isPlaying) {
        s.ballX += s.ballSpeedX;
        s.ballY += s.ballSpeedY;

        if (s.ballX - 10 <= 0 || s.ballX + 10 >= 600) {
          s.ballSpeedX = -s.ballSpeedX;
          speechService.playTone(280, 0.03);
        }
        if (s.ballY - 10 <= 0) {
          s.ballSpeedY = -s.ballSpeedY;
          speechService.playTone(320, 0.03);
        }

        const paddleY = 360;
        if (
          s.ballY + 10 >= paddleY &&
          s.ballY - 10 <= paddleY + 14 &&
          s.ballX >= s.paddleX &&
          s.ballX <= s.paddleX + s.paddleWidth
        ) {
          s.ballSpeedY = -Math.abs(s.ballSpeedY) * 1.04;
          s.ballSpeedX *= 1.02;
          s.score += 1;
          setScore(s.score);
          speechService.playTone(600, 0.06);

          if (s.score % 5 === 0) {
            confetti({ particleCount: 30, spread: 60, origin: { y: 0.7 } });
          }
        }

        if (s.ballY > 400) {
          s.isPlaying = false;
          setGameOver(true);
          speechService.playTone(180, 0.25, 'sawtooth');
          setHighScore((prev) => Math.max(prev, s.score));
        }
      }

      ctx.fillStyle = '#0b0f19';
      ctx.fillRect(0, 0, 600, 400);

      ctx.strokeStyle = '#1e293b';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(0, 200);
      ctx.lineTo(600, 200);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#06b6d4';
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.roundRect(s.paddleX, 360, s.paddleWidth, 14, 7);
      ctx.fill();

      ctx.fillStyle = '#10b981';
      ctx.shadowColor = '#10b981';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(s.ballX, s.ballY, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-3">
      <div className="flex items-center justify-between w-full max-w-[600px] px-2 text-slate-300 font-mono font-bold">
        <span className="text-cyan-400 text-lg">{format(dict.games.scoreLabel, { score })}</span>
        <span className="text-amber-400 text-lg">
          {format(dict.games.bestLabel, { score: highScore })}
        </span>
      </div>

      <div className="relative rounded-2xl overflow-hidden border-2 border-slate-700 shadow-2xl">
        <canvas
          ref={canvasRef}
          width={600}
          height={400}
          className="w-full max-w-[600px] h-auto block bg-slate-950"
        />

        {gameOver && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
            <h3 className="text-3xl font-black text-rose-400">{dict.games.gameOver}</h3>
            <p className="text-slate-300 font-mono">
              {format(dict.games.finalScore, { score })}
            </p>
            <button
              onClick={restart}
              className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold flex items-center gap-2 cursor-pointer shadow-lg"
            >
              <RotateCcw size={18} /> {dict.games.playAgain}
            </button>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-400">{dict.games.pongHint}</p>
    </div>
  );
};

// ========================================================
// SUB-GAME 2: CARD MEMORY MATCH
// ========================================================
interface CardItem {
  id: number;
  symbol: string;
  matched: boolean;
}

const SYMBOLS = ['🌟', '🍎', '💎', '🔔'];

const CardMemoryGame: React.FC<{
  focusedIndex: number;
  triggerSelect: boolean;
  onSelectHandled: () => void;
  activeItemCount: (count: number) => void;
}> = ({ focusedIndex, triggerSelect, onSelectHandled, activeItemCount }) => {
  const { language, dict, format } = useLanguage();
  const [cards, setCards] = useState<CardItem[]>([]);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [matchesCount, setMatchesCount] = useState<number>(0);

  const initCards = () => {
    const deck = [...SYMBOLS, ...SYMBOLS]
      .sort(() => Math.random() - 0.5)
      .map((sym, idx) => ({ id: idx, symbol: sym, matched: false }));
    setCards(deck);
    setFlippedIndices([]);
    setMatchesCount(0);
  };

  useEffect(() => {
    initCards();
  }, []);

  useEffect(() => {
    activeItemCount(8);
  }, [activeItemCount]);

  const handleCardFlip = (index: number) => {
    if (cards[index]?.matched) return;
    if (flippedIndices.includes(index)) return;
    if (flippedIndices.length >= 2) return;

    speechService.playSelectionTone();
    const nextFlipped = [...flippedIndices, index];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      const [first, second] = nextFlipped;
      if (cards[first].symbol === cards[second].symbol) {
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c, i) => (i === first || i === second ? { ...c, matched: true } : c))
          );
          setFlippedIndices([]);
          setMatchesCount((m) => {
            const newM = m + 1;
            if (newM === 4) {
              confetti({ particleCount: 100, spread: 80, origin: { y: 0.6 } });
              speechService.speakLocalized(dict.games.memoryAllMatched, {
                targetLanguage: language
              });
            } else {
              speechService.speakLocalized(dict.games.memoryMatchFound, {
                targetLanguage: language
              });
            }
            return newM;
          });
        }, 600);
      } else {
        setTimeout(() => {
          setFlippedIndices([]);
          speechService.playTone(220, 0.15, 'sawtooth');
        }, 1000);
      }
    }
  };

  useEffect(() => {
    if (!triggerSelect) return;

    handleCardFlip(focusedIndex);
    onSelectHandled();
  }, [triggerSelect, focusedIndex]);

  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-4">
      <div className="flex items-center justify-between w-full max-w-[600px] text-slate-300 font-bold">
        <span className="text-purple-400">
          {format(dict.games.pairsFound, { found: matchesCount })}
        </span>
        <button
          onClick={initCards}
          className="px-3 py-1 rounded-lg bg-slate-800 text-xs text-slate-300 hover:bg-slate-700 flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw size={14} /> {dict.games.resetBtn}
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4 w-full max-w-[600px]">
        {cards.map((card, idx) => {
          const isFlipped = flippedIndices.includes(idx) || card.matched;
          const isFocused = focusedIndex === idx;

          return (
            <div
              key={card.id}
              onClick={() => handleCardFlip(idx)}
              className={`
                aspect-square rounded-2xl flex items-center justify-center text-4xl select-none cursor-pointer
                transition-all duration-300 border-2
                ${isFocused ? 'eye-focus-active !border-cyan-300' : 'border-slate-700/60'}
                ${card.matched ? 'bg-emerald-950/40 border-emerald-500/50' : isFlipped ? 'bg-purple-900/60' : 'bg-slate-900/80 hover:bg-slate-800'}
              `}
            >
              {isFlipped ? card.symbol : '❓'}
            </div>
          );
        })}
      </div>

      <p className="text-xs text-slate-400">{dict.games.memoryHint}</p>
    </div>
  );
};

// ========================================================
// SUB-GAME 3: LANE RUNNER (3-Lane Reflex Pilot)
// ========================================================
const LaneRunnerGame: React.FC<{ lastGesture: string | null }> = ({ lastGesture }) => {
  const { dict, format } = useLanguage();
  const [lane, setLane] = useState<number>(1);
  const [score, setScore] = useState<number>(0);
  const [stars, setStars] = useState<{ id: number; lane: number; y: number }[]>([]);

  useEffect(() => {
    if (!lastGesture) return;
    if (lastGesture === 'LOOK_LEFT') {
      setLane((prev) => Math.max(0, prev - 1));
      speechService.playTone(400, 0.04);
    } else if (lastGesture === 'LOOK_RIGHT') {
      setLane((prev) => Math.min(2, prev + 1));
      speechService.playTone(500, 0.04);
    }
  }, [lastGesture]);

  useEffect(() => {
    let nextId = 0;
    const interval = setInterval(() => {
      setStars((prev) => [
        ...prev.map((s) => ({ ...s, y: s.y + 12 })),
        ...(Math.random() > 0.4 ? [{ id: nextId++, lane: Math.floor(Math.random() * 3), y: 0 }] : [])
      ]);
    }, 120);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    setStars((prev) => {
      const remaining: typeof prev = [];
      prev.forEach((star) => {
        if (star.y >= 260 && star.y <= 310 && star.lane === lane) {
          setScore((s) => s + 10);
          speechService.playTone(650, 0.05);
        } else if (star.y < 340) {
          remaining.push(star);
        }
      });
      return remaining;
    });
  }, [stars, lane]);

  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-3">
      <div className="flex items-center justify-between w-full max-w-[500px] text-emerald-400 font-mono font-bold text-lg">
        <span>{format(dict.games.scoreLabel, { score })}</span>
        <span className="text-xs text-slate-400 font-sans">{dict.games.laneHint}</span>
      </div>

      <div className="relative w-full max-w-[500px] h-[340px] rounded-2xl bg-slate-950 border-2 border-slate-700 overflow-hidden flex">
        {[0, 1, 2].map((l) => (
          <div key={l} className="flex-1 border-r border-slate-800/80 last:border-r-0 relative">
            {stars
              .filter((s) => s.lane === l)
              .map((s) => (
                <div
                  key={s.id}
                  className="absolute text-2xl animate-spin transition-transform"
                  style={{ top: `${s.y}px`, left: '38%' }}
                >
                  ⭐
                </div>
              ))}

            {lane === l && (
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-4xl filter drop-shadow-[0_0_12px_#06b6d4]">
                🚀
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
