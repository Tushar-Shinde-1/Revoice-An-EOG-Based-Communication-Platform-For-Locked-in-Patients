import React, { useState, useEffect, useRef } from 'react';
import {
  Trophy,
  RotateCcw,
  ArrowLeft,
  Circle,
  Square,
  Triangle,
  Star,
  Bot,
  Users,
  CheckCircle2,
  Grid3X3,
  Target,
  LayoutGrid
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { speechService } from '../services/speechService';

interface GamesSectionProps {
  focusedIndex: number;
  triggerSelect: boolean;
  onSelectHandled: () => void;
  activeItemCount: (count: number) => void;
}

export const GamesSection: React.FC<GamesSectionProps> = ({
  focusedIndex,
  triggerSelect,
  onSelectHandled,
  activeItemCount
}) => {
  const [activeGame, setActiveGame] = useState<'menu' | 'match' | 'memory' | 'tictactoe'>('menu');

  // Inform parent of menu item count if in game picker menu
  useEffect(() => {
    if (activeGame === 'menu') {
      activeItemCount(3);
    }
  }, [activeGame, activeItemCount]);

  // Handle menu selection
  useEffect(() => {
    if (!triggerSelect || activeGame !== 'menu') return;

    if (focusedIndex === 0) {
      setActiveGame('match');
      speechService.speak('Starting Calm Shape Match.');
    } else if (focusedIndex === 1) {
      setActiveGame('memory');
      speechService.speak('Starting Card Memory Match.');
    } else if (focusedIndex === 2) {
      setActiveGame('tictactoe');
      speechService.speak('Starting Tic Tac Toe.');
    }

    onSelectHandled();
  }, [triggerSelect, activeGame, focusedIndex, onSelectHandled]);

  return (
    <div className="w-full flex flex-col h-full gap-4">
      {/* Header / Game Switcher */}
      <div className="flex items-center justify-between pb-2 border-b border-hairline flex-wrap gap-2">
        <div className="flex items-center gap-3">
          {activeGame !== 'menu' && (
            <button
              onClick={() => setActiveGame('menu')}
              className="px-3 py-1.5 rounded-xl bg-surface hover:bg-subtle text-ink flex items-center gap-1.5 text-sm font-semibold border border-hairline transition-all cursor-pointer"
            >
              <ArrowLeft size={16} /> Exit Game
            </button>
          )}
          <h2 className="text-xl md:text-2xl font-bold text-ink flex items-center gap-2">
            <Trophy className="text-amber-700" size={24} />
            {activeGame === 'menu' && 'Cognitive & Eye-Controlled Games'}
            {activeGame === 'match' && 'Calm Shape & Color Match'}
            {activeGame === 'memory' && 'Card Memory Match'}
            {activeGame === 'tictactoe' && 'Tic-Tac-Toe (Patient vs Caretaker / Bot)'}
          </h2>
        </div>

        <div className="text-xs text-secondary bg-surface px-3 py-1 rounded-full border border-hairline">
          Self-Paced: Look Left / Right + Triple-Blink
        </div>
      </div>

      {/* Game Menu Selection */}
      {activeGame === 'menu' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-1 items-center">
          {/* Game 1: Calm Shape & Color Match */}
          <div
            onClick={() => setActiveGame('match')}
            className={`
              p-6 rounded-2xl bg-surface border-2 flex flex-col items-center text-center cursor-pointer transition-all duration-200 shadow-xs
              ${focusedIndex === 0 ? 'eye-focus-active' : 'border-hairline hover:border-strong'}
            `}
          >
            <div className="w-24 h-24 rounded-2xl bg-teal-50 text-teal-700 border border-teal-200 flex items-center justify-center mb-4">
              <Target size={44} />
            </div>
            <h3 className="text-2xl font-bold text-ink mb-2">Shape Match</h3>
            <p className="text-sm text-secondary mb-4">
              No timers or fast moves. Look Left or Right to pick the matching shape &amp; color at your own pace.
            </p>
            <span className="px-3 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-xs font-semibold">
              Calm • Self-Paced
            </span>
          </div>

          {/* Game 2: Memory Match */}
          <div
            onClick={() => setActiveGame('memory')}
            className={`
              p-6 rounded-2xl bg-surface border-2 flex flex-col items-center text-center cursor-pointer transition-all duration-200 shadow-xs
              ${focusedIndex === 1 ? 'eye-focus-active' : 'border-hairline hover:border-strong'}
            `}
          >
            <div className="w-24 h-24 rounded-2xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center mb-4">
              <LayoutGrid size={44} />
            </div>
            <h3 className="text-2xl font-bold text-ink mb-2">Memory Match</h3>
            <p className="text-sm text-secondary mb-4">
              Navigate across hidden cards with Left / Right gaze and Triple-Blink to flip and match pairs!
            </p>
            <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold">
              Left / Right + Triple Blink
            </span>
          </div>

          {/* Game 3: Tic-Tac-Toe */}
          <div
            onClick={() => setActiveGame('tictactoe')}
            className={`
              p-6 rounded-2xl bg-surface border-2 flex flex-col items-center text-center cursor-pointer transition-all duration-200 shadow-xs
              ${focusedIndex === 2 ? 'eye-focus-active' : 'border-hairline hover:border-strong'}
            `}
          >
            <div className="w-24 h-24 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center mb-4">
              <Grid3X3 size={44} />
            </div>
            <h3 className="text-2xl font-bold text-ink mb-2">Tic-Tac-Toe</h3>
            <p className="text-sm text-secondary mb-4">
              Classic 3x3 strategy game. Play turn-by-turn against the Caretaker or the built-in Bot!
            </p>
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
              vs Caretaker or Bot
            </span>
          </div>
        </div>
      )}

      {/* GAME 1: CALM SHAPE & COLOR MATCH */}
      {activeGame === 'match' && (
        <CalmShapeMatchGame
          focusedIndex={focusedIndex}
          triggerSelect={triggerSelect}
          onSelectHandled={onSelectHandled}
          activeItemCount={activeItemCount}
        />
      )}

      {/* GAME 2: CARD MEMORY */}
      {activeGame === 'memory' && (
        <CardMemoryGame
          focusedIndex={focusedIndex}
          triggerSelect={triggerSelect}
          onSelectHandled={onSelectHandled}
          activeItemCount={activeItemCount}
        />
      )}

      {/* GAME 3: TIC-TAC-TOE */}
      {activeGame === 'tictactoe' && (
        <TicTacToeGame
          focusedIndex={focusedIndex}
          triggerSelect={triggerSelect}
          onSelectHandled={onSelectHandled}
          activeItemCount={activeItemCount}
        />
      )}
    </div>
  );
};

