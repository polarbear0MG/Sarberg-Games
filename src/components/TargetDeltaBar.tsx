import type { MatchState } from '../game/types';

interface TargetDeltaBarProps {
  S: MatchState;
  previewScore: number | null;
  activePlayerName: string;
}

export function TargetDeltaBar({ S, previewScore, activePlayerName }: TargetDeltaBarProps) {
  if (S.over) {
    return null;
  }

  const target = S.target;
  const pct = (v: number) => `${Math.max(0, Math.min(100, (v / 180) * 100))}%`;

  if (target === null) {
    return (
      <div className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-lg bg-[#0d1d16] border border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-display font-bold text-base tracking-wide text-[#d8f23a] uppercase whitespace-nowrap">
            Serve Turn
          </span>
          <span aria-hidden="true" className="text-white/25">·</span>
          <span className="text-sm text-[#d6e4dd] truncate">
            {activePlayerName} sets the target score (0–180)
          </span>
        </div>
        {previewScore !== null && (
          <div className="font-display font-bold text-sm text-[#d8f23a] whitespace-nowrap tabular-nums">
            Target {previewScore}
          </div>
        )}
      </div>
    );
  }

  const loseMax = target - 20;
  const rallyMin = Math.max(0, target - 19);
  const rallyMax = Math.min(180, target + 19);
  const winMin = target + 20;

  const loseWidth = loseMax >= 0 ? (loseMax / 180) * 100 : 0;
  const rallyLeft = (rallyMin / 180) * 100;
  const rallyWidth = ((rallyMax - rallyMin) / 180) * 100;
  const winLeft = winMin <= 180 ? (winMin / 180) * 100 : 100;
  const winWidth = winMin <= 180 ? ((180 - winMin) / 180) * 100 : 0;

  const previewKind =
    previewScore === null
      ? null
      : previewScore >= winMin
        ? 'win'
        : previewScore <= loseMax
          ? 'lose'
          : 'rally';

  return (
    <div className="px-3.5 py-2 rounded-lg bg-[#0d1d16] border border-white/10">
      <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
        <div className="flex items-center gap-2 whitespace-nowrap">
          <span className="text-[#9cb6a8]">Target to beat</span>
          <span className="font-display font-extrabold text-base text-[#f2f6f4] tabular-nums leading-none">
            {target}
          </span>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-medium tabular-nums whitespace-nowrap">
          <span className="text-[#f87171]">
            {loseMax < 0 ? 'Lose: —' : `Lose ≤${loseMax}`}
          </span>
          <span className="text-[#fbbf24]">
            Rally {rallyMin}–{rallyMax}
          </span>
          <span className="text-[#4ade80]">
            {winMin > 180 ? 'Win: —' : `Win ${winMin}+`}
          </span>
        </div>
      </div>

      {/* Horizontal 0..180 threshold gauge */}
      <div className="relative h-3 rounded-sm bg-[#060f0b] overflow-visible">
        <div className="absolute inset-0 flex overflow-hidden rounded-sm">
          {loseWidth > 0 && (
            <div
              className="h-full bg-[#b91c1c]/80"
              style={{ width: `${loseWidth}%` }}
            />
          )}
          <div
            className="h-full bg-[#b45309]/80"
            style={{ marginLeft: `${loseWidth === 0 ? rallyLeft : 0}%`, width: `${rallyWidth}%` }}
          />
          {winWidth > 0 && (
            <div
              className="h-full bg-[#15803d]/85"
              style={{ marginLeft: `${Math.max(0, winLeft - (rallyLeft + rallyWidth))}%`, width: `${winWidth}%` }}
            />
          )}
        </div>

        {/* Target marker */}
        <div
          className="absolute -top-1 bottom-[-4px] w-0.5 bg-white shadow-[0_0_6px_rgba(255,255,255,0.85)]"
          style={{ left: pct(target) }}
          title={`Current target: ${target}`}
        />

        {/* Live input preview marker */}
        {previewScore !== null && (
          <div
            className={`absolute -top-1.5 w-2.5 h-6 -translate-x-1/2 rounded-[2px] border border-[#07100c] transition-all duration-150 ${
              previewKind === 'win'
                ? 'bg-[#d8f23a]'
                : previewKind === 'lose'
                  ? 'bg-[#ff6b6b]'
                  : 'bg-[#f5b935]'
            }`}
            style={{ left: pct(previewScore) }}
            title={`Entered score: ${previewScore}`}
          />
        )}
      </div>
    </div>
  );
}
