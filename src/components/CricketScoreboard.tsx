import { useState } from 'react';
import { ArrowRight, RotateCcw, Shuffle, Undo2, Volume2, VolumeX } from 'lucide-react';
import {
  CRICKET_TARGETS,
  computeMpr,
  convertDartHitToCricket,
  isTargetDead,
  targetLabel,
  type CricketMatchState,
  type CricketTarget,
} from '../game/cricketEngine';
import type { AutodartsConnectionStatus } from '../game/autodarts';
import type { DartHit } from '../game/types';
import { DartboardTrace } from './DartboardTrace';

interface CricketScoreboardProps {
  state: CricketMatchState;
  canUndo: boolean;
  muted: boolean;
  adStatus: AutodartsConnectionStatus;
  onThrowDart: (target: CricketTarget | 0, multiplier: 0 | 1 | 2 | 3) => void;
  onAdvanceTurn: () => void;
  onSimulateDart: () => void;
  onUndo: () => void;
  onToggleMute: () => void;
  onPlayAgain: () => void;
  onOpenSetup: () => void;
}

const X_TILTS = ['-4deg', '3deg', '-2.5deg'] as const;

function ChalkX({ slot, color, dead }: { slot: number; color: string; dead: boolean }) {
  const slight = slot === 1 ? 1 : slot === 2 ? -0.6 : 0;
  return (
    <svg
      viewBox="0 0 34 36"
      className="w-8 h-9 sm:w-10 sm:h-11 shrink-0"
      style={{ transform: `rotate(${X_TILTS[slot] ?? '0deg'})` }}
      aria-hidden="true"
    >
      <path
        d={`M${7 + slight} 7 L${27 - slight} 29`}
        fill="none"
        stroke={color}
        strokeWidth="4.2"
        strokeLinecap="round"
        className={dead ? '' : 'chalk-stroke-1'}
      />
      <path
        d={`M${26 - slight} 8 L${7 + slight} 29`}
        fill="none"
        stroke={color}
        strokeWidth="4.1"
        strokeLinecap="round"
        className={dead ? '' : 'chalk-stroke-2'}
      />
    </svg>
  );
}

function ChalkMark({ count, dead }: { count: number; dead: boolean }) {
  const clamped = Math.min(3, Math.max(0, count));
  const color = dead
    ? 'rgba(148, 163, 155, 0.42)'
    : clamped >= 3
      ? '#d8f23a'
      : clamped === 2
        ? '#f6c85f'
        : '#f1f4ed';

  if (clamped === 0) {
    return (
      <span className="inline-block w-8 h-[2px] rounded bg-white/10" aria-label="0 marks" />
    );
  }

  return (
    <div
      className="relative flex items-center justify-center gap-0.5 sm:gap-1"
      aria-label={clamped >= 3 ? 'XXX (closed)' : 'X'.repeat(clamped)}
      style={{
        filter: dead ? 'none' : 'drop-shadow(0 1px 1px rgba(0,0,0,0.65))',
      }}
    >
      {Array.from({ length: clamped }).map((_, slot) => (
        <ChalkX key={slot} slot={slot} color={color} dead={dead} />
      ))}
    </div>
  );
}

