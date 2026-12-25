import type { DartHit } from './types';

export const CRICKET_TARGETS = [20, 19, 18, 17, 16, 15, 25] as const;
export type CricketTarget = (typeof CRICKET_TARGETS)[number];
export type CricketMode = 'standard' | 'cutthroat';

export interface CricketDartLog {
  id: string;
  playerIdx: number;
  playerName: string;
  target: CricketTarget | 0;
  multiplier: 0 | 1 | 2 | 3;
  marksApplied: number;
  pointsScored: number;
  label: string;
  closedNow: boolean;
  dead: boolean;
  round: number;
  timestamp: number;
}

export interface CricketPlayerState {
  name: string;
  marks: Record<CricketTarget, number>;
  score: number;
  totalMarks: number;
  dartsThrown: number;
  turns: number;
}

export interface CricketMatchState {
  mode: CricketMode;
  players: CricketPlayerState[];
  activeIdx: number;
  round: number;
  turnDarts: CricketDartLog[];
  history: CricketDartLog[];
  winnerIdx: number | null;
  startedAt: number;
  endedAt: number | null;
  starterIdx: number;
}

export function createEmptyMarks(): Record<CricketTarget, number> {
  return {
    20: 0,
    19: 0,
    18: 0,
    17: 0,
    16: 0,
    15: 0,
    25: 0,
  };
}

export function createCricketMatch(
  names: string[],
  mode: CricketMode,
  starterIdx = 0
): CricketMatchState {
  const safeNames = names.map((n, i) => n.trim() || `Player ${i + 1}`);
  const safeStarter = Math.max(0, Math.min(safeNames.length - 1, starterIdx));
  return {
    mode,
    players: safeNames.map((name) => ({
      name,
      marks: createEmptyMarks(),
      score: 0,
      totalMarks: 0,
      dartsThrown: 0,
      turns: 0,
    })),
    activeIdx: safeStarter,
    round: 1,
    turnDarts: [],
    history: [],
    winnerIdx: null,
    startedAt: Date.now(),
    endedAt: null,
    starterIdx: safeStarter,
  };
}

export function cloneCricketState(s: CricketMatchState): CricketMatchState {
  return {
    ...s,
    players: s.players.map((p) => ({
      ...p,
      marks: { ...p.marks },
    })),
    turnDarts: s.turnDarts.map((d) => ({ ...d })),
    history: s.history.map((d) => ({ ...d })),
  };
}

export function isTargetClosedByPlayer(player: CricketPlayerState, target: CricketTarget): boolean {
  return player.marks[target] >= 3;
}

export function isTargetDead(state: CricketMatchState, target: CricketTarget): boolean {
  return state.players.every((p) => p.marks[target] >= 3);
}

export function hasPlayerClosedAll(player: CricketPlayerState): boolean {
  return CRICKET_TARGETS.every((t) => player.marks[t] >= 3);
}

export function targetLabel(target: CricketTarget): string {
  return target === 25 ? 'BULL' : String(target);
}

export function formatCricketDartLabel(target: CricketTarget | 0, multiplier: 0 | 1 | 2 | 3): string {
  if (target === 0 || multiplier === 0) return 'MISS';
  if (target === 25) return multiplier >= 2 ? 'BULL' : '25';
  const prefix = multiplier === 3 ? 'T' : multiplier === 2 ? 'D' : 'S';
  return `${prefix}${target}`;
}

function checkWinner(state: CricketMatchState): number | null {
  for (let i = 0; i < state.players.length; i++) {
    const p = state.players[i];
    if (!hasPlayerClosedAll(p)) continue;
    const wins = state.players.every((opp, j) => {
      if (j === i) return true;
      return state.mode === 'standard' ? p.score >= opp.score : p.score <= opp.score;
    });
    if (wins) return i;
  }
  return null;
}

