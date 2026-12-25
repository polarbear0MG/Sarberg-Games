import { useEffect, useState } from 'react';
import { currentServer, getStakes, pointCall, surnameUpper, teamOf } from '../game/engine';
import type { MatchState, TeamIndex, TeamStats } from '../game/types';

interface ScoreboardBugProps {
  S: MatchState;
  names: string[];
  doubles: boolean;
  need: number;
  statsA: TeamStats;
  statsB: TeamStats;
}

const TEAM_SWATCH = ['#f8faf9', '#f6a21c'] as const;

export function ScoreboardBug({ S, names, doubles, need, statsA, statsB }: ScoreboardBugProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const stakes = getStakes(S, need);
  const totalSets = 2 * need - 1;
  const srvTeam = teamOf(currentServer(S));
  const bestOfLabel = need === 1 ? '1 Set' : `Best of ${totalSets}`;
  const formatLabel = doubles ? 'Doubles' : 'Singles';

  const clockDate = new Date(now);
  const clockStr = `${clockDate.getHours() % 12 || 12}:${String(clockDate.getMinutes()).padStart(2, '0')}`;
  const elapsedSec = Math.max(0, Math.floor(((S.t1 ?? now) - S.t0) / 1000));
  const hrs = Math.floor(elapsedSec / 3600);
  const mins = Math.floor((elapsedSec % 3600) / 60);
  const secs = elapsedSec % 60;
  const durStr =
    hrs > 0
      ? `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const stakesText =
    stakes.label === 'MP'
      ? 'Match Point'
      : stakes.label === 'SP'
        ? 'Set Point'
        : stakes.label === 'BP'
          ? 'Break Point'
          : stakes.label === 'DEUCE'
            ? 'Deuce'
            : '';

  return (
    <section
      aria-label="Championship Scoreboard"
      className={`rounded-xl bg-[#0b2f21] border transition-colors overflow-hidden ${
        stakes.drama ? 'border-[#f5b935]/80 tension-glow' : 'border-[#1d5e43]'
      }`}
    >
      {/* Top Broadcast Meta Strip */}
      <div className="flex items-center justify-between gap-4 px-3.5 py-2 bg-[#071f16] border-b border-white/10">
        <div className="flex items-center gap-2.5 text-xs text-[#b7cfc2] font-medium whitespace-nowrap">
          <span className="font-mono-num text-[#f2f6f4]">{clockStr}</span>
          <span aria-hidden="true" className="text-white/25">·</span>
          <span>{formatLabel}</span>
          <span aria-hidden="true" className="text-white/25">·</span>
          <span>{bestOfLabel}</span>
          {S.tb && (
            <>
              <span aria-hidden="true" className="text-white/25">·</span>
              <span className="text-[#f5b935] font-semibold">Tiebreak to 7</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs whitespace-nowrap shrink-0">
          {stakesText && (
            <span className="font-display font-bold tracking-wider uppercase text-sm text-[#f5b935]">
              {stakesText}
            </span>
          )}
          <span className="font-mono-num text-[#9ab8a9]" title="Match duration">
            {durStr}
          </span>
        </div>
      </div>

      {/* Main Score Grid */}
      <div className="px-3.5 py-2">
        <div
          className="grid items-center gap-x-1.5 text-[11px] font-medium text-[#9ec0af] pb-1"
          style={{
            gridTemplateColumns: `minmax(0, 1fr) repeat(${totalSets}, minmax(30px, 42px)) minmax(40px, 50px) minmax(44px, 56px) minmax(56px, 72px)`,
          }}
        >
          <div className="pl-4">Player / Team</div>
          {Array.from({ length: totalSets }, (_, i) => (
            <div key={i} className="text-center font-mono-num">
              S{i + 1}
            </div>
          ))}
          <div className="text-center">Sets</div>
          <div className="text-center">Games</div>
          <div className="text-center">Pts</div>
        </div>

        {([0, 1] as TeamIndex[]).map((t) => {
          const serving = !S.over && srvTeam === t;
          const winner = S.over && S.winnerTeam === t;
          const hot = stakes.drama && (stakes.team === t || stakes.label === 'DEUCE');
          const st = t === 0 ? statsA : statsB;
          const memberLabel = (doubles ? [t, t + 2] : [t])
            .map((i) => surnameUpper(names[i] || `Player ${i + 1}`))
            .join(' / ');

          return (
            <div
              key={t}
              className={`grid items-center gap-x-1.5 py-1 ${t === 1 ? 'border-t border-white/8' : ''}`}
              style={{
                gridTemplateColumns: `minmax(0, 1fr) repeat(${totalSets}, minmax(30px, 42px)) minmax(40px, 50px) minmax(44px, 56px) minmax(56px, 72px)`,
              }}
            >
              {/* Team / Player Name cell */}
              <div className="flex items-center justify-between gap-2 min-w-0 bg-[#051710] rounded-md px-2.5 py-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-6 rounded-[2px] shrink-0"
                    style={{ backgroundColor: TEAM_SWATCH[t] }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="font-display font-bold text-lg sm:text-[22px] leading-none tracking-wide truncate"
                        style={{ color: winner ? '#d8f23a' : TEAM_SWATCH[t] }}
                      >
                        {memberLabel}
                      </span>
                      {serving && (
                        <span
                          className="w-2.5 h-2.5 rounded-full bg-[#d8f23a] shrink-0"
                          title="Serving"
                          aria-label="Serving"
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-[#8db2a0] leading-tight mt-0.5 tabular-nums whitespace-nowrap overflow-hidden">
                      <span>{st.throws > 0 ? `Avg ${st.avg.toFixed(1)}` : 'Avg —'}</span>
                      {S.thrown[t] !== null && (
                        <>
                          <span aria-hidden="true" className="text-white/20">·</span>
                          <span className="text-[#d6e4dd]">Last {S.thrown[t]}</span>
                        </>
                      )}
                      {winner && (
                        <>
                          <span aria-hidden="true" className="text-white/20">·</span>
                          <span className="text-[#d8f23a] font-semibold">Winner</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Completed Set Scores */}
              {Array.from({ length: totalSets }, (_, i) => {
                const val = S.done[i]?.[t];
                const tieVal = S.tie[i]?.[t];
                return (
                  <div
                    key={i}
                    className="relative h-full min-h-[46px] flex items-center justify-center rounded-md bg-[#051710] font-display font-bold text-xl sm:text-2xl tabular-nums text-[#e6dcad]"
                  >
                    {val !== undefined ? val : <span className="text-white/15">–</span>}
                    {tieVal !== undefined && (
                      <sup className="ml-0.5 text-[10px] font-mono-num text-[#b8ab72] -top-2">
                        {tieVal}
                      </sup>
                    )}
                  </div>
                );
              })}

              {/* Sets Won */}
              <div className="h-full min-h-[46px] flex items-center justify-center rounded-md bg-[#051710] font-display font-extrabold text-xl sm:text-2xl tabular-nums text-[#f2f6f4]">
                {S.sets[t]}
              </div>

              {/* Current Games */}
              <div className="h-full min-h-[46px] flex items-center justify-center rounded-md bg-[#051710] font-display font-extrabold text-2xl sm:text-[28px] tabular-nums text-[#fbeaa0]">
                {S.over ? '–' : S.games[t]}
              </div>

              {/* Current Points */}
              <div
                className={`h-full min-h-[46px] flex items-center justify-center rounded-md font-display font-extrabold text-2xl sm:text-[32px] tabular-nums transition-colors ${
                  hot
                    ? 'bg-[#f5b935] text-[#07100c]'
                    : 'bg-[#04120c] text-[#d8f23a]'
                }`}
              >
                {S.over ? '–' : pointCall(S, t)}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