export function CricketScoreboard({
  state,
  canUndo,
  muted,
  adStatus,
  onThrowDart,
  onAdvanceTurn,
  onSimulateDart,
  onUndo,
  onToggleMute,
  onPlayAgain,
  onOpenSetup,
}: CricketScoreboardProps) {
  const [inputTab, setInputTab] = useState<'targets' | 'board'>('targets');
  const [boardPreview, setBoardPreview] = useState<DartHit[]>([]);

  const activePlayer = state.players[state.activeIdx];
  const isTwoPlayer = state.players.length === 2;
  const turnFull = state.turnDarts.length >= 3;
  const isGameOver = state.winnerIdx !== null;

  // Determine leading score(s)
  const bestScore =
    state.mode === 'standard'
      ? Math.max(...state.players.map((p) => p.score))
      : Math.min(...state.players.map((p) => p.score));
  const scoresDiffer = state.players.some((p) => p.score !== state.players[0].score);

  const recentFeed = state.history.slice(-6).reverse();

  const handleBoardHit = (hit: DartHit) => {
    if (isGameOver) return;
    setBoardPreview((prev) => (prev.length >= 3 ? [hit] : [...prev, hit]));
    const { target, multiplier } = convertDartHitToCricket(hit);
    onThrowDart(target, multiplier);
  };

  return (
    <div className="h-full max-w-[1480px] mx-auto p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_370px] xl:grid-cols-[minmax(0,1fr)_400px] gap-3 sm:gap-4 lg:items-stretch">
      {/* Left Stage: Classic Pub Chalkboard Scoreboard */}
      <div className="flex flex-col gap-3 min-w-0 min-h-0">
        {/* Top match strip */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[#0c1a14] border border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-chalk font-bold text-xl sm:text-2xl tracking-wide text-[#f1f4ed] whitespace-nowrap">
              Killer · {state.mode === 'cutthroat' ? 'Cut-Throat' : 'Standard'}
            </span>
            <span className="text-xs font-mono-num text-[#9ab6a7] whitespace-nowrap">
              Round {state.round}
            </span>
          </div>
          <div className="text-xs text-[#9ab6a7] whitespace-nowrap">
            {isGameOver
              ? `Winner: ${state.players[state.winnerIdx!].name}`
              : state.mode === 'cutthroat'
                ? 'Lowest score wins once all 7 are closed'
                : 'Highest score wins once all 7 are closed'}
          </div>
        </div>

        {/* Victory banner */}
        {isGameOver && (
          <div className="shrink-0 px-5 py-4 rounded-xl bg-[#11291e] border border-[#d8f23a]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-broadcast-in">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#d8f23a]">
                Game Shot · Match Complete
              </div>
              <div className="font-chalk font-bold text-3xl sm:text-4xl text-white leading-tight mt-0.5">
                {state.players[state.winnerIdx!].name} Wins!
              </div>
              <div className="text-xs text-[#b7cfc2] mt-1 font-mono-num">
                Final score: {state.players[state.winnerIdx!].score} pts · {computeMpr(state.players[state.winnerIdx!]).toFixed(2)} MPR (marks/round) · {state.players[state.winnerIdx!].dartsThrown} darts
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

        {/* Wooden-Framed Slate Chalkboard */}
        <div className="flex-1 min-h-0 flex flex-col rounded-xl chalkboard-surface chalk-frame overflow-hidden">
          {isTwoPlayer ? (
            /* Classic 2-Player Symmetrical Pub Chalkboard: P1 | Target Spine | P2 */
            <>
              <div className="grid grid-cols-[1fr_110px_1fr] sm:grid-cols-[1fr_136px_1fr] items-stretch border-b-2 border-white/25">
                {[0, 1].map((idx) => {
                  const p = state.players[idx];
                  const active = !isGameOver && state.activeIdx === idx;
                  const leading = scoresDiffer && p.score === bestScore;
                  const isLeft = idx === 0;
                  return (
                    <div
                      key={idx}
                      className={`px-4 py-3 sm:py-4 flex flex-col justify-between transition-colors ${
                        isLeft ? 'items-start order-1' : 'items-end text-right order-3'
                      } ${active ? 'bg-white/[0.045]' : ''}`}
                    >
                      <div className="flex items-center gap-2 h-4">
                        {active && (
                          <span className="font-chalk text-xs tracking-wider uppercase text-[#d8f23a]">
                            Throwing
                          </span>
                        )}
                        {leading && (
                          <span className="font-chalk text-xs tracking-wider uppercase text-[#f5b935]">
                            {state.mode === 'cutthroat' ? 'Lowest' : 'Lead'}
                          </span>
                        )}
                      </div>
                      <div
                        className={`font-chalk font-bold text-2xl sm:text-3xl tracking-wide truncate max-w-full chalk-text ${
                          active ? 'text-[#d8f23a]' : 'text-[#eef2ec]'
                        }`}
                      >
                        {p.name}
                      </div>
                      <div className="flex items-baseline gap-3 mt-1">
                        <span className="font-chalk font-bold text-5xl sm:text-6xl leading-none tabular-nums text-[#f7f8f3] chalk-text">
                          {p.score}
                        </span>
                        <span
                          className="text-xs font-mono-num text-[#a7b9ae]"
                          title="Marks Per Round (average marks hit per 3-dart turn)"
                        >
                          {computeMpr(p).toFixed(2)} MPR
                        </span>
                      </div>
                    </div>
                  );
                })}

                <div className="order-2 flex flex-col items-center justify-center border-x-2 border-white/25 px-2 text-center bg-black/15">
                  <span className="font-chalk text-sm uppercase tracking-[0.14em] text-[#c7d3cb]">
                    Target
                  </span>
                  <span className="font-chalk font-bold text-lg text-[#f1f4ed] mt-0.5">
                    X · XX · XXX
                  </span>
                </div>
              </div>

              <div className="flex-1 grid grid-rows-7 divide-y divide-white/15">
                {CRICKET_TARGETS.map((target) => {
                  const dead = isTargetDead(state, target);
                  const lastLog = state.turnDarts[state.turnDarts.length - 1];
                  const hitRow = lastLog?.target === target;

                  return (
                    <div
                      key={target}
                      className={`relative grid grid-cols-[1fr_110px_1fr] sm:grid-cols-[1fr_136px_1fr] items-stretch transition-colors ${
                        dead ? 'bg-black/20' : hitRow ? 'bg-white/[0.03]' : ''
                      }`}
                    >
                      {/* P1 Chalk X Marks */}
                      <div
                        className={`flex items-center justify-center px-3 ${
                          !isGameOver && state.activeIdx === 0 && !dead ? 'bg-[#d8f23a]/[0.035]' : ''
                        }`}
                      >
                        <ChalkMark count={state.players[0].marks[target]} dead={dead} />
                      </div>

                      {/* Center Target Spine */}
                      <div className="flex flex-col items-center justify-center border-x-2 border-white/25 bg-black/15">
                        <span
                          className={`font-chalk font-bold text-3xl sm:text-4xl leading-none tabular-nums chalk-text ${
                            dead
                              ? 'text-[#6c7d74]'
                              : target === 25
                                ? 'text-[#f6c85f]'
                                : 'text-[#f4f6f0]'
                          }`}
                        >
                          {targetLabel(target)}
                        </span>
                      </div>

                      {/* P2 Chalk X Marks */}
                      <div
                        className={`flex items-center justify-center px-3 ${
                          !isGameOver && state.activeIdx === 1 && !dead ? 'bg-[#d8f23a]/[0.035]' : ''
                        }`}
                      >
                        <ChalkMark count={state.players[1].marks[target]} dead={dead} />
                      </div>

                      {/* Hand-drawn horizontal chalk strike-through when target is dead */}
                      {dead && (
                        <svg
                          viewBox="0 0 600 10"
                          preserveAspectRatio="none"
                          className="pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 h-2.5 w-[calc(100%-2rem)]"
                          aria-hidden="true"
                        >
                          <line
                            x1="0"
                            y1="5.5"
                            x2="600"
                            y2="4.5"
                            stroke="rgba(218, 226, 218, 0.35)"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            className="chalk-strike"
                          />
                        </svg>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            /* 3–4 Player Multi-Column Pub Chalkboard */
            <div className="flex-1 flex flex-col overflow-x-auto">
              <div
                className="grid border-b-2 border-white/25 min-w-[560px]"
                style={{ gridTemplateColumns: `94px repeat(${state.players.length}, minmax(0, 1fr))` }}
              >
                <div className="flex items-center justify-center border-r-2 border-white/25 bg-black/15 px-2">
                  <span className="font-chalk text-xs uppercase tracking-[0.14em] text-[#c7d3cb]">
                    Target
                  </span>
                </div>
                {state.players.map((p, idx) => {
                  const active = !isGameOver && state.activeIdx === idx;
                  const leading = scoresDiffer && p.score === bestScore;
                  return (
                    <div
                      key={idx}
                      className={`px-2 py-3 text-center border-r last:border-r-0 border-white/15 transition-colors ${
                        active ? 'bg-white/[0.045]' : ''
                      }`}
                    >
                      <div className="h-4 flex items-center justify-center gap-2 font-chalk text-[11px] uppercase tracking-wider">
                        {active && <span className="text-[#d8f23a]">Throwing</span>}
                        {leading && (
                          <span className="text-[#f5b935]">
                            {state.mode === 'cutthroat' ? 'Low' : 'Lead'}
                          </span>
                        )}
                      </div>
                      <div
                        className={`font-chalk font-bold text-xl truncate chalk-text ${
                          active ? 'text-[#d8f23a]' : 'text-[#eef2ec]'
                        }`}
                      >
                        {p.name}
                      </div>
                      <div className="font-chalk font-bold text-4xl leading-none tabular-nums text-[#f7f8f3] chalk-text mt-0.5">
                        {p.score}
                      </div>
                      <div
                        className="text-[11px] font-mono-num text-[#a7b9ae] mt-0.5"
                        title="Marks Per Round (average marks hit per 3-dart turn)"
                      >
                        {computeMpr(p).toFixed(2)} MPR
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex-1 grid grid-rows-7 divide-y divide-white/15 min-w-[560px]">
                {CRICKET_TARGETS.map((target) => {
                  const dead = isTargetDead(state, target);
                  return (
                    <div
                      key={target}
                      className={`relative grid items-stretch ${dead ? 'bg-black/20' : ''}`}
                      style={{ gridTemplateColumns: `94px repeat(${state.players.length}, minmax(0, 1fr))` }}
                    >
                      <div className="flex flex-col items-center justify-center border-r-2 border-white/25 bg-black/15">
                        <span
                          className={`font-chalk font-bold text-2xl sm:text-3xl leading-none tabular-nums chalk-text ${
                            dead ? 'text-[#6c7d74]' : target === 25 ? 'text-[#f6c85f]' : 'text-[#f4f6f0]'
                          }`}
                        >
                          {targetLabel(target)}
                        </span>
                      </div>
                      {state.players.map((p, idx) => (
                        <div
                          key={idx}
                          className={`flex items-center justify-center px-1 border-r last:border-r-0 border-white/15 ${
                            !isGameOver && state.activeIdx === idx && !dead ? 'bg-[#d8f23a]/[0.035]' : ''
                          }`}
                        >
                          <ChalkMark count={p.marks[target]} dead={dead} />
                        </div>
                      ))}

                      {dead && (
                        <svg
                          viewBox="0 0 600 10"
                          preserveAspectRatio="none"
                          className="pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 h-2.5 w-[calc(100%-2rem)]"
                          aria-hidden="true"
                        >
                          <line
                            x1="0"
                            y1="5.5"
                            x2="600"
                            y2="4.5"
                            stroke="rgba(218, 226, 218, 0.35)"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            className="chalk-strike"
                          />
                        </svg>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Lower dart feed strip */}
        <div className="shrink-0 px-3.5 py-2 rounded-lg bg-[#0c1a14] border border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-[#a5beb0]">
            {adStatus === 'connected'
              ? 'Autodarts live · throws register automatically'
              : 'Tap S / D / T or switch to Board view to enter darts'}
          </div>
          {recentFeed.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {recentFeed.map((d) => (
                <span
                  key={d.id}
                  className="px-2 py-0.5 rounded bg-[#07100c] border border-white/10 text-[11px] font-mono-num text-[#dce8e2] whitespace-nowrap"
                >
                  {d.playerName.split(' ')[0]} · {d.label}
                  {d.pointsScored > 0 && (
                    <span className="text-[#f5b935]"> +{d.pointsScored}</span>
                  )}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Console: Fast Touch Cricket Scoring */}
      <aside className="flex flex-col gap-3 p-3.5 rounded-xl bg-[#0c1a14] border border-white/10 min-h-0">
        {/* Current turn darts */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#d8f23a] truncate">
              {isGameOver ? 'Match Over' : `${activePlayer.name}’s Turn`}
            </span>
            <span className="text-xs font-mono-num text-[#9ab6a7]">
              {state.turnDarts.length}/3 Darts
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((slot) => {
              const d = state.turnDarts[slot];
              return (
                <div
                  key={slot}
                  className={`h-12 rounded-lg border flex flex-col items-center justify-center ${
                    d
                      ? d.pointsScored > 0
                        ? 'bg-[#1a2b14] border-[#d8f23a]/50'
                        : 'bg-[#10241c] border-white/18'
                      : 'bg-[#07100c] border-white/8 border-dashed'
                  }`}
                >
                  {d ? (
                    <>
                      <span className="font-mono-num font-bold text-sm text-white leading-none">
                        {d.label}
                      </span>
                      <span className="text-[10px] text-[#9ab6a7] leading-none mt-1">
                        {d.dead && d.target !== 0
                          ? 'Dead'
                          : d.pointsScored > 0
                            ? state.mode === 'cutthroat'
                              ? `+${d.pointsScored} opp`
                              : `+${d.pointsScored} pts`
                            : d.closedNow
                              ? 'Closed'
                              : d.marksApplied > 0
                                ? `${d.marksApplied} mk`
                                : 'No score'}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs font-mono-num text-white/25">D{slot + 1}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Input Mode Tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#07100c] border border-white/10">
          <button
            type="button"
            onClick={() => setInputTab('targets')}
            className={`h-9 rounded-md text-xs font-semibold transition-colors ${
              inputTab === 'targets' ? 'bg-[#1b3a2c] text-[#d8f23a]' : 'text-[#89a697] hover:text-white'
            }`}
          >
            Quick Targets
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

        {inputTab === 'targets' ? (
          <div className="flex-1 flex flex-col justify-between gap-2 min-h-0">
            <div className="flex flex-col gap-1.5">
              {CRICKET_TARGETS.map((target) => {
                const dead = isTargetDead(state, target);
                const disabled = isGameOver || dead;
                if (target === 25) {
                  return (
                    <div key={target} className="grid grid-cols-[64px_1fr_1fr] gap-1.5 items-center">
                      <span
                        className={`font-display font-extrabold text-xl text-center tabular-nums ${
                          dead ? 'text-[#52655d] line-through' : 'text-[#f5b935]'
                        }`}
                      >
                        BULL
                      </span>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onThrowDart(25, 1)}
                        className="h-11 rounded-lg bg-[#142a20] hover:bg-[#1e4232] border border-white/10 text-sm font-bold text-white disabled:opacity-35 transition-colors active:scale-[0.98]"
                      >
                        25 (1 mark)
                      </button>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onThrowDart(25, 2)}
                        className="h-11 rounded-lg bg-[#2a2110] hover:bg-[#3d2f15] border border-[#f5b935]/40 text-sm font-bold text-[#f5b935] disabled:opacity-35 transition-colors active:scale-[0.98]"
                      >
                        50 (2 marks)
                      </button>
                    </div>
                  );
                }

                return (
                  <div key={target} className="grid grid-cols-[64px_1fr_1fr_1fr] gap-1.5 items-center">
                    <span
                      className={`font-display font-extrabold text-2xl text-center tabular-nums ${
                        dead ? 'text-[#52655d] line-through' : 'text-[#f2f6f4]'
                      }`}
                    >
                      {target}
                    </span>
                    {([1, 2, 3] as const).map((mult) => {
                      const prefix = mult === 1 ? 'S' : mult === 2 ? 'D' : 'T';
                      const cls =
                        mult === 3
                          ? 'bg-[#1a3319] hover:bg-[#254923] border-[#d8f23a]/35 text-[#d8f23a]'
                          : mult === 2
                            ? 'bg-[#282213] hover:bg-[#3b3219] border-[#f5b935]/30 text-[#f5b935]'
                            : 'bg-[#14271f] hover:bg-[#1e3a2e] border-white/10 text-[#f2f6f4]';
                      return (
                        <button
                          key={mult}
                          type="button"
                          disabled={disabled}
                          onClick={() => onThrowDart(target, mult)}
                          className={`h-11 rounded-lg border text-sm font-bold font-mono-num disabled:opacity-35 transition-colors active:scale-[0.98] ${cls}`}
                        >
                          {prefix}{target}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              disabled={isGameOver}
              onClick={() => onThrowDart(0, 0)}
              className="h-11 w-full rounded-lg bg-[#07100c] hover:bg-white/10 border border-white/12 text-sm font-semibold text-[#9ab6a7] hover:text-white disabled:opacity-35 transition-colors"
            >
              Miss / Other Number
            </button>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-2 min-h-[260px]">
            <DartboardTrace
              darts={boardPreview}
              interactive={!isGameOver}
              onSelectDart={handleBoardHit}
              compact
            />
            <p className="text-[11px] text-[#89a697] text-center">
              Tap 20–15 or Bull segments. Other numbers record as a miss.
            </p>
          </div>
        )}

        {/* Turn control primary button */}
        <button
          type="button"
          disabled={isGameOver}
          onClick={() => {
            setBoardPreview([]);
            onAdvanceTurn();
          }}
          className={`h-12 w-full rounded-lg font-display font-extrabold text-xl tracking-wide flex items-center justify-center gap-2 transition-all disabled:opacity-40 ${
            turnFull
              ? 'bg-[#d8f23a] text-[#07100c] hover:brightness-105'
              : 'bg-[#173628] text-white hover:bg-[#1f4836]'
          }`}
        >
          Next Player
          <ArrowRight className="w-5 h-5" />
        </button>

        {/* Utility row */}
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            disabled={!canUndo}
            onClick={() => {
              setBoardPreview([]);
              onUndo();
            }}
            className="h-10 rounded-lg bg-[#07100c] hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#dce8e2] flex items-center justify-center gap-1 disabled:opacity-35"
            title="Undo last dart"
          >
            <Undo2 className="w-3.5 h-3.5" />
            Undo
          </button>
          <button
            type="button"
            disabled={isGameOver}
            onClick={onSimulateDart}
            className="h-10 rounded-lg bg-[#07100c] hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#dce8e2] flex items-center justify-center gap-1 disabled:opacity-35"
            title="Simulate a dart throw"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Sim
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="h-10 rounded-lg bg-[#07100c] hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#dce8e2] flex items-center justify-center gap-1"
            title={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            {muted ? 'Off' : 'Sound'}
          </button>
          <button
            type="button"
            onClick={() => {
              setBoardPreview([]);
              onPlayAgain();
            }}
            className="h-10 rounded-lg bg-[#07100c] hover:bg-white/10 border border-white/10 text-xs font-semibold text-[#dce8e2] flex items-center justify-center gap-1"
            title="Restart match"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </aside>
    </div>
  );
}
