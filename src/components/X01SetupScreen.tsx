import { ArrowLeft, Play, Shuffle } from 'lucide-react';
import type { X01RuleMode, X01StartScore } from '../game/x01Engine';

interface X01SetupScreenProps {
  playerCount: number;
  names: string[];
  startScore: X01StartScore;
  ruleMode: X01RuleMode;
  legsToWin: number;
  onPlayerCountChange: (count: number) => void;
  onNameChange: (idx: number, val: string) => void;
  onShuffleOrder: () => void;
  onStartScoreChange: (score: X01StartScore) => void;
  onRuleModeChange: (mode: X01RuleMode) => void;
  onLegsToWinChange: (legs: number) => void;
  onStart: () => void;
  onBack: () => void;
}

const SCORES: X01StartScore[] = [301, 501, 701, 1001];

export function X01SetupScreen({
  playerCount,
  names,
  startScore,
  ruleMode,
  legsToWin,
  onPlayerCountChange,
  onNameChange,
  onShuffleOrder,
  onStartScoreChange,
  onRuleModeChange,
  onLegsToWinChange,
  onStart,
  onBack,
}: X01SetupScreenProps) {
  return (
    <div className="max-w-[980px] mx-auto px-4 sm:px-6 py-7 sm:py-9">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9ab6a7] hover:text-white mb-5 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Main Menu
      </button>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-white/10">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#d8f23a]">
            Game 01 · Check Out
          </p>
          <h1 className="font-display font-extrabold text-4xl sm:text-5xl text-[#f2f6f4] leading-none mt-1">
            Match Setup
          </h1>
        </div>
        <div className="text-sm text-[#9ab6a7] tabular-nums">
          {startScore} · {ruleMode === 'double-in-out' ? 'Double In & Out' : 'Double Out Only'} · First to {legsToWin}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 mt-6">
        <div className="flex flex-col gap-6">
          {/* 1. Number of players */}
          <section>
            <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#9ab6a7] mb-2.5">
              Number of Players
            </label>
            <div className="grid grid-cols-4 gap-2 p-1 rounded-lg bg-[#0c1a14] border border-white/10">
              {[1, 2, 3, 4].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => onPlayerCountChange(count)}
                  className={`h-11 rounded-md text-sm font-bold tabular-nums transition-colors ${
                    playerCount === count
                      ? 'bg-[#d8f23a] text-[#07100c]'
                      : 'text-[#b7cfc2] hover:bg-white/6 hover:text-white'
                  }`}
                >
                  {count} {count === 1 ? 'Solo' : 'Players'}
                </button>
              ))}
            </div>
          </section>

          {/* 2. Starting score */}
          <section>
            <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#9ab6a7] mb-2.5">
              Game Score
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {SCORES.map((val) => {
                const active = startScore === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => onStartScoreChange(val)}
                    className={`h-16 rounded-lg border flex flex-col items-center justify-center transition-colors ${
                      active
                        ? 'bg-[#14271f] border-[#d8f23a] text-[#d8f23a]'
                        : 'bg-[#0c1a14] border-white/10 text-[#f2f6f4] hover:border-white/25'
                    }`}
                  >
                    <span className="font-display font-extrabold text-3xl leading-none tabular-nums">
                      {val}
                    </span>
                    <span className="text-[11px] text-[#9ab6a7] mt-1">
                      {val === 301 ? 'Quick sprint' : val === 501 ? 'Tournament' : val === 701 ? 'Long leg' : 'Marathon'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. In / Out Rules */}
          <section>
            <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#9ab6a7] mb-2.5">
              Finish &amp; Entry Rule
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onRuleModeChange('double-out')}
                className={`p-4 rounded-lg border text-left transition-colors ${
                  ruleMode === 'double-out'
                    ? 'bg-[#14271f] border-[#d8f23a]'
                    : 'bg-[#0c1a14] border-white/10 hover:border-white/25'
                }`}
              >
                <div className={`font-display font-bold text-xl ${ruleMode === 'double-out' ? 'text-[#d8f23a]' : 'text-[#f2f6f4]'}`}>
                  Double Out Only
                </div>
                <p className="text-xs text-[#a5beb0] mt-1 leading-relaxed">
                  Score immediately from your first dart. Must check out on a double or inner bull.
                </p>
              </button>

              <button
                type="button"
                onClick={() => onRuleModeChange('double-in-out')}
                className={`p-4 rounded-lg border text-left transition-colors ${
                  ruleMode === 'double-in-out'
                    ? 'bg-[#14271f] border-[#d8f23a]'
                    : 'bg-[#0c1a14] border-white/10 hover:border-white/25'
                }`}
              >
                <div className={`font-display font-bold text-xl ${ruleMode === 'double-in-out' ? 'text-[#d8f23a]' : 'text-[#f2f6f4]'}`}>
                  Double In &amp; Out
                </div>
                <p className="text-xs text-[#a5beb0] mt-1 leading-relaxed">
                  Start scoring only after hitting a double or bullseye, and finish on a double or inner bull.
                </p>
              </button>
            </div>
          </section>

          {/* 4. Legs Format */}
          <section>
            <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#9ab6a7] mb-2.5">
              Legs to Win
            </label>
            <div className="grid grid-cols-3 gap-2 p-1 rounded-lg bg-[#0c1a14] border border-white/10">
              {[
                { legs: 1, label: 'Single Leg' },
                { legs: 2, label: 'Best of 3' },
                { legs: 3, label: 'Best of 5' },
              ].map((opt) => (
                <button
                  key={opt.legs}
                  type="button"
                  onClick={() => onLegsToWinChange(opt.legs)}
                  className={`h-11 rounded-md text-sm font-semibold transition-colors ${
                    legsToWin === opt.legs
                      ? 'bg-[#1f4232] text-white'
                      : 'text-[#9ab6a7] hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Right column: Player names & Start button */}
        <aside className="flex flex-col justify-between gap-6 p-5 rounded-xl bg-[#0c1a14] border border-white/10">
          <div>
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9ab6a7]">
                Player Names
              </h2>
              {playerCount > 1 && (
                <button
                  type="button"
                  onClick={onShuffleOrder}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#d8f23a] hover:underline"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  Randomize Order
                </button>
              )}
            </div>

            <div className="flex flex-col gap-3">
              {Array.from({ length: playerCount }).map((_, idx) => (
                <div key={idx}>
                  <label
                    htmlFor={`x01-p-${idx}`}
                    className="block text-[11px] font-medium text-[#89a697] mb-1"
                  >
                    Player {idx + 1}
                  </label>
                  <input
                    id={`x01-p-${idx}`}
                    type="text"
                    maxLength={20}
                    value={names[idx] ?? ''}
                    onChange={(e) => onNameChange(idx, e.target.value)}
                    placeholder={`Player ${idx + 1}`}
                    className="w-full h-11 px-3 rounded-lg bg-[#07100c] border border-white/12 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#d8f23a]"
                  />
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onStart}
            className="w-full h-13 rounded-lg bg-[#d8f23a] hover:brightness-105 text-[#07100c] font-display font-extrabold text-xl tracking-wide flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
          >
            <Play className="w-5 h-5 fill-current" />
            Launch Scoreboard
          </button>
        </aside>
      </div>
    </div>
  );
}
