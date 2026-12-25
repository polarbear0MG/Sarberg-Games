import type { DartHit } from './types';

export const IMPOSSIBLE_SCORES = new Set([163, 166, 169, 172, 173, 175, 176, 178, 179]);

export const DARTBOARD_ORDER = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17,
  3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
];

export const QUICK_SCORES = [26, 41, 45, 60, 81, 85, 100, 121, 140, 180];

export function isValidThreeDartScore(score: number): boolean {
  return Number.isInteger(score) && score >= 0 && score <= 180 && !IMPOSSIBLE_SCORES.has(score);
}

/**
 * Returns angle in radians for a given dartboard sector (1..20),
 * where 20 is straight up (-PI / 2).
 */
export function sectorAngle(sector: number): number {
  const idx = DARTBOARD_ORDER.indexOf(sector);
  const safeIdx = idx === -1 ? 0 : idx;
  return -Math.PI / 2 + (safeIdx * Math.PI * 2) / 20;
}

/**
 * Generates normalized dartboard coordinates (-1..1 radius) for a dart hit.
 * Adds slight realistic jitter inside the ring so grouped darts look authentic.
 */
export function dartCoords(
  sector: number,
  ring: DartHit['ring'],
  jitter = true
): { x: number; y: number } {
  const j = jitter ? (Math.random() - 0.5) : 0;
  const jr = jitter ? (Math.random() - 0.5) : 0;

  if (ring === 'bull') {
    const a = Math.random() * Math.PI * 2;
    const r = jitter ? Math.random() * 0.032 : 0;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r };
  }
  if (ring === 'outer-bull') {
    const a = Math.random() * Math.PI * 2;
    const r = 0.082 + jr * 0.025;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r };
  }
  if (ring === 'miss') {
    const a = Math.random() * Math.PI * 2;
    const r = 0.94 + Math.random() * 0.04;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r };
  }

  const baseAngle = sectorAngle(sector);
  const angleSpread = (Math.PI * 2) / 20;
  const a = baseAngle + j * angleSpread * 0.58;

  let r = 0.65;
  switch (ring) {
    case 'single-inner':
      r = 0.34 + jr * 0.14;
      break;
    case 'treble':
      r = 0.515 + jr * 0.03;
      break;
    case 'single-outer':
      r = 0.695 + jr * 0.12;
      break;
    case 'double':
      r = 0.835 + jr * 0.03;
      break;
  }

  return { x: Math.cos(a) * r, y: Math.sin(a) * r };
}

export function createDartHit(
  sector: number,
  ring: DartHit['ring'],
  jitter = true
): DartHit {
  let label = 'Miss';
  let value = 0;

  if (ring === 'bull') {
    label = 'Bull';
    value = 50;
  } else if (ring === 'outer-bull') {
    label = '25';
    value = 25;
  } else if (ring === 'miss') {
    label = 'Miss';
    value = 0;
  } else if (ring === 'treble') {
    label = `T${sector}`;
    value = sector * 3;
  } else if (ring === 'double') {
    label = `D${sector}`;
    value = sector * 2;
  } else {
    label = `${sector}`;
    value = sector;
  }

  const { x, y } = dartCoords(sector, ring, jitter);
  return { label, value, ring, sector, x, y };
}

/**
 * Matches the weighted simulation table from Darts_Tennis_f1a3c224.html
 * with full dartboard ring & coordinate metadata for the Shot Trace display.
 */
export function simulateSingleDart(): DartHit {
  const table: Array<{ sector: number; ring: DartHit['ring']; weight: number }> = [
    { sector: 20, ring: 'treble', weight: 12 },
    { sector: 19, ring: 'treble', weight: 6 },
    { sector: 20, ring: 'single-outer', weight: 13 },
    { sector: 20, ring: 'single-inner', weight: 8 },
    { sector: 19, ring: 'single-outer', weight: 9 },
    { sector: 19, ring: 'single-inner', weight: 5 },
    { sector: 18, ring: 'single-outer', weight: 6 },
    { sector: 5, ring: 'single-outer', weight: 13 },
    { sector: 1, ring: 'single-outer', weight: 13 },
    { sector: 5, ring: 'treble', weight: 3 },
    { sector: 1, ring: 'treble', weight: 3 },
    { sector: 18, ring: 'treble', weight: 3 },
    { sector: 25, ring: 'outer-bull', weight: 3 },
    { sector: 50, ring: 'bull', weight: 2 },
    { sector: 0, ring: 'miss', weight: 1 },
  ];

  let r = Math.random() * 100;
  for (const entry of table) {
    r -= entry.weight;
    if (r < 0) return createDartHit(entry.sector, entry.ring, true);
  }
  return createDartHit(20, 'single-outer', true);
}

export function simulateThreeDarts(): { darts: DartHit[]; total: number } {
  const darts = [simulateSingleDart(), simulateSingleDart(), simulateSingleDart()];
  const total = darts.reduce((sum, d) => sum + d.value, 0);
  return { darts, total };
}

export function previewOutcome(
  score: number,
  target: number | null
): {
  kind: 'serve' | 'win' | 'rally' | 'lose';
  diff: number | null;
  label: string;
  detail: string;
} {
  if (target === null) {
    const winNeeded = score + 20;
    const loseAt = score - 20;
    return {
      kind: 'serve',
      diff: null,
      label: `SERVE ${score}`,
      detail:
        score > 160
          ? `Target ${score} · Lose ${loseAt} or less`
          : score < 20
            ? `Target ${score} · Win ${winNeeded}+`
            : `Win ${winNeeded}+ · Lose ≤${loseAt}`,
    };
  }

  const diff = score - target;
  if (diff >= 20) {
    return {
      kind: 'win',
      diff,
      label: `WINNER (+${diff})`,
      detail: `Beats ${target} by ${diff}`,
    };
  }
  if (diff <= -20) {
    return {
      kind: 'lose',
      diff,
      label: `MISS (${diff})`,
      detail: `${Math.abs(diff)} short of ${target}`,
    };
  }
  const sign = diff > 0 ? `+${diff}` : `${diff}`;
  return {
    kind: 'rally',
    diff,
    label: `RALLY (${sign})`,
    detail: `New target becomes ${score}`,
  };
}
