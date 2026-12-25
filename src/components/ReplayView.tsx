import { useMemo, useState } from 'react';
import { Film, Target } from 'lucide-react';
import type { ShotRecord } from '../game/types';
import { DartboardTrace } from './DartboardTrace';

interface ReplayViewProps {
  shots: ShotRecord[];
  onPlayVideo: (shot: ShotRecord) => void;
}

type FilterKey = 'all' | 'winner' | 'miss' | 'high' | 'video';

export function ReplayView({ shots, onPlayVideo }: ReplayViewProps) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const rev = [...shots].reverse();
    switch (filter) {
      case 'winner':
        return rev.filter((s) => s.outcome === 'winner');
      case 'miss':
        return rev.filter((s) => s.outcome === 'miss');
      case 'high':
        return rev.filter((s) => s.score >= 100);
      case 'video':
        return rev.filter((s) => Boolean(s.videoUrl));
      default:
        return rev;
    }
  }, [shots, filter]);

  const selected = filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? null;
  const videoCount = shots.filter((s) => Boolean(s.videoUrl)).length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3">
        <div>
          <h2 className="font-display font-extrabold text-3xl tracking-wide text-[#f2f6f4]">
            Shot Replay Tape
          </h2>
          <p className="text-xs text-[#98b4a5] mt-0.5 tabular-nums">
            {shots.length} throws logged · {videoCount} camera clips captured
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0c1a14] border border-white/10">
          {(
            [
              ['all', 'All'],
              ['winner', 'Winners'],
              ['miss', 'Misses'],
              ['high', '100+'],
              ['video', 'Clips'],
            ] as Array<[FilterKey, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`min-h-[34px] px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === key
                  ? 'bg-[#1a3e2e] text-[#d8f23a]'
                  : 'text-[#9ab6a7] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl bg-[#0e1c16] border border-white/10 py-14 px-6 text-center">
          <p className="text-sm text-[#98b4a5]">
            {filter === 'video'
              ? 'No camera clips captured yet. Turn on the Cam toggle on the live match console to automatically record player throws.'
              : 'No throws match this filter yet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Chronological Shot Feed */}
          <div className="lg:col-span-7 rounded-xl bg-[#0e1c16] border border-white/10 divide-y divide-white/8 max-h-[62vh] overflow-y-auto">
            {filtered.map((s) => {
              const isSelected = selected?.id === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedId(s.id)}
                  className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                    isSelected ? 'bg-[#163126]' : 'hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-2 h-8 rounded-[2px] shrink-0"
                      style={{ backgroundColor: s.team === 0 ? '#f8faf9' : '#f6a21c' }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-semibold text-[#f2f6f4] truncate">
                          {s.playerName}
                        </span>
                        <span className="text-xs text-[#89a898] tabular-nums whitespace-nowrap">
                          S{s.setNumber} · G{s.gameNumber} · {s.scoreCallBefore}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#9bb7a8] mt-0.5 tabular-nums">
                        <span
                          className={
                            s.outcome === 'winner'
                              ? 'text-[#d8f23a] font-semibold'
                              : s.outcome === 'miss'
                                ? 'text-[#f87171] font-semibold'
                                : s.outcome === 'rally'
                                  ? 'text-[#fbbf24] font-semibold'
                                  : 'text-[#b7cfc2]'
                          }
                        >
                          {s.outcome.toUpperCase()}
                        </span>
                        {s.targetBefore !== null && s.diff !== null && (
                          <>
                            <span className="text-white/20">·</span>
                            <span>
                              vs {s.targetBefore} ({s.diff > 0 ? `+${s.diff}` : s.diff})
                            </span>
                          </>
                        )}
                        {s.darts && s.darts.length > 0 && (
                          <>
                            <span className="text-white/20">·</span>
                            <span>{s.darts.map((d) => d.label).join(' ')}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {s.videoUrl && (
                      <Film className="w-4 h-4 text-[#d8f23a]" aria-label="Has video replay" />
                    )}
                    <span className="font-display font-extrabold text-3xl text-[#f2f6f4] tabular-nums w-12 text-right">
                      {s.score}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Shot Inspector */}
          {selected && (
            <div className="lg:col-span-5 rounded-xl bg-[#0e1c16] border border-white/10 p-5 space-y-4">
              <div className="flex items-baseline justify-between gap-3 border-b border-white/10 pb-3">
                <div className="min-w-0">
                  <div className="text-xs text-[#95b3a3] uppercase tracking-wider">
                    Set {selected.setNumber} · Game {selected.gameNumber}
                  </div>
                  <h3 className="font-display font-bold text-2xl text-[#f2f6f4] truncate">
                    {selected.playerName}
                  </h3>
                </div>
                <div className="font-display font-extrabold text-4xl text-[#d8f23a] tabular-nums">
                  {selected.score}
                </div>
              </div>

              {selected.videoUrl && (
                <button
                  type="button"
                  onClick={() => onPlayVideo(selected)}
                  className="w-full min-h-[46px] rounded-lg bg-[#d8f23a] text-[#07100c] font-display font-extrabold text-lg uppercase tracking-wide flex items-center justify-center gap-2 hover:brightness-105 transition-all"
                >
                  <Film className="w-4 h-4" />
                  Watch Shot Replay Clip
                </button>
              )}

              {selected.darts && selected.darts.length > 0 ? (
                <DartboardTrace
                  darts={selected.darts}
                  highlightColor={selected.team === 0 ? '#d8f23a' : '#f6a21c'}
                />
              ) : (
                <div className="py-10 rounded-lg bg-[#08130e] text-center flex flex-col items-center justify-center gap-2 px-4">
                  <Target className="w-8 h-8 text-[#5c7f6e]" />
                  <p className="text-sm text-[#c7dbd0]">
                    Entered directly from real dartboard ({selected.score})
                  </p>
                  <p className="text-xs text-[#84a494]">
                    Enable Oche Cam or use the Dartboard picker to record visuals for each throw.
                  </p>
                </div>
              )}

              <p className="text-xs text-[#b7cfc2] leading-relaxed border-t border-white/10 pt-3">
                {selected.note}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