export function applyCricketDart(
  prev: CricketMatchState,
  target: CricketTarget | 0,
  multiplier: 0 | 1 | 2 | 3
): { state: CricketMatchState; log: CricketDartLog } {
  const next = cloneCricketState(prev);
  if (next.winnerIdx !== null) {
    return {
      state: next,
      log: {
        id: `${Date.now()}-noop`,
        playerIdx: next.activeIdx,
        playerName: next.players[next.activeIdx]?.name ?? '',
        target: 0,
        multiplier: 0,
        marksApplied: 0,
        pointsScored: 0,
        label: 'MISS',
        closedNow: false,
        dead: false,
        round: next.round,
        timestamp: Date.now(),
      },
    };
  }

  // If 3 darts already thrown in this turn, smoothly advance to next player first
  if (next.turnDarts.length >= 3) {
    const current = next.players[next.activeIdx];
    current.turns += 1;
    next.activeIdx = (next.activeIdx + 1) % next.players.length;
    if (next.activeIdx === next.starterIdx) {
      next.round += 1;
    }
    next.turnDarts = [];
  }

  const pIdx = next.activeIdx;
  const player = next.players[pIdx];
  player.dartsThrown += 1;

  let marksApplied = 0;
  let pointsScored = 0;
  let closedNow = false;
  let dead = false;

  if (target !== 0 && multiplier > 0) {
    const rawMarks = target === 25 ? Math.min(2, multiplier) : multiplier;
    dead = isTargetDead(next, target);
    if (!dead) {
      const before = player.marks[target];
      const needed = Math.max(0, 3 - before);
      const closing = Math.min(needed, rawMarks);
      const overflow = Math.max(0, rawMarks - closing);

      player.marks[target] = Math.min(3, before + closing);
      marksApplied = rawMarks;
      player.totalMarks += rawMarks;

      if (before < 3 && player.marks[target] >= 3) {
        closedNow = true;
      }

      if (overflow > 0) {
        if (next.mode === 'standard') {
          const openOpponents = next.players.some((opp, idx) => idx !== pIdx && opp.marks[target] < 3);
          if (openOpponents) {
            pointsScored = overflow * target;
            player.score += pointsScored;
          }
        } else {
          // Cut-Throat: points added to every opponent who has NOT closed this target
          let addedAny = false;
          next.players.forEach((opp, idx) => {
            if (idx !== pIdx && opp.marks[target] < 3) {
              opp.score += overflow * target;
              addedAny = true;
            }
          });
          if (addedAny) {
            pointsScored = overflow * target;
          }
        }
      }
      dead = isTargetDead(next, target);
    }
  }

  const log: CricketDartLog = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    playerIdx: pIdx,
    playerName: player.name,
    target,
    multiplier: target === 0 ? 0 : target === 25 ? (Math.min(2, multiplier) as 0 | 1 | 2) : multiplier,
    marksApplied,
    pointsScored,
    label: formatCricketDartLabel(target, multiplier),
    closedNow,
    dead,
    round: next.round,
    timestamp: Date.now(),
  };

  next.turnDarts.push(log);
  next.history.push(log);

  const winner = checkWinner(next);
  if (winner !== null) {
    player.turns += 1;
    next.winnerIdx = winner;
    next.endedAt = Date.now();
  }

  return { state: next, log };
}

export function advanceCricketTurn(prev: CricketMatchState): CricketMatchState {
  if (prev.winnerIdx !== null) return prev;
  const next = cloneCricketState(prev);
  next.players[next.activeIdx].turns += 1;
  next.activeIdx = (next.activeIdx + 1) % next.players.length;
  if (next.activeIdx === next.starterIdx) {
    next.round += 1;
  }
  next.turnDarts = [];
  return next;
}

export function convertDartHitToCricket(hit: DartHit): { target: CricketTarget | 0; multiplier: 0 | 1 | 2 | 3 } {
  if (hit.ring === 'bull' || hit.sector === 50) {
    return { target: 25, multiplier: 2 };
  }
  if (hit.ring === 'outer-bull' || hit.sector === 25) {
    return { target: 25, multiplier: 1 };
  }
  if ((CRICKET_TARGETS as readonly number[]).includes(hit.sector)) {
    const mult: 0 | 1 | 2 | 3 =
      hit.ring === 'treble' ? 3 : hit.ring === 'double' ? 2 : hit.ring === 'miss' ? 0 : 1;
    return { target: hit.sector as CricketTarget, multiplier: mult };
  }
  return { target: 0, multiplier: 0 };
}

export function simulateCricketDart(state: CricketMatchState): { target: CricketTarget | 0; multiplier: 0 | 1 | 2 | 3 } {
  const player = state.players[state.activeIdx];
  const openTargets = CRICKET_TARGETS.filter((t) => player && player.marks[t] < 3 && !isTargetDead(state, t));
  const pool = openTargets.length > 0 ? openTargets : CRICKET_TARGETS.filter((t) => !isTargetDead(state, t));
  if (pool.length === 0 || Math.random() < 0.16) {
    return { target: 0, multiplier: 0 };
  }
  const target = pool[Math.floor(Math.random() * pool.length)];
  const r = Math.random();
  if (target === 25) {
    return { target: 25, multiplier: r < 0.3 ? 2 : 1 };
  }
  const mult: 1 | 2 | 3 = r < 0.19 ? 3 : r < 0.44 ? 2 : 1;
  return { target, multiplier: mult };
}

export function computeMpr(player: CricketPlayerState): number {
  if (player.dartsThrown === 0) return 0;
  return (player.totalMarks / player.dartsThrown) * 3;
}
