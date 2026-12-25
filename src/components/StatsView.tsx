import { Trash2 } from 'lucide-react';
import { teamDisplayName } from '../game/engine';
import type { MatchState, SavedMatchSummary, TeamStats } from '../game/types';

interface StatsViewProps {
  S: MatchState | null;
  names: string[];
  doubles: boolean;
  statsA: TeamStats;
  statsB: TeamStats;
  history: SavedMatchSummary[];
  onClearHistory: () => void;
}

interface MirrorRowProps {
  label: string;
  aVal: number;
  bVal: number;
  format?: (n: number) => string;
}

function MirrorRow({ label, aVal, bVal, format = (n) => String(n) }: MirrorRowProps) {
  const sum = aVal + bVal;
  const aPct = sum > 0 ? (aVal / sum) * 100 : 50;
  const bPct = sum > 0 ? (bVal / sum) * 100 : 50;

  return (
    <div className="py-2.5 border-b border-white/8 last:border-b-0">
      <div className="flex items-center justify-between text-sm mb-1.5 tabular-nums">
        <span className="font-display font-bold text-xl text-[#f8faf9] w-20">{format(aVal)}</span>
        <span className="text-xs font-medium text-[#9ab6a7] text-center">{label}</span>
        <span className="font-display font-bold text-xl text-[#f6a21c] w-20 text-right">{format(bVal)}</span>
      </div>
      <div className="grid grid-cols-2 gap-1 h-2">
        <div className="bg-white/8 rounded-l-sm overflow-hidden flex justify-end">
          <div className="h-full bg-[#f8faf9] transition-all duration-300" style={{ width: `${aPct}%` }} />
        </div>
        <div className="bg-white/8 rounded-r-sm overflow-hidden flex justify-start">
          <div className="h-full bg-[#f6a21c] transition-all duration-300" style={{ width: `${bPct}%` }} />
        </div>
      </div>
    </div>
  );
}

