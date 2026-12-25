import { ArrowLeftRight, Play } from 'lucide-react';
import type { SavedMatchSummary } from '../game/types';

interface SetupScreenProps {
  doubles: boolean;
  bestOf: number;
  names: string[];
  history: SavedMatchSummary[];
  starting: boolean;
  randomizerText: string;
  onDoublesChange: (val: boolean) => void;
  onBestOfChange: (val: number) => void;
  onNameChange: (idx: number, val: string) => void;
  onSwapTeams: () => void;
  onStart: () => void;
}

export function SetupScreen({
  doubles,
  bestOf,
  names,
  history,
  starting,
  randomizerText,
  onDoublesChange,
  onBestOfChange,
  onNameChange,
  onSwapTeams,
  onStart,
}: SetupScreenProps) {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        {/* Left Column: Broadcast Masthead & Rules */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-8">
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-[#9cc2af] mb-3">
              Tournament Broadcast · Tablet Edition
            </p>
            <h1 className="font-display font-extrabold italic text-5xl sm:text-6xl lg:text-7xl leading-[0.94] tracking-tight text-[#f2f6f4] [text-wrap:balance]">
              Darts Tennis
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#b4ccc0] max-w-xl leading-relaxed">
              Connect at the oche. Throw three darts to serve, return, and rally across an animated championship court with live broadcast scoring.
            </p>

            {/* Clean 3-rule broadcast strip */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-white/10 pt-6">
              <div>
                <div className="font-display font-bold text-2xl text-[#d8f23a] tabular-nums">01</div>
                <h2 className="font-display font-bold text-lg text-[#f2f6f4] mt-1">Serve sets target</h2>
                <p className="text-sm text-[#99b5a6] mt-1 leading-snug">
                  Your 3-dart score sets the target the receiver must answer.
                </p>
              </div>
              <div>
                <div className="font-display font-bold text-2xl text-[#f5b935] tabular-nums">±19</div>
                <h2 className="font-display font-bold text-lg text-[#f2f6f4] mt-1">Rally continues</h2>
                <p className="text-sm text-[#99b5a6] mt-1 leading-snug">
                  Finish within 19 points of the target to keep the ball in play.
                </p>
              </div>
              <div>
                <div className="font-display font-bold text-2xl text-[#f87171] tabular-nums">±20</div>
                <h2 className="font-display font-bold text-lg text-[#f2f6f4] mt-1">Win or miss</h2>
                <p className="text-sm text-[#99b5a6] mt-1 leading-snug">
                  Beat the target by 20+ to hit a winner. Fall 20 short and you lose the point.
                </p>
              </div>
            </div>
          </div>

          {/* Recent Tablet Results (if any) */}
          {history.length > 0 && (
            <div className="border-t border-white/10 pt-5">
              <div className="text-xs font-medium text-[#95b3a3] uppercase tracking-wider mb-3">
                Recent Matches on This Tablet
              </div>
              <div className="divide-y divide-white/8">
                {history.slice(0, 3).map((m) => (
                  <div
                    key={m.id}
                    className="py-2.5 flex items-center justify-between gap-4 text-sm"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`font-semibold truncate ${
                          m.winnerTeam === 0 ? 'text-[#d8f23a]' : 'text-[#dce8e2]'
                        }`}
                      >
                        {m.teamAName}
                      </span>
                      <span className="text-white/30 text-xs">vs</span>
                      <span
                        className={`font-semibold truncate ${
                          m.winnerTeam === 1 ? 'text-[#d8f23a]' : 'text-[#dce8e2]'
                        }`}
                      >
                        {m.teamBName}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-[#98b4a5] font-mono-num whitespace-nowrap shrink-0">
                      <span>{m.done.map((g) => `${g[0]}-${g[1]}`).join(' · ')}</span>
                      <span className="text-white/20">·</span>
                      <span>Avg {m.avgA.toFixed(0)}/{m.avgB.toFixed(0)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Match Setup Console */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="flex-1 rounded-xl bg-[#0e1e17] border border-white/12 p-5 sm:p-6 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-2xl tracking-wide text-[#f2f6f4]">
                  Match Setup
                </h2>
                <button
                  type="button"
                  onClick={onSwapTeams}
                  disabled={starting}
                  className="text-xs font-medium text-[#b4ccc0] hover:text-[#d8f23a] flex items-center gap-1.5 transition-colors disabled:opacity-40"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  Swap sides
                </button>
              </div>

              {/* Game Mode Segmented Control */}
              <div>
                <div className="text-xs font-medium text-[#95b3a3] mb-2">Format</div>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#08130e]">
                  {[
                    { val: false, label: 'Singles' },
                    { val: true, label: 'Doubles' },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      disabled={starting}
                      onClick={() => onDoublesChange(opt.val)}
                      className={`min-h-[42px] rounded-md text-sm font-semibold transition-colors ${
                        doubles === opt.val
                          ? 'bg-[#17392a] text-[#d8f23a]'
                          : 'text-[#9ab6a7] hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Match Length Segmented Control */}
              <div>
                <div className="text-xs font-medium text-[#95b3a3] mb-2">Sets to Play</div>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#08130e]">
                  {[
                    { val: 1, label: '1 Set' },
                    { val: 2, label: 'Best of 3' },
                    { val: 3, label: 'Best of 5' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      disabled={starting}
                      onClick={() => onBestOfChange(opt.val)}
                      className={`min-h-[42px] rounded-md text-sm font-semibold transition-colors ${
                        bestOf === opt.val
                          ? 'bg-[#17392a] text-[#d8f23a]'
                          : 'text-[#9ab6a7] hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Player Inputs */}
              <div className="space-y-3">
                <div className="text-xs font-medium text-[#95b3a3]">Players</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="p-name-0" className="flex items-center gap-1.5 text-[11px] text-[#dce8e2] mb-1">
                      <span className="w-2 h-2 rounded-[2px] bg-[#f8faf9]" aria-hidden="true" />
                      Team A · Player 1
                    </label>
                    <input
                      id="p-name-0"
                      type="text"
                      value={names[0]}
                      disabled={starting}
                      onChange={(e) => onNameChange(0, e.target.value)}
                      placeholder="Player 1"
                      maxLength={24}
                      className="w-full min-h-[44px] px-3 rounded-lg bg-[#07120d] border border-white/14 text-[#f2f6f4] text-sm font-medium focus:outline-none focus:border-[#d8f23a]"
                    />
                  </div>
                  <div>
                    <label htmlFor="p-name-1" className="flex items-center gap-1.5 text-[11px] text-[#f6a21c] mb-1">
                      <span className="w-2 h-2 rounded-[2px] bg-[#f6a21c]" aria-hidden="true" />
                      Team B · Player 1
                    </label>
                    <input
                      id="p-name-1"
                      type="text"
                      value={names[1]}
                      disabled={starting}
                      onChange={(e) => onNameChange(1, e.target.value)}
                      placeholder="Player 2"
                      maxLength={24}
                      className="w-full min-h-[44px] px-3 rounded-lg bg-[#07120d] border border-white/14 text-[#f2f6f4] text-sm font-medium focus:outline-none focus:border-[#f6a21c]"
                    />
                  </div>
                  {doubles && (
                    <>
                      <div>
                        <label htmlFor="p-name-2" className="flex items-center gap-1.5 text-[11px] text-[#dce8e2] mb-1">
                          <span className="w-2 h-2 rounded-[2px] bg-[#f8faf9]" aria-hidden="true" />
                          Team A · Player 2
                        </label>
                        <input
                          id="p-name-2"
                          type="text"
                          value={names[2]}
                          disabled={starting}
                          onChange={(e) => onNameChange(2, e.target.value)}
                          placeholder="Player 3"
                          maxLength={24}
                          className="w-full min-h-[44px] px-3 rounded-lg bg-[#07120d] border border-white/14 text-[#f2f6f4] text-sm font-medium focus:outline-none focus:border-[#d8f23a]"
                        />
                      </div>
                      <div>
                        <label htmlFor="p-name-3" className="flex items-center gap-1.5 text-[11px] text-[#f6a21c] mb-1">
                          <span className="w-2 h-2 rounded-[2px] bg-[#f6a21c]" aria-hidden="true" />
                          Team B · Player 2
                        </label>
                        <input
                          id="p-name-3"
                          type="text"
                          value={names[3]}
                          disabled={starting}
                          onChange={(e) => onNameChange(3, e.target.value)}
                          placeholder="Player 4"
                          maxLength={24}
                          className="w-full min-h-[44px] px-3 rounded-lg bg-[#07120d] border border-white/14 text-[#f2f6f4] text-sm font-medium focus:outline-none focus:border-[#f6a21c]"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              {randomizerText && (
                <div className="text-center font-display font-bold text-xl tracking-wide text-[#f5b935]">
                  {randomizerText}
                </div>
              )}
              <button
                type="button"
                disabled={starting}
                onClick={onStart}
                className="w-full min-h-[54px] rounded-lg bg-[#d8f23a] text-[#07100c] font-display font-extrabold text-xl tracking-wide uppercase hover:brightness-105 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Play className="w-5 h-5 fill-current" />
                {starting ? 'Drawing Server…' : 'Randomize Server & Start'}
              </button>
              <p className="text-[11px] text-[#83a393] text-center">
                Keyboard numpad, Bluetooth dartboards, and touch keypad all supported.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
