import { useMemo, useState } from 'react';
import { DARTBOARD_ORDER, sectorAngle } from '../game/darts';

const PRESETS: Array<{ label: string; segments: [number, number, number]; desc: string }> = [
  {
    label: 'Your Plan (11 · 20 · 6)',
    segments: [11, 20, 6],
    desc: '90° / 90° / 180° — wide bottom gap and 20 is directly over the main scoring target.',
  },
  {
    label: 'Autodarts 120° (14 · 18 · 3)',
    segments: [14, 18, 3],
    desc: 'Evenly triangulated around the ring while avoiding straight-down occlusion on the 20.',
  },
  {
    label: 'Off-Bracket 120° (12 · 6 · 19)',
    segments: [12, 6, 19],
    desc: '126° / 126° / 108° — keeps cameras clear of the 20 and avoids 180° blind spots.',
  },
];

function sectorIndex(s: number): number {
  const i = DARTBOARD_ORDER.indexOf(s);
  return i === -1 ? 0 : i;
}

function angularGaps(segments: [number, number, number]): [number, number, number] {
  const degs = segments
    .map((s) => (sectorIndex(s) * 360) / 20)
    .sort((a, b) => a - b);
  return [
    Math.round(degs[1] - degs[0]),
    Math.round(degs[2] - degs[1]),
    Math.round(360 - (degs[2] - degs[0])),
  ];
}

