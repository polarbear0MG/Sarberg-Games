import { DARTBOARD_ORDER, createDartHit } from '../game/darts';
import type { DartHit } from '../game/types';

interface DartboardTraceProps {
  darts: DartHit[];
  interactive?: boolean;
  onSelectDart?: (hit: DartHit) => void;
  title?: string;
  compact?: boolean;
  highlightColor?: string;
}

const CX = 150;
const CY = 150;
const BOARD_R = 122;

// Ring radii normalized against 1.0 outer edge of board wire
const R_BULL = 0.056 * BOARD_R;
const R_OUTER_BULL = 0.12 * BOARD_R;
const R_TREBLE_IN = 0.48 * BOARD_R;
const R_TREBLE_OUT = 0.55 * BOARD_R;
const R_DOUBLE_IN = 0.80 * BOARD_R;
const R_DOUBLE_OUT = 0.87 * BOARD_R;
const R_NUMBER = 0.945 * BOARD_R;

function wedgePath(innerR: number, outerR: number, startAngle: number, endAngle: number): string {
  const x1 = CX + Math.cos(startAngle) * outerR;
  const y1 = CY + Math.sin(startAngle) * outerR;
  const x2 = CX + Math.cos(endAngle) * outerR;
  const y2 = CY + Math.sin(endAngle) * outerR;
  const x3 = CX + Math.cos(endAngle) * innerR;
  const y3 = CY + Math.sin(endAngle) * innerR;
  const x4 = CX + Math.cos(startAngle) * innerR;
  const y4 = CY + Math.sin(startAngle) * innerR;
  return `M ${x1} ${y1} A ${outerR} ${outerR} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${innerR} ${innerR} 0 0 0 ${x4} ${y4} Z`;
}

export function DartboardTrace({
  darts,
  interactive = false,
  onSelectDart,
  compact = false,
  highlightColor = '#d8f23a',
}: DartboardTraceProps) {
  const slice = (Math.PI * 2) / 20;

  const handleSegment = (sector: number, ring: DartHit['ring']) => {
    if (!interactive || !onSelectDart) return;
    onSelectDart(createDartHit(sector, ring, false));
  };

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      <svg
        viewBox="0 0 300 300"
        className={`w-full h-auto ${compact ? 'max-w-[200px]' : 'max-w-[260px]'}`}
        aria-label="Dartboard shot trace"
      >
        {/* Outer surround */}
        <circle cx={CX} cy={CY} r={BOARD_R + 12} fill="#08130e" stroke="rgba(255,255,255,0.14)" strokeWidth="2" />
        <circle cx={CX} cy={CY} r={BOARD_R} fill="#0b0f0d" />

        {/* 20 scoring wedges */}
        {DARTBOARD_ORDER.map((sector, idx) => {
          const isEven = idx % 2 === 0;
          const a0 = -Math.PI / 2 - slice / 2 + idx * slice;
          const a1 = a0 + slice;
          const singleFill = isEven ? '#111614' : '#e5dfd1';
          const ringFill = isEven ? '#b91c1c' : '#15803d';
          const interactiveCls = interactive ? 'cursor-pointer hover:opacity-80 transition-opacity' : '';

          return (
            <g key={sector}>
              <path
                d={wedgePath(R_OUTER_BULL, R_TREBLE_IN, a0, a1)}
                fill={singleFill}
                stroke="#39443f"
                strokeWidth="0.7"
                className={interactiveCls}
                onClick={() => handleSegment(sector, 'single-inner')}
              />
              <path
                d={wedgePath(R_TREBLE_IN, R_TREBLE_OUT, a0, a1)}
                fill={ringFill}
                stroke="#6b7a72"
                strokeWidth="0.7"
                className={interactiveCls}
                onClick={() => handleSegment(sector, 'treble')}
              />
              <path
                d={wedgePath(R_TREBLE_OUT, R_DOUBLE_IN, a0, a1)}
                fill={singleFill}
                stroke="#39443f"
                strokeWidth="0.7"
                className={interactiveCls}
                onClick={() => handleSegment(sector, 'single-outer')}
              />
              <path
                d={wedgePath(R_DOUBLE_IN, R_DOUBLE_OUT, a0, a1)}
                fill={ringFill}
                stroke="#6b7a72"
                strokeWidth="0.7"
                className={interactiveCls}
                onClick={() => handleSegment(sector, 'double')}
              />
              {/* Outer number */}
              <text
                x={CX + Math.cos(a0 + slice / 2) * R_NUMBER}
                y={CY + Math.sin(a0 + slice / 2) * R_NUMBER + 3.8}
                fill="#dbe6e0"
                fontSize="10.5"
                fontWeight="700"
                textAnchor="middle"
                style={{ fontFamily: '"Barlow Condensed", sans-serif', pointerEvents: 'none' }}
              >
                {sector}
              </text>
            </g>
          );
        })}

        {/* Outer bull (25) */}
        <circle
          cx={CX}
          cy={CY}
          r={R_OUTER_BULL}
          fill="#15803d"
          stroke="#8fa197"
          strokeWidth="1"
          className={interactive ? 'cursor-pointer hover:opacity-80' : ''}
          onClick={() => handleSegment(25, 'outer-bull')}
        />
        {/* Inner bull (50) */}
        <circle
          cx={CX}
          cy={CY}
          r={R_BULL}
          fill="#b91c1c"
          stroke="#8fa197"
          strokeWidth="1"
          className={interactive ? 'cursor-pointer hover:opacity-80' : ''}
          onClick={() => handleSegment(50, 'bull')}
        />

        {/* Dart landing pins */}
        {darts.map((d, idx) => {
          const px = CX + d.x * BOARD_R;
          const py = CY + d.y * BOARD_R;
          return (
            <g key={`${d.label}-${idx}`} style={{ pointerEvents: 'none' }}>
              <circle cx={px} cy={py} r="10.5" fill="rgba(7,16,12,0.55)" />
              <circle
                cx={px}
                cy={py}
                r="7.5"
                fill={d.ring === 'miss' ? '#ff6b6b' : highlightColor}
                stroke="#07100c"
                strokeWidth="2"
              />
              <text
                x={px}
                y={py + 3}
                fill="#07100c"
                fontSize="9"
                fontWeight="800"
                textAnchor="middle"
                style={{ fontFamily: '"JetBrains Mono", monospace' }}
              >
                {idx + 1}
              </text>
            </g>
          );
        })}
      </svg>

      {darts.length > 0 && (
        <div className="mt-1.5 flex items-center justify-center gap-2 text-xs font-mono-num">
          {darts.map((d, idx) => (
            <span
              key={`${d.label}-lbl-${idx}`}
              className="text-[#f2f6f4] flex items-center gap-1"
            >
              <span className="text-[#98b4a5]">{idx + 1}.</span>
              <span className={d.value >= 50 ? 'text-[#d8f23a] font-bold' : d.value === 0 ? 'text-[#f87171]' : ''}>
                {d.label}
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