// ========================================================
// SUB-GAME 1: CALM SHAPE & COLOR MATCH (Zero-timer, 4 choices)
// ========================================================
interface MatchOption {
  id: string;
  label: string;
  colorClass: string;
  bgClass: string;
  borderClass: string;
  renderIcon: () => React.ReactNode;
}

const MATCH_OPTIONS: MatchOption[] = [
  {
    id: 'teal-circle',
    label: 'Teal Circle',
    colorClass: 'text-teal-700',
    bgClass: 'bg-teal-50',
    borderClass: 'border-teal-200',
    renderIcon: () => <Circle size={48} strokeWidth={2.5} />
  },
  {
    id: 'blue-square',
    label: 'Blue Square',
    colorClass: 'text-blue-700',
    bgClass: 'bg-blue-50',
    borderClass: 'border-blue-200',
    renderIcon: () => <Square size={48} strokeWidth={2.5} />
  },
  {
    id: 'amber-star',
    label: 'Amber Star',
    colorClass: 'text-amber-700',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
    renderIcon: () => <Star size={48} strokeWidth={2.5} />
  },
  {
    id: 'emerald-triangle',
    label: 'Green Triangle',
    colorClass: 'text-emerald-700',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
    renderIcon: () => <Triangle size={48} strokeWidth={2.5} />
  }
];

