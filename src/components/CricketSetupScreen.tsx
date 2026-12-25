import { useState } from 'react';
import { ArrowLeft, Play, Shuffle } from 'lucide-react';
import type { CricketMode } from '../game/cricketEngine';

interface CricketSetupScreenProps {
  playerCount: number;
  names: string[];
  mode: CricketMode;
  starterIdx: number;
  onPlayerCountChange: (count: number) => void;
  onNameChange: (idx: number, val: string) => void;
  onModeChange: (mode: CricketMode) => void;
  onStarterIdxChange: (idx: number) => void;
  onStart: () => void;
  onBack: () => void;
}

export function CricketSetupScreen({
  playerCount,
  names,
  mode,
  starterIdx,
  onPlayerCountChange,
  onNameChange,
  onModeChange,
  onStarterIdxChange,
  onStart,
  onBack,
}: CricketSetupScreenProps) {
  const [diddleText, setDiddleText] = useState('');

  const handleDiddle = () => {
    const pick = Math.floor(Math.random() * playerCount);
    onStarterIdxChange(pick);
    const label = names[pick]?.trim() || `Player ${pick + 1}`;
    setDiddleText(`Closest to the bull: ${label} throws first.`);
  };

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
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#f5b935]">
            Game 03 · Killer (Cricket)
          </p>
          <h1 className="font-display font-extrabold text-4xl sm:text-5xl text-[#f2f6f4] leading-none mt-1">
            Match Setup
          </h1>
        </div>
        <div className="text-sm text-[#9ab6a7]">
          Targets: 20 · 19 · 18 · 17 · 16 · 15 · Bull
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 mt-6">
        <div className="flex flex-col gap-6">
          {/* Mode */}
          <section>
            <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#9ab6a7] mb-2.5">
              Scoring Variant
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onModeChange('standard')}
                className={`p-4 rounded-lg border text-left transition-colors ${
                  mode === 'standard'
                    ? 'bg-[#14271f] border-[#d8f23a]'
                    : 'bg-[#0c1a14] border-white/10 hover:border-white/25'
                }`}
              >
                <div className={`font-display font-bold text-2xl ${mode === 'standard' ? 'text-[#d8f23a]' : 'text-[#f2f6f4]'}`}>
                  Standard Cricket
                </div>
                <p className="text-xs text-[#a5beb0] mt-1.5 leading-relaxed">
                  Extra marks on your open numbers add face value to your score. First to close all 7 targets with the highest (or tied) score wins.
                </p>
              </button>

              <button
                type="button"
                onClick={() => onModeChange('cutthroat')}
                className={`p-4 rounded-lg border text-left transition-colors ${
                  mode === 'cutthroat'
                    ? 'bg-[#1f1911] border-[#f5b935]'
                    : 'bg-[#0c1a14] border-white/10 hover:border-white/25'
                }`}
              >
                <div className={`font-display font-bold text-2xl ${mode === 'cutthroat' ? 'text-[#f5b935]' : 'text-[#f2f6f4]'}`}>
                  Cut-Throat
                </div>
                <p className="text-xs text-[#a5beb0] mt-1.5 leading-relaxed">
                  Extra marks pile points onto every opponent who hasn’t closed that number yet. Close all 7 targets with the lowest score to win.
                </p>
              </button>
            </div>
          </section>

          {/* Player count */}
          <section>
            <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#9ab6a7] mb-2.5">
              Number of Players
            </label>
            <div className="grid grid-cols-3 gap-2 p-1 rounded-lg bg-[#0c1a14] border border-white/10">
              {[2, 3, 4].map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => {
                    onPlayerCountChange(count);
                    if (starterIdx >= count) onStarterIdxChange(0);
                  }}
                  className={`h-11 rounded-md text-sm font-bold tabular-nums transition-colors ${
                    playerCount === count
                      ? 'bg-[#d8f23a] text-[#07100c]'
                      : 'text-[#b7cfc2] hover:bg-white/6 hover:text-white'
                  }`}
                >
                  {count} Players
                </button>
              ))}
            </div>
          </section>

          {/* Quick chalk legend */}
          <section className="p-4 rounded-xl chalkboard-surface border border-white/12">
            <h2 className="font-chalk text-base tracking-wide text-[#d6dfd9] mb-3">
              Marks &amp; Chalk Shorthand
            </h2>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-lg bg-black/25 border border-white/10">
                <div className="font-chalk font-bold text-3xl text-[#eef2ec] leading-none h-9 flex items-center justify-center">
                  X
                </div>
                <div className="text-xs font-semibold text-white mt-1.5">1 Mark</div>
                <div className="text-[11px] text-[#9ab0a4]">Single · Outer Bull (25)</div>
              </div>
              <div className="p-3 rounded-lg bg-black/25 border border-white/10">
                <div className="font-chalk font-bold text-3xl text-[#f5b935] tracking-wider leading-none h-9 flex items-center justify-center">
                  XX
                </div>
                <div className="text-xs font-semibold text-white mt-1.5">2 Marks</div>
                <div className="text-[11px] text-[#9ab0a4]">Double · Inner Bull (50)</div>
              </div>
              <div className="p-3 rounded-lg bg-black/25 border border-white/10">
                <div className="font-chalk font-bold text-3xl text-[#d8f23a] tracking-wider leading-none h-9 flex items-center justify-center">
                  XXX
                </div>
                <div className="text-xs font-semibold text-white mt-1.5">3 Marks · Open</div>
                <div className="text-[11px] text-[#9ab0a4]">Treble closes immediately</div>
              </div>
            </div>
          </section>
        </div>

        {/* Right column: Names + Diddle */}
        <aside className="flex flex-col justify-between gap-6 p-5 rounded-xl bg-[#0c1a14] border border-white/10">
          <div>
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9ab6a7]">
                Players &amp; Starter
              </h2>
              <button
                type="button"
                onClick={handleDiddle}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#f5b935] hover:underline"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Diddle Draw
              </button>
            </div>

            <div className="flex flex-col gap-3">
              {Array.from({ length: playerCount }).map((_, idx) => {
                const isStarter = starterIdx === idx;
                return (
                  <div key={idx}>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor={`ck-p-${idx}`} className="text-[11px] font-medium text-[#89a697]">
                        Player {idx + 1}
                      </label>
                      <button
                        type="button"
                        onClick={() => onStarterIdxChange(idx)}
                        className={`text-[11px] font-semibold transition-colors ${
                          isStarter ? 'text-[#d8f23a]' : 'text-[#739081] hover:text-white'
                        }`}
                      >
                        {isStarter ? 'Starts first' : 'Set starter'}
                      </button>
                    </div>
                    <input
                      id={`ck-p-${idx}`}
                      type="text"
                      maxLength={20}
                      value={names[idx] ?? ''}
                      onChange={(e) => onNameChange(idx, e.target.value)}
                      placeholder={`Player ${idx + 1}`}
                      className={`w-full h-11 px-3 rounded-lg bg-[#07100c] border text-sm text-white placeholder:text-white/30 focus:outline-none ${
                        isStarter ? 'border-[#d8f23a]/60' : 'border-white/12 focus:border-[#d8f23a]'
                      }`}
                    />
                  </div>
                );
              })}
            </div>

            {diddleText && (
              <p className="text-xs text-[#f5b935] mt-3">{diddleText}</p>
            )}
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