function ScoreTrendChart({ aScores, bScores }: { aScores: number[]; bScores: number[] }) {
  const maxLen = Math.max(aScores.length, bScores.length);
  if (maxLen < 2) {
    return (
      <div className="h-44 flex items-center justify-center text-sm text-[#89a898]">
        Throw at least two rounds per side to chart scoring momentum.
      </div>
    );
  }

  const W = 640;
  const H = 180;
  const PAD_X = 32;
  const PAD_Y = 18;
  const plotW = W - PAD_X * 2;
  const plotH = H - PAD_Y * 2;

  const toPoints = (arr: number[]) =>
    arr
      .map((v, i) => {
        const x = PAD_X + (i / Math.max(1, maxLen - 1)) * plotW;
        const y = PAD_Y + (1 - Math.max(0, Math.min(180, v)) / 180) * plotH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" aria-label="Team 3-dart score trend">
      {[0, 60, 100, 140, 180].map((v) => {
        const y = PAD_Y + (1 - v / 180) * plotH;
        return (
          <g key={v}>
            <line x1={PAD_X} y1={y} x2={W - PAD_X} y2={y} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
            <text
              x={PAD_X - 8}
              y={y + 3.5}
              fill="#7ea08f"
              fontSize="10"
              textAnchor="end"
              style={{ fontFamily: '"JetBrains Mono", monospace' }}
            >
              {v}
            </text>
          </g>
        );
      })}
      {aScores.length > 0 && (
        <polyline
          fill="none"
          stroke="#f8faf9"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={toPoints(aScores)}
        />
      )}
      {bScores.length > 0 && (
        <polyline
          fill="none"
          stroke="#f6a21c"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={toPoints(bScores)}
        />
      )}
    </svg>
  );
}

export function StatsView({
  S,
  names,
  doubles,
  statsA,
  statsB,
  history,
  onClearHistory,
}: StatsViewProps) {
  const teamA = teamDisplayName(names, 0, doubles);
  const teamB = teamDisplayName(names, 1, doubles);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-6">
      {/* Top Header Strip */}
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/10 pb-3">
        <div>
          <h2 className="font-display font-extrabold text-3xl tracking-wide text-[#f2f6f4]">
            Live Match Statistics
          </h2>
          <p className="text-xs text-[#98b4a5] mt-0.5">
            {S ? `Head-to-head analytics · Longest rally ${S.longestRally} shots` : 'Start a match to record live analytics'}
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-medium">
          <span className="flex items-center gap-1.5 text-[#f8faf9]">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#f8faf9]" aria-hidden="true" />
            {teamA}
          </span>
          <span className="flex items-center gap-1.5 text-[#f6a21c]">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#f6a21c]" aria-hidden="true" />
            {teamB}
          </span>
        </div>
      </div>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-xl bg-[#0e1c16] border border-white/10 p-5">
          <h3 className="font-display font-bold text-xl text-[#f2f6f4] mb-3">
            Head-to-Head Comparison
          </h3>
          <MirrorRow label="3-Dart Average" aVal={statsA.avg} bVal={statsB.avg} format={(n) => n.toFixed(1)} />
          <MirrorRow label="Serve Average" aVal={statsA.serveAvg} bVal={statsB.serveAvg} format={(n) => n.toFixed(1)} />
          <MirrorRow label="Rally Average" aVal={statsA.rallyAvg} bVal={statsB.rallyAvg} format={(n) => n.toFixed(1)} />
          <MirrorRow label="Highest Score" aVal={statsA.highest} bVal={statsB.highest} />
          <MirrorRow label="Points Won" aVal={statsA.pointsWon} bVal={statsB.pointsWon} />
          <MirrorRow label="Winners (+20 or more)" aVal={statsA.winners} bVal={statsB.winners} />
          <MirrorRow label="Misses (−20 or short)" aVal={statsA.misses} bVal={statsB.misses} />
        </div>

        <div className="lg:col-span-6 flex flex-col gap-5">
          <div className="rounded-xl bg-[#0e1c16] border border-white/10 p-5">
            <h3 className="font-display font-bold text-xl text-[#f2f6f4] mb-3">
              Scoring Momentum
            </h3>
            <ScoreTrendChart aScores={statsA.scoreHistory} bScores={statsB.scoreHistory} />
          </div>

          <div className="rounded-xl bg-[#0e1c16] border border-white/10 p-5">
            <h3 className="font-display font-bold text-xl text-[#f2f6f4] mb-3">
              Power Scoring Milestones
            </h3>
            <div className="grid grid-cols-3 gap-4 text-center">
              {[
                { label: '100–139', a: statsA.tons, b: statsB.tons },
                { label: '140–179', a: statsA.tonForties, b: statsB.tonForties },
                { label: '180 Max', a: statsA.max180s, b: statsB.max180s },
              ].map((m) => (
                <div key={m.label} className="rounded-lg bg-[#08130e] p-3">
                  <div className="text-xs text-[#90af9f] mb-1">{m.label}</div>
                  <div className="flex items-baseline justify-center gap-2 font-display font-extrabold text-3xl tabular-nums">
                    <span className="text-[#f8faf9]">{m.a}</span>
                    <span className="text-white/20 text-lg">/</span>
                    <span className="text-[#f6a21c]">{m.b}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Saved Match History */}
      <div className="rounded-xl bg-[#0e1c16] border border-white/10 p-5">
        <div className="flex items-center justify-between gap-4 mb-3">
          <h3 className="font-display font-bold text-xl text-[#f2f6f4]">
            Saved Match History
          </h3>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="text-xs text-[#fca5a5] hover:text-[#fecaca] flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear history
            </button>
          )}
        </div>
        {history.length === 0 ? (
          <p className="text-sm text-[#89a898] py-4">
            Completed matches are saved automatically on this tablet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-[#91b0a0]">
                  <th className="py-2 pr-4 font-medium">Match</th>
                  <th className="py-2 pr-4 font-medium">Sets</th>
                  <th className="py-2 pr-4 font-medium">Averages</th>
                  <th className="py-2 pr-4 font-medium">Longest Rally</th>
                  <th className="py-2 font-medium text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8 tabular-nums">
                {history.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2.5 pr-4">
                      <span className={m.winnerTeam === 0 ? 'text-[#d8f23a] font-semibold' : 'text-[#f2f6f4]'}>
                        {m.teamAName}
                      </span>
                      <span className="text-white/30 mx-2">vs</span>
                      <span className={m.winnerTeam === 1 ? 'text-[#d8f23a] font-semibold' : 'text-[#f2f6f4]'}>
                        {m.teamBName}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono-num text-[#fbeaa0]">
                      {m.done.map((g) => `${g[0]}-${g[1]}`).join(' · ')}
                    </td>
                    <td className="py-2.5 pr-4 font-mono-num text-[#b7cfc2]">
                      {m.avgA.toFixed(1)} / {m.avgB.toFixed(1)}
                    </td>
                    <td className="py-2.5 pr-4 text-[#b7cfc2]">
                      {m.longestRally} shots
                    </td>
                    <td className="py-2.5 text-right text-xs text-[#89a898]">
                      {new Date(m.date).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