function shuffleOptions(options: MatchOption[]): MatchOption[] {
  return [...options].sort(() => Math.random() - 0.5);
}

const CalmShapeMatchGame: React.FC<{
  focusedIndex: number;
  triggerSelect: boolean;
  onSelectHandled: () => void;
  activeItemCount: (count: number) => void;
}> = ({ focusedIndex, triggerSelect, onSelectHandled, activeItemCount }) => {
  const [choices, setChoices] = useState<MatchOption[]>(() => shuffleOptions(MATCH_OPTIONS));
  const [target, setTarget] = useState<MatchOption>(() => MATCH_OPTIONS[0]);
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'hint'; text: string } | null>(null);

  const startNextRound = (prevTargetId?: string) => {
    const nextChoices = shuffleOptions(MATCH_OPTIONS);
    const pool = prevTargetId
      ? nextChoices.filter(c => c.id !== prevTargetId)
      : nextChoices;
    const nextTarget = pool[Math.floor(Math.random() * pool.length)];
    setChoices(nextChoices);
    setTarget(nextTarget);
  };

  useEffect(() => {
    activeItemCount(4);
  }, [activeItemCount]);

  const handlePickRef = useRef<(index: number) => void>(() => {});
  handlePickRef.current = (index: number) => {
    const picked = choices[index];
    if (!picked) return;

    if (picked.id === target.id) {
      const nextStreak = streak + 1;
      setScore(s => s + 10);
      setStreak(nextStreak);
      setFeedback({ type: 'success', text: `Matched ${target.label}! +10 points` });
      speechService.playSelectionTone();

      if (nextStreak % 5 === 0) {
        confetti({ particleCount: 50, spread: 60, origin: { y: 0.65 } });
        speechService.speak(`Great job! ${nextStreak} in a row!`);
      } else {
        speechService.speak(`Correct, ${target.label}.`);
      }

      startNextRound(target.id);
    } else {
      setStreak(0);
      setFeedback({ type: 'hint', text: `That was ${picked.label}. Try finding ${target.label}.` });
      speechService.playTone(240, 0.12, 'sine');
    }
  };

  useEffect(() => {
    if (!triggerSelect) return;
    handlePickRef.current(focusedIndex);
    onSelectHandled();
  }, [triggerSelect, focusedIndex, onSelectHandled]);

  const resetGame = () => {
    setScore(0);
    setStreak(0);
    setFeedback(null);
    startNextRound();
  };

  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-5">
      {/* Scoreboard */}
      <div className="flex items-center justify-between w-full max-w-[600px] px-1">
        <div className="flex items-center gap-4 font-mono font-bold">
          <span className="text-teal-700 text-lg">Score: {score}</span>
          <span className="text-amber-700 text-sm">Streak: {streak}</span>
        </div>
        <button
          onClick={resetGame}
          className="px-3 py-1 rounded-lg bg-surface border border-hairline text-xs text-secondary hover:bg-subtle flex items-center gap-1 cursor-pointer font-semibold"
        >
          <RotateCcw size={14} /> Reset Score
        </button>
      </div>

      {/* Target Prompt Card */}
      <div className="w-full max-w-[600px] p-5 rounded-2xl bg-surface border-2 border-teal-600 shadow-xs flex items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
            Find &amp; Select This Shape
          </span>
          <h3 className="text-2xl font-bold text-ink mt-0.5">{target.label}</h3>
          <p className="text-xs text-secondary mt-0.5">
            Look Left / Right to move highlight • Triple-Blink to select
          </p>
        </div>
        <div className={`w-16 h-16 rounded-2xl border flex items-center justify-center shrink-0 ${target.bgClass} ${target.colorClass} ${target.borderClass}`}>
          {target.renderIcon()}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div className={`w-full max-w-[600px] px-4 py-2.5 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 ${
          feedback.type === 'success'
            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
            : 'bg-amber-50 border-amber-300 text-amber-800'
        }`}>
          {feedback.type === 'success' && <CheckCircle2 size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* 4 Large Target Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full max-w-[600px]">
        {choices.map((opt, idx) => {
          const isFocused = focusedIndex === idx;
          return (
            <button
              key={opt.id}
              onClick={() => handlePickRef.current(idx)}
              className={`
                p-5 rounded-2xl border-2 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all duration-200 shadow-xs
                ${isFocused ? 'eye-focus-active' : 'bg-surface border-hairline hover:border-strong hover:bg-inset'}
              `}
            >
              <div className={`w-16 h-16 rounded-2xl border flex items-center justify-center ${opt.bgClass} ${opt.colorClass} ${opt.borderClass}`}>
                {opt.renderIcon()}
              </div>
              <span className="text-sm font-bold text-ink">{opt.label}</span>
            </button>
          );
        })}
      </div>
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
    activeItemCount(8); // 8 cards
  }, [activeItemCount]);

  const handleCardFlipRef = useRef<(index: number) => void>(() => {});
  handleCardFlipRef.current = (index: number) => {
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
          setCards(prev => prev.map((c, i) => i === first || i === second ? { ...c, matched: true } : c));
          setFlippedIndices([]);
          setMatchesCount(m => {
            const newM = m + 1;
            if (newM === 4) {
              confetti({ particleCount: 100, spread: 80, origin: { y: 0.6 } });
              speechService.speak('Congratulations! You matched all pairs!');
            } else {
              speechService.speak('Match found!');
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

  // Handle Triple-Blink Flip
  useEffect(() => {
    if (!triggerSelect) return;
    handleCardFlipRef.current(focusedIndex);
    onSelectHandled();
  }, [triggerSelect, focusedIndex, onSelectHandled]);

  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-4">
      <div className="flex items-center justify-between w-full max-w-[600px] text-ink font-bold">
        <span className="text-blue-700">Pairs Found: {matchesCount} / 4</span>
        <button
          onClick={initCards}
          className="px-3 py-1 rounded-lg bg-surface border border-hairline text-xs text-secondary hover:bg-subtle flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4 w-full max-w-[600px]">
        {cards.map((card, idx) => {
          const isFlipped = flippedIndices.includes(idx) || card.matched;
          const isFocused = focusedIndex === idx;

          return (
            <div
              key={card.id}
              onClick={() => handleCardFlipRef.current(idx)}
              className={`
                aspect-square rounded-2xl flex items-center justify-center text-4xl select-none cursor-pointer
                transition-all duration-200 border-2 shadow-xs font-bold text-muted
                ${isFocused ? 'eye-focus-active' : 'border-hairline'}
                ${card.matched ? 'bg-emerald-50 border-emerald-300' : isFlipped ? 'bg-blue-50 border-blue-300' : 'bg-surface hover:bg-inset'}
              `}
            >
              {isFlipped ? card.symbol : '?'}
            </div>
          );
        })}
      </div>

      <p className="text-xs text-secondary">
        Look Left / Right to traverse cards • Triple-Blink to flip.
      </p>
    </div>
  );
};

// ========================================================
// SUB-GAME 3: TIC-TAC-TOE (Patient vs Caretaker or Bot)
// ========================================================
type Mark = 'X' | 'O' | null;
type OpponentMode = 'bot' | 'caretaker';

const WINNING_LINES: number[][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

function checkWinner(board: Mark[]): { winner: 'X' | 'O'; line: number[] } | null {
  for (const line of WINNING_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a] as 'X' | 'O', line };
    }
  }
  return null;
}

