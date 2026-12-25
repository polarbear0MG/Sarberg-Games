import { useEffect, useState } from 'react';
import { Delete, RotateCcw, Shuffle, Undo2, Volume2, VolumeX } from 'lucide-react';
import { isValidThreeDartScore, simulateThreeDarts } from '../game/darts';
import type { AutodartsConnectionStatus } from '../game/autodarts';
import type { DartHit } from '../game/types';
import {
  computeFirst9Average,
  computeX01Average,
  getCheckoutHint,
  type X01MatchState,
} from '../game/x01Engine';
import { DartboardTrace } from './DartboardTrace';

interface X01ScoreboardProps {
  state: X01MatchState;
  canUndo: boolean;
  muted: boolean;
  adStatus: AutodartsConnectionStatus;
  liveDarts: DartHit[];
  onSubmitManualVisit: (score: number, opts: { isDoubleIn: boolean; isDoubleOut: boolean }) => void;
  onSubmitDartsVisit: (darts: DartHit[]) => void;
  onClearLiveDarts: () => void;
  onUndo: () => void;
  onToggleMute: () => void;
  onPlayAgain: () => void;
  onOpenSetup: () => void;
}

const PRESETS = [26, 41, 45, 60, 81, 85, 100, 140, 180] as const;

export function X01Scoreboard({
  state,
  canUndo,
  muted,
  adStatus,
  liveDarts,
  onSubmitManualVisit,
  onSubmitDartsVisit,
  onClearLiveDarts,
  onUndo,
  onToggleMute,
  onPlayAgain,
  onOpenSetup,
}: X01ScoreboardProps) {
  const [inputTab, setInputTab] = useState<'keypad' | 'board'>('keypad');
  const [inputStr, setInputStr] = useState('');
  const [errorText, setErrorText] = useState('');
  const [doubleInTick, setDoubleInTick] = useState(false);
  const [doubleOutTick, setDoubleOutTick] = useState(true);
  const [dartBuilder, setDartBuilder] = useState<DartHit[]>([]);

  const activePlayer = state.players[state.activeIdx];
  const isGameOver = state.winnerIdx !== null;
  const needsDoubleIn = state.ruleMode === 'double-in-out' && !activePlayer.started;

  const parsedNum = inputStr !== '' ? Number(inputStr) : null;
  const isValidInput = parsedNum !== null && isValidThreeDartScore(parsedNum);
  const exactCheckoutAttempt =
    isValidInput && parsedNum === activePlayer.remaining && parsedNum <= 170 && (!needsDoubleIn || doubleInTick);
  const projectedRemaining = isValidInput
    ? needsDoubleIn && !doubleInTick
      ? activePlayer.remaining
      : activePlayer.remaining - parsedNum
    : null;
  const willBust =
    projectedRemaining !== null &&
    (projectedRemaining < 0 || projectedRemaining === 1 || (projectedRemaining === 0 && !doubleOutTick));

  // Reset per-turn toggles whenever active player changes
  useEffect(() => {
    setDoubleInTick(false);
    setDoubleOutTick(true);
    setInputStr('');
    setErrorText('');
    setDartBuilder([]);
  }, [state.activeIdx, state.legNumber, state.history.length]);

  const submitScore = (score: number) => {
    if (isGameOver) return;
    if (!isValidThreeDartScore(score)) {
      setErrorText('Impossible 3-dart score (enter 0–180).');
      return;
    }
    setErrorText('');
    onSubmitManualVisit(score, {
      isDoubleIn: needsDoubleIn ? doubleInTick : true,
      isDoubleOut: doubleOutTick,
    });
  };

  const handleDigit = (d: string) => {
    if (isGameOver) return;
    setErrorText('');
    setInputStr((prev) => {
      const next = prev === '0' ? d : `${prev}${d}`;
      if (next.length <= 3 && Number(next) <= 180) return next;
      return prev;
    });
  };

  // Keyboard support for Bluetooth numpad during X01 play
  useEffect(() => {
    if (inputTab !== 'keypad' || isGameOver) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        setInputStr((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter' && inputStr !== '') {
        submitScore(Number(inputStr));
      } else if (e.key === 'Escape') {
        setInputStr('');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleBoardSelect = (hit: DartHit) => {
    if (isGameOver) return;
    setDartBuilder((prev) => {
      if (prev.length >= 3) return prev;
      return [...prev, hit];
    });
  };

  const handleSimulate = () => {
    if (isGameOver) return;
    const sim = simulateThreeDarts();
    onSubmitDartsVisit(sim.darts);
  };

  const recentTurns = state.history.slice(-8).reverse();
  const gridCols =
    state.players.length === 1
      ? 'grid-cols-1 max-w-xl mx-auto w-full'
      : state.players.length === 2
        ? 'grid-cols-1 sm:grid-cols-2'
        : 'grid-cols-1 sm:grid-cols-2';

  return (
    <div className="h-full max-w-[1480px] mx-auto p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_384px] gap-3 sm:gap-4 lg:items-stretch">
      {/* Left Stage: Cool PDC-Style X01 Scoreboard */}
      <div className="flex flex-col gap-3 min-w-0 min-h-0">
        {/* Top Match Banner */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[#0c1a14] border border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display font-extrabold text-xl sm:text-2xl tracking-wide text-[#f2f6f4] whitespace-nowrap">
              Check Out · {state.startScore}
            </span>
            <span className="text-xs font-mono-num text-[#d8f23a] whitespace-nowrap">
              Leg {state.legNumber}
            </span>
          </div>
          <div className="text-xs text-[#9ab6a7] whitespace-nowrap">
            {state.ruleMode === 'double-in-out' ? 'Double In & Out' : 'Double Out Only'} · First to {state.legsToWin} {state.legsToWin === 1 ? 'leg' : 'legs'}
          </div>
        </div>

        {/* Victory Card */}
        {isGameOver && (
          <div className="shrink-0 px-5 py-4 rounded-xl bg-[#11291e] border border-[#d8f23a]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-broadcast-in">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#d8f23a]">
                Game Shot &amp; The Match
              </div>
              <div className="font-display font-extrabold text-3xl sm:text-4xl text-white leading-tight mt-0.5">
                {state.players[state.winnerIdx!].name} Wins!
              </div>
              <div className="text-xs text-[#b7cfc2] mt-1 font-mono-num">
                3-dart avg: {computeX01Average(state.players[state.winnerIdx!]).toFixed(1)} · Best turn: {state.players[state.winnerIdx!].highestTurn} · Legs: {state.players[state.winnerIdx!].legsWon}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onPlayAgain}
                className="px-4 py-2.5 rounded-lg bg-[#d8f23a] text-[#07100c] text-sm font-bold whitespace-nowrap hover:brightness-105"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={onOpenSetup}
                className="px-4 py-2.5 rounded-lg bg-white/10 text-white text-sm font-semibold whitespace-nowrap hover:bg-white/15"
              >
                Change Rules
              </button>
            </div>
          </div>
        )}

        {/* Player Scoreboard Cards */}
        <div className={`flex-1 min-h-0 grid ${gridCols} gap-3 sm:gap-4 content-center`}>
          {state.players.map((player, idx) => {
            const active = !isGameOver && state.activeIdx === idx;
            const checkout = getCheckoutHint(player.remaining);
            const avg = computeX01Average(player);
            const first9 = computeFirst9Average(player);
            const progress = Math.max(0, Math.min(100, ((state.startScore - player.remaining) / state.startScore) * 100));
            const lockedOut = state.ruleMode === 'double-in-out' && !player.started;

            return (
              <div
                key={idx}
                className={`relative flex flex-col justify-between p-5 sm:p-6 rounded-xl border transition-all ${
                  active
                    ? 'bg-[#10261c] border-[#d8f23a] tension-glow'
                    : 'bg-[#0a1611] border-white/10'
                }`}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 h-4">
                      {active && (
                        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#d8f23a]">
                          Throwing
                        </span>
                      )}
                      {lockedOut && (
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#f5b935]">
                          Needs Double In
                        </span>
                      )}
                    </div>
                    <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-white truncate leading-tight mt-0.5">
                      {player.name}
                    </h2>
                  </div>

                  {/* Leg counter pips */}
                  <div className="flex flex-col items-end shrink-0">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#89a697]">
                      Legs
                    </span>
                    <div className="flex items-center gap-1.5 mt-1">
                      {Array.from({ length: state.legsToWin }).map((_, legIdx) => (
                        <span
                          key={legIdx}
                          className={`w-3.5 h-3.5 rounded-sm border ${
                            legIdx < player.legsWon
                              ? 'bg-[#d8f23a] border-[#d8f23a]'
                              : 'bg-[#07100c] border-white/20'
                          }`}
                          aria-label={legIdx < player.legsWon ? 'Leg won' : 'Leg remaining'}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Giant Countdown Number */}
                <div className="my-5 sm:my-7 text-center">
                  <div
                    className={`font-display font-extrabold leading-none tabular-nums tracking-tight ${
                      state.players.length <= 2 ? 'text-[88px] sm:text-[116px]' : 'text-[72px] sm:text-[88px]'
                    } ${active ? 'text-white' : 'text-[#dce8e2]'}`}
                  >
                    {player.remaining}
                  </div>

                  {/* Checkout Guide Ribbon */}
                  <div className="h-8 mt-2 flex items-center justify-center">
                    {checkout && !lockedOut ? (
                      <span className="font-mono-num text-sm sm:text-base font-bold tracking-wider text-[#f5b935]">
                        Finish: {checkout}
                      </span>
                    ) : player.lastScore !== null ? (
                      <span className="font-mono-num text-xs text-[#8fa99b]">
                        Last visit: {player.lastScore}
                      </span>
                    ) : (
                      <span className="text-xs text-[#6f8b7d]">
                        {lockedOut ? 'Hit any double or bull to start scoring' : 'Ready to throw'}
                      </span>
                    )}
                  </div>

                  {/* Subtle progress bar to 0 */}
                  <div className="w-full h-1.5 rounded-full bg-white/8 overflow-hidden mt-3">
                    <div
                      className="h-full bg-[#d8f23a] transition-all duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>

                {/* Footer Stats */}
                <div className="flex items-center justify-between pt-3.5 border-t border-white/10 text-xs font-mono-num text-[#9ab6a7]">
                  <span>Avg {avg.toFixed(1)}</span>
                  <span aria-hidden="true">·</span>
                  <span>F9 {first9.toFixed(1)}</span>
                  <span aria-hidden="true">·</span>
                  <span>Hi {player.highestTurn}</span>
                  <span aria-hidden="true">·</span>
                  <span>Darts {player.dartsThrown}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Lower Turn History Tape */}
        <div className="shrink-0 px-3.5 py-2 rounded-lg bg-[#0c1a14] border border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-[#a5beb0]">
            {adStatus === 'connected'
              ? 'Autodarts live · throws register per visit'
              : 'Enter 3-dart total on the keypad or switch to Dartboard for per-dart Double In/Out tracking'}
          </div>
          {recentTurns.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {recentTurns.map((t) => (
                <span
                  key={t.id}
                  className={`px-2 py-0.5 rounded border text-[11px] font-mono-num whitespace-nowrap ${
                    t.checkout
                      ? 'bg-[#1a3319] border-[#d8f23a]/60 text-[#d8f23a]'
                      : t.bust
                        ? 'bg-[#351719] border-[#f87171]/50 text-[#fca5a5]'
                        : 'bg-[#07100c] border-white/10 text-[#dce8e2]'
                  }`}
                >
                  {t.playerName.split(' ')[0]} {t.checkout ? 'OUT' : t.bust ? 'BUST' : t.scored}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Console: Keypad & Dartboard Entry */}
      <aside className="flex flex-col gap-3 p-3.5 rounded-xl bg-[#0c1a14] border border-white/10 min-h-0">
        {/* Live Autodarts Visit Buffer */}
        {liveDarts.length > 0 && (
          <div className="p-2.5 rounded-lg bg-[#11291e] border border-[#d8f23a]/40">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-[#d8f23a]">Live Darts ({liveDarts.length}/3)</span>
              <button type="button" onClick={onClearLiveDarts} className="text-[#9ab6a7] hover:text-white">
                Clear
              </button>
            </div>
            <div className="flex items-center gap-1.5 mb-2">
              {liveDarts.map((d, i) => (
                <span
                  key={i}
                  className="flex-1 py-1 rounded bg-[#07100c] text-center font-mono-num text-xs font-bold text-white"
                >
                  {d.label}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onSubmitDartsVisit(liveDarts)}
              className="w-full h-9 rounded-md bg-[#d8f23a] text-[#07100c] text-xs font-bold"
            >
              Submit Visit ({liveDarts.reduce((s, d) => s + d.value, 0)})
            </button>
          </div>
        )}

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#07100c] border border-white/10">
          <button
            type="button"
            onClick={() => setInputTab('keypad')}
            className={`h-9 rounded-md text-xs font-semibold transition-colors ${
              inputTab === 'keypad' ? 'bg-[#1b3a2c] text-[#d8f23a]' : 'text-[#89a697] hover:text-white'
            }`}
          >
            3-Dart Keypad
          </button>
          <button
            type="button"
            onClick={() => setInputTab('board')}
            className={`h-9 rounded-md text-xs font-semibold transition-colors ${
              inputTab === 'board' ? 'bg-[#1b3a2c] text-[#d8f23a]' : 'text-[#89a697] hover:text-white'
            }`}
          >
            Dartboard
          </button>
        </div>

        {inputTab === 'keypad' ? (
          <div className="flex-1 flex flex-col justify-between gap-2.5 min-h-0">
            {/* Score Entry Readout */}
            <div className="p-3 rounded-lg bg-[#07100c] border border-white/12 text-center">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#89a697]">
                {activePlayer.name} · Visit Score
              </div>
              <div className="font-display font-extrabold text-5xl leading-none tabular-nums text-white mt-1 h-12 flex items-center justify-center">
                {inputStr || <span className="text-white/20">0</span>}
              </div>
              <div className="text-xs font-mono-num mt-1 h-4">
                {errorText ? (
                  <span className="text-[#fca5a5]">{errorText}</span>
                ) : willBust ? (
                  <span className="text-[#f87171] font-bold">BUST — score stays {activePlayer.remaining}</span>
                ) : exactCheckoutAttempt && doubleOutTick ? (
                  <span className="text-[#d8f23a] font-bold">CHECKOUT — Game Shot!</span>
                ) : projectedRemaining !== null ? (
                  <span className="text-[#9ab6a7]">Leaves {projectedRemaining}</span>
                ) : (
                  <span className="text-[#6f8b7d]">Target remaining: {activePlayer.remaining}</span>
                )}
              </div>
            </div>

            {/* Contextual Double-In / Double-Out toggles */}
            {needsDoubleIn && (
              <button
                type="button"
                onClick={() => setDoubleInTick((v) => !v)}
                className={`h-10 px-3 rounded-lg border text-xs font-semibold flex items-center justify-between transition-colors ${
                  doubleInTick
                    ? 'bg-[#1a3319] border-[#d8f23a] text-[#d8f23a]'
                    : 'bg-[#2a2110] border-[#f5b935]/50 text-[#f5b935]'
                }`}
              >
                <span>Double In hit this visit?</span>
                <span>{doubleInTick ? 'Yes (Opened)' : 'No (0 pts)'}</span>
              </button>
            )}

            {exactCheckoutAttempt && (
              <button
                type="button"
                onClick={() => setDoubleOutTick((v) => !v)}
                className={`h-10 px-3 rounded-lg border text-xs font-semibold flex items-center justify-between transition-colors ${
                  doubleOutTick
                    ? 'bg-[#1a3319] border-[#d8f23a] text-[#d8f23a]'
                    : 'bg-[#351719] border-[#f87171]/60 text-[#fca5a5]'
                }`}
              >
                <span>Finished on Double / Bull?</span>
                <span>{doubleOutTick ? 'Yes (Checkout)' : 'No (Bust)'}</span>
              </button>
            )}

            {/* Quick Presets */}
            <div className="grid grid-cols-5 gap-1">
              {PRESETS.slice(0, 5).map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={isGameOver}
                  onClick={() => setInputStr(String(n))}
                  className="h-8 rounded bg-[#14271f] hover:bg-[#1e3a2e] border border-white/8 text-xs font-mono-num font-semibold text-[#dce8e2] disabled:opacity-35"
                >
                  {n}
                </button>
              ))}
              {PRESETS.slice(5).map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={isGameOver}
                  onClick={() => setInputStr(String(n))}
                  className="h-8 rounded bg-[#14271f] hover:bg-[#1e3a2e] border border-white/8 text-xs font-mono-num font-semibold text-[#dce8e2] disabled:opacity-35"
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                disabled={isGameOver}
                onClick={() => submitScore(0)}
                className="h-8 rounded bg-[#281619] hover:bg-[#3a1f23] border border-[#f87171]/25 text-xs font-semibold text-[#fca5a5] disabled:opacity-35"
              >
                0
              </button>
            </div>

            {/* 3x4 Numpad */}
            <div className="grid grid-cols-3 gap-1.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={isGameOver}
                  onClick={() => handleDigit(d)}
                  className="h-12 rounded-lg bg-[#14271f] hover:bg-[#1e3a2e] border border-white/10 font-display font-bold text-2xl text-white tabular-nums disabled:opacity-35 active:scale-[0.98]"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                disabled={isGameOver}
                onClick={() => setInputStr((p) => p.slice(0, -1))}
                className="h-12 rounded-lg bg-[#07100c] hover:bg-white/10 border border-white/10 flex items-center justify-center text-[#dce8e2] disabled:opacity-35"
                aria-label="Backspace"
              >
                <Delete className="w-5 h-5" />
              </button>
              <button
                type="button"
                disabled={isGameOver}
                onClick={() => handleDigit('0')}
                className="h-12 rounded-lg bg-[#14271f] hover:bg-[#1e3a2e] border border-white/10 font-display font-bold text-2xl text-white tabular-nums disabled:opacity-35 active:scale-[0.98]"
              >
                0
              </button>
              <button
                type="button"
                disabled={isGameOver || inputStr === ''}
                onClick={() => submitScore(Number(inputStr))}
                className="h-12 rounded-lg bg-[#d8f23a] hover:brightness-105 text-[#07100c] font-display font-extrabold text-xl tracking-wide disabled:opacity-35 active:scale-[0.98]"
              >
                Enter
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col justify-between gap-2 min-h-[260px]">
            <div className="grid grid-cols-3 gap-1.5">
              {[0, 1, 2].map((slot) => (
                <div
                  key={slot}
                  className="h-10 rounded-lg bg-[#07100c] border border-white/10 flex items-center justify-center font-mono-num text-xs font-bold text-white"
                >
                  {dartBuilder[slot] ? dartBuilder[slot].label : <span className="text-white/25">D{slot + 1}</span>}
                </div>
              ))}
            </div>
            <DartboardTrace
              darts={dartBuilder}
              interactive={!isGameOver && dartBuilder.length < 3}
              onSelectDart={handleBoardSelect}
              compact
            />
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={dartBuilder.length === 0}
                onClick={() => setDartBuilder((p) => p.slice(0, -1))}
                className="h-10 rounded-lg bg-[#07100c] hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#dce8e2] disabled:opacity-35"
              >
                Remove Last
              </button>
              <button
                type="button"
                disabled={dartBuilder.length === 0 || isGameOver}
                onClick={() => {
                  onSubmitDartsVisit(dartBuilder);
                  setDartBuilder([]);
                }}
                className="h-10 rounded-lg bg-[#d8f23a] text-[#07100c] text-xs font-bold disabled:opacity-35"
              >
                Submit ({dartBuilder.reduce((s, d) => s + d.value, 0)})
              </button>
            </div>
          </div>
        )}

        {/* Utility row */}
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            className="h-10 rounded-lg bg-[#07100c] hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#dce8e2] flex items-center justify-center gap-1 disabled:opacity-35"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo
          </button>
          <button
            type="button"
            disabled={isGameOver}
            onClick={handleSimulate}
            className="h-10 rounded-lg bg-[#07100c] hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#dce8e2] flex items-center justify-center gap-1 disabled:opacity-35"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Sim
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="h-10 rounded-lg bg-[#07100c] hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#dce8e2] flex items-center justify-center gap-1"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            {muted ? 'Off' : 'Sound'}
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="h-10 rounded-lg bg-[#07100c] hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#dce8e2] flex items-center justify-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </aside>
    </div>
  );
}