export function RingPlacementGuide() {
  const [selected, setSelected] = useState<[number, number, number]>([11, 20, 6]);
  const [replaceSlot, setReplaceSlot] = useState<0 | 1 | 2>(1);

  const gaps = useMemo(() => angularGaps(selected), [selected]);
  const maxGap = Math.max(...gaps);
  const has20 = selected.includes(20);
  const quality =
    maxGap <= 132 && !has20
      ? { label: 'Optimal 120°', color: 'text-[#d8f23a]' }
      : maxGap <= 145
        ? { label: 'Good (check 20)', color: 'text-[#f5b935]' }
        : { label: 'Uneven Spacing', color: 'text-[#f87171]' };

  const handleSectorClick = (sector: number) => {
    if (selected.includes(sector)) return;
    const next: [number, number, number] = [...selected] as [number, number, number];
    next[replaceSlot] = sector;
    setSelected(next);
    setReplaceSlot(((replaceSlot + 1) % 3) as 0 | 1 | 2);
  };

  const CX = 150;
  const CY = 150;
  const BOARD_R = 94;
  const RING_R = 126;

  return (
    <section className="rounded-xl bg-[#0e1c16] border border-white/10 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3 mb-4 border-b border-white/10 pb-3">
        <div>
          <h3 className="font-display font-bold text-2xl text-[#f2f6f4] leading-none">
            Light Ring 3-Camera Alignment
          </h3>
          <p className="text-xs text-[#98b4a5] mt-1">
            Tap a segment on the ring to test angles · Autodarts recommends ~120° even spacing off the 20
          </p>
        </div>
        <div className={`font-display font-bold text-lg uppercase tracking-wide ${quality.color}`}>
          {quality.label}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* SVG Ring & Camera Triangle */}
        <div className="md:col-span-5 flex justify-center">
          <svg
            viewBox="0 0 300 300"
            className="w-full max-w-[270px] h-auto select-none"
            aria-label="3-camera light ring placement diagram"
          >
            {/* Outer LED Light Ring */}
            <circle
              cx={CX}
              cy={CY}
              r={RING_R}
              fill="none"
              stroke="rgba(255,255,255,0.85)"
              strokeWidth="4"
            />
            <circle
              cx={CX}
              cy={CY}
              r={RING_R + 7}
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1"
            />

            {/* Triangulation polygon between the 3 cameras */}
            <polygon
              points={selected
                .map((s) => {
                  const a = sectorAngle(s);
                  return `${(CX + Math.cos(a) * RING_R).toFixed(1)},${(CY + Math.sin(a) * RING_R).toFixed(1)}`;
                })
                .join(' ')}
              fill={maxGap <= 132 && !has20 ? 'rgba(216,242,58,0.10)' : 'rgba(248,113,113,0.10)'}
              stroke={maxGap <= 132 && !has20 ? 'rgba(216,242,58,0.6)' : 'rgba(248,113,113,0.6)'}
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />

            {/* Dartboard face */}
            <circle cx={CX} cy={CY} r={BOARD_R} fill="#08130e" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5" />
            <circle cx={CX} cy={CY} r={BOARD_R * 0.52} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
            <circle cx={CX} cy={CY} r={BOARD_R * 0.85} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
            <circle cx={CX} cy={CY} r="7" fill="#15803d" />
            <circle cx={CX} cy={CY} r="3.5" fill="#b91c1c" />

            {/* Subtle warning halo on 20 segment */}
            {(() => {
              const a20 = sectorAngle(20);
              return (
                <line
                  x1={CX}
                  y1={CY}
                  x2={CX + Math.cos(a20) * RING_R}
                  y2={CY + Math.sin(a20) * RING_R}
                  stroke={has20 ? 'rgba(248,113,113,0.55)' : 'rgba(255,255,255,0.12)'}
                  strokeWidth={has20 ? '2' : '1'}
                />
              );
            })()}

            {/* Clickable 20 sector markers */}
            {DARTBOARD_ORDER.map((s) => {
              const a = sectorAngle(s);
              const tx = CX + Math.cos(a) * (BOARD_R + 15);
              const ty = CY + Math.sin(a) * (BOARD_R + 15);
              const camIdx = selected.indexOf(s);
              const active = camIdx !== -1;

              return (
                <g
                  key={s}
                  onClick={() => handleSectorClick(s)}
                  className="cursor-pointer"
                >
                  <circle cx={tx} cy={ty} r="10" fill="transparent" />
                  <text
                    x={tx}
                    y={ty + 3.5}
                    fill={active ? '#d8f23a' : s === 20 ? '#fca5a5' : '#a7c2b3'}
                    fontSize="10.5"
                    fontWeight={active ? '800' : '600'}
                    textAnchor="middle"
                    style={{ fontFamily: '"Barlow Condensed", sans-serif' }}
                  >
                    {s}
                  </text>
                </g>
              );
            })}

            {/* Camera Mount Pins on the Light Ring */}
            {selected.map((s, idx) => {
              const a = sectorAngle(s);
              const px = CX + Math.cos(a) * RING_R;
              const py = CY + Math.sin(a) * RING_R;
              const isSelectedSlot = replaceSlot === idx;
              return (
                <g
                  key={`cam-${idx}`}
                  onClick={() => setReplaceSlot(idx as 0 | 1 | 2)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={px}
                    cy={py}
                    r={isSelectedSlot ? 13 : 10.5}
                    fill={s === 20 ? '#f87171' : '#d8f23a'}
                    stroke="#07100c"
                    strokeWidth="2.5"
                  />
                  <text
                    x={px}
                    y={py + 3.5}
                    fill="#07100c"
                    fontSize="9.5"
                    fontWeight="800"
                    textAnchor="middle"
                    style={{ fontFamily: '"JetBrains Mono", monospace' }}
                  >
                    C{idx + 1}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right: Metrics, Presets & Warnings */}
        <div className="md:col-span-7 space-y-4">
          {/* Selected Cameras + Angular Gaps */}
          <div className="grid grid-cols-3 gap-2">
            {selected.map((s, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setReplaceSlot(idx as 0 | 1 | 2)}
                className={`rounded-lg p-2.5 text-left border transition-colors ${
                  replaceSlot === idx
                    ? 'bg-[#17392a] border-[#d8f23a]/60'
                    : 'bg-[#08130e] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="text-[11px] text-[#95b3a3]">Camera {idx + 1}</div>
                <div className="font-display font-extrabold text-2xl text-[#f2f6f4] tabular-nums leading-tight">
                  Seg {s}
                </div>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums text-[#c7dbd0]">
            <span>Angles between cameras:</span>
            <span className="font-mono-num font-bold text-[#f2f6f4]">
              {gaps[0]}° · {gaps[1]}° · {gaps[2]}°
            </span>
          </div>

          {/* Warnings / Tips */}
          <div className="rounded-lg bg-[#091510] border border-white/10 p-3 text-xs leading-relaxed text-[#c7dbd0] space-y-1.5">
            {has20 && (
              <p className="text-[#fca5a5]">
                <strong>Avoid direct 20 mount:</strong> Clustered darts in T20 / D20 block a camera mounted directly above the 20. Offset slightly toward 18 or 12.
              </p>
            )}
            {maxGap > 145 && (
              <p className="text-[#fcd34d]">
                <strong>Large {maxGap}° gap:</strong> Cameras at 11, 20, and 6 form a T-shape with no lower-side coverage, making double/treble hits along the bottom half harder to triangulate.
              </p>
            )}
            {!has20 && maxGap <= 132 && (
              <p className="text-[#d8f23a]">
                <strong>Balanced triangulation:</strong> All three cameras are evenly spaced with clear side-on views across T20 and the lower doubles.
              </p>
            )}
            <p className="text-[#8fad9d]">
              Also mount each camera between the light ring legs rather than on them to reduce dart-impact wobble.
            </p>
          </div>

          {/* Quick Presets */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {PRESETS.map((p) => {
              const active =
                p.segments[0] === selected[0] &&
                p.segments[1] === selected[1] &&
                p.segments[2] === selected[2];
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setSelected(p.segments)}
                  className={`rounded-lg p-2.5 text-left border transition-colors ${
                    active
                      ? 'bg-[#17392a] border-[#d8f23a]/50 text-[#d8f23a]'
                      : 'bg-[#08130e] border-white/10 text-[#dce8e2] hover:border-white/25'
                  }`}
                >
                  <div className="text-xs font-semibold">{p.label}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