function chooseBotMove(board: Mark[]): number {
  const empty = board.map((v, i) => (v === null ? i : -1)).filter(i => i !== -1);
  if (empty.length === 0) return -1;

  // 1. Win if possible
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = 'O';
    if (checkWinner(copy)?.winner === 'O') return idx;
  }

  // 2. Block patient's immediate win (80% of the time so patient still has fun)
  if (Math.random() < 0.8) {
    for (const idx of empty) {
      const copy = [...board];
      copy[idx] = 'X';
      if (checkWinner(copy)?.winner === 'X') return idx;
    }
  }

  // 3. Take center if open, otherwise random open cell
  if (board[4] === null && Math.random() < 0.65) return 4;
  return empty[Math.floor(Math.random() * empty.length)];
}

const TicTacToeGame: React.FC<{
  focusedIndex: number;
  triggerSelect: boolean;
  onSelectHandled: () => void;
  activeItemCount: (count: number) => void;
}> = ({ focusedIndex, triggerSelect, onSelectHandled, activeItemCount }) => {
  const [mode, setMode] = useState<OpponentMode>('bot');
  const [board, setBoard] = useState<Mark[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [scores, setScores] = useState<{ x: number; o: number; draws: number }>({ x: 0, o: 0, draws: 0 });

  const winResult = checkWinner(board);
  const winner = winResult?.winner ?? null;
  const winningLine = winResult?.line ?? [];
  const isDraw = !winner && board.every(cell => cell !== null);
  const isRoundOver = Boolean(winner || isDraw);
  const isBotThinking = mode === 'bot' && turn === 'O' && !isRoundOver;

  // Sync focus bounds: 9 cells while playing, 1 "Play Again" action when finished
  useEffect(() => {
    activeItemCount(isRoundOver ? 1 : 9);
  }, [isRoundOver, activeItemCount]);

  const resetBoard = (nextMode?: OpponentMode) => {
    if (nextMode) setMode(nextMode);
    setBoard(Array(9).fill(null));
    setTurn('X');
  };

  const applyMove = (index: number, player: 'X' | 'O', currentBoard: Mark[]) => {
    if (currentBoard[index] !== null) return;
    const nextBoard = [...currentBoard];
    nextBoard[index] = player;
    setBoard(nextBoard);
    speechService.playSelectionTone();

    const result = checkWinner(nextBoard);
    if (result) {
      setScores(prev => ({
        ...prev,
        x: result.winner === 'X' ? prev.x + 1 : prev.x,
        o: result.winner === 'O' ? prev.o + 1 : prev.o
      }));
      if (result.winner === 'X') {
        confetti({ particleCount: 70, spread: 70, origin: { y: 0.65 } });
        speechService.speak('You win Tic Tac Toe!');
      } else {
        speechService.speak(mode === 'bot' ? 'Bot wins this round!' : 'Caretaker wins this round!');
      }
      return;
    }

    if (nextBoard.every(cell => cell !== null)) {
      setScores(prev => ({ ...prev, draws: prev.draws + 1 }));
      speechService.speak('It is a draw!');
      return;
    }

    setTurn(player === 'X' ? 'O' : 'X');
  };

  // Bot automatic turn
  useEffect(() => {
    if (!isBotThinking) return;
    const timer = setTimeout(() => {
      const botMove = chooseBotMove(board);
      if (botMove !== -1) {
        applyMove(botMove, 'O', board);
      }
    }, 550);
    return () => clearTimeout(timer);
  }, [isBotThinking, board]);

  const handleCellActionRef = useRef<(index: number) => void>(() => {});
  handleCellActionRef.current = (index: number) => {
    if (isRoundOver) {
      resetBoard();
      speechService.playSelectionTone();
      return;
    }
    if (isBotThinking) return;
    if (mode === 'bot' && turn !== 'X') return;

    if (board[index] !== null) {
      speechService.playTone(220, 0.1, 'sine');
      return;
    }
    applyMove(index, turn, board);
  };

  // Eye Triple-Blink selection
  useEffect(() => {
    if (!triggerSelect) return;
    handleCellActionRef.current(focusedIndex);
    onSelectHandled();
  }, [triggerSelect, focusedIndex, onSelectHandled]);

  const opponentLabel = mode === 'bot' ? 'Bot (O)' : 'Caretaker (O)';

  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-4">
      {/* Mode Switcher & Reset */}
      <div className="flex items-center justify-between w-full max-w-[500px] flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => resetBoard('bot')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition-all ${
              mode === 'bot'
                ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                : 'bg-surface text-secondary border-hairline hover:bg-subtle'
            }`}
          >
            <Bot size={14} /> vs Bot
          </button>
          <button
            onClick={() => resetBoard('caretaker')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition-all ${
              mode === 'caretaker'
                ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                : 'bg-surface text-secondary border-hairline hover:bg-subtle'
            }`}
          >
            <Users size={14} /> vs Caretaker
          </button>
        </div>

        <button
          onClick={() => resetBoard()}
          className="px-3 py-1.5 rounded-xl bg-surface border border-hairline text-xs text-secondary hover:bg-subtle flex items-center gap-1 cursor-pointer font-semibold"
        >
          <RotateCcw size={14} /> New Round
        </button>
      </div>

      {/* Score & Turn Status */}
      <div className="w-full max-w-[500px] p-3.5 rounded-2xl bg-surface border border-hairline flex items-center justify-between gap-2 text-xs md:text-sm">
        <div className="flex items-center gap-3 font-mono font-bold">
          <span className="text-teal-700">Patient (X): {scores.x}</span>
          <span className="text-muted">•</span>
          <span className="text-blue-700">{opponentLabel}: {scores.o}</span>
          <span className="text-muted">•</span>
          <span className="text-secondary">Draws: {scores.draws}</span>
        </div>

        <div className="font-semibold">
          {winner ? (
            <span className={winner === 'X' ? 'text-emerald-700' : 'text-blue-700'}>
              {winner === 'X' ? 'Patient Wins!' : mode === 'bot' ? 'Bot Wins!' : 'Caretaker Wins!'}
            </span>
          ) : isDraw ? (
            <span className="text-amber-700">Draw Game</span>
          ) : isBotThinking ? (
            <span className="text-secondary">Bot thinking...</span>
          ) : (
            <span className={turn === 'X' ? 'text-teal-700' : 'text-blue-700'}>
              Turn: {turn === 'X' ? 'Patient (X)' : opponentLabel}
            </span>
          )}
        </div>
      </div>

      {/* 3x3 Board */}
      <div className="grid grid-cols-3 gap-3 w-full max-w-[500px]" style={{ maxWidth: '380px' }}>
        {board.map((cell, idx) => {
          const isFocused = !isRoundOver && focusedIndex === idx;
          const isWinCell = winningLine.includes(idx);

          return (
            <button
              key={idx}
              onClick={() => handleCellActionRef.current(idx)}
              className={`
                aspect-square rounded-2xl border-2 flex items-center justify-center text-4xl md:text-5xl font-extrabold font-mono cursor-pointer transition-all duration-150 shadow-xs select-none
                ${isWinCell
                  ? 'bg-emerald-50 border-emerald-600'
                  : isFocused
                    ? 'eye-focus-active'
                    : 'bg-surface border-hairline hover:border-strong hover:bg-inset'}
                ${cell === 'X' ? 'text-teal-700' : cell === 'O' ? 'text-blue-700' : 'text-muted'}
              `}
            >
              {cell || ''}
            </button>
          );
        })}
      </div>

      {/* Play Again Button (Eye-Selectable when round ends) */}
      {isRoundOver ? (
        <button
          onClick={() => resetBoard()}
          className="px-6 py-2.5 rounded-xl bg-surface text-teal-800 border-2 font-bold text-sm flex items-center gap-2 cursor-pointer eye-focus-active"
        >
          <RotateCcw size={16} /> Play Again (Triple-Blink)
        </button>
      ) : (
        <p className="text-xs text-secondary text-center">
          {mode === 'bot'
            ? 'Look Left / Right to pick a square • Triple-Blink to place X.'
            : 'Patient places X via eye gaze • Caretaker clicks or uses gaze for O.'}
        </p>
      )}
    </div>
  );
};
