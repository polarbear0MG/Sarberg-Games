import type { DartHit } from './types';

export type X01StartScore = 301 | 501 | 701 | 1001;
export type X01RuleMode = 'double-out' | 'double-in-out';

export interface X01TurnRecord {
  id: string;
  playerIdx: number;
  playerName: string;
  scored: number;
  remainingBefore: number;
  remainingAfter: number;
  bust: boolean;
  doubleInHit: boolean;
  checkout: boolean;
  legNumber: number;
  darts?: DartHit[];
  timestamp: number;
}

export interface X01PlayerState {
  name: string;
  remaining: number;
  legsWon: number;
  started: boolean;
  dartsThrown: number;
  pointsScored: number;
  turns: number;
  first9Points: number;
  first9Darts: number;
  highestTurn: number;
  tons: number;
  tonForties: number;
  max180s: number;
  lastScore: number | null;
}

export interface X01MatchState {
  startScore: X01StartScore;
  ruleMode: X01RuleMode;
  legsToWin: number;
  legNumber: number;
  legStarterIdx: number;
  activeIdx: number;
  players: X01PlayerState[];
  history: X01TurnRecord[];
  winnerIdx: number | null;
  startedAt: number;
  endedAt: number | null;
}

export const CHECKOUT_GUIDE: Record<number, string> = {
  170: 'T20 · T20 · BULL',
  167: 'T20 · T19 · BULL',
  164: 'T20 · T18 · BULL',
  161: 'T20 · T17 · BULL',
  160: 'T20 · T20 · D20',
  158: 'T20 · T20 · D19',
  157: 'T20 · T19 · D20',
  156: 'T20 · T20 · D18',
  155: 'T20 · T19 · D19',
  154: 'T20 · T18 · D20',
  153: 'T20 · T19 · D18',
  152: 'T20 · T20 · D16',
  151: 'T20 · T17 · D20',
  150: 'T20 · T18 · D18',
  149: 'T20 · T19 · D16',
  148: 'T20 · T16 · D20',
  147: 'T20 · T17 · D18',
  146: 'T20 · T18 · D16',
  145: 'T20 · T15 · D20',
  144: 'T20 · T20 · D12',
  143: 'T20 · T17 · D16',
  142: 'T20 · T14 · D20',
  141: 'T20 · T19 · D12',
  140: 'T20 · T20 · D10',
  139: 'T19 · T14 · D20',
  138: 'T20 · T18 · D12',
  137: 'T20 · T19 · D10',
  136: 'T20 · T20 · D8',
  135: 'BULL · T15 · D20',
  134: 'T20 · T14 · D16',
  133: 'T20 · T19 · D8',
  132: 'BULL · BULL · D16',
  131: 'T20 · T13 · D16',
  130: 'T20 · T20 · D5',
  129: 'T19 · T16 · D12',
  128: 'T18 · T14 · D16',
  127: 'T20 · T17 · D8',
  126: 'T19 · T19 · D6',
  125: '25 · T20 · D20',
  124: 'T20 · T16 · D8',
  123: 'T19 · T16 · D9',
  122: 'T18 · T18 · D7',
  121: 'T20 · T11 · D14',
  120: 'T20 · 20 · D20',
  119: 'T19 · T12 · D13',
  118: 'T20 · 18 · D20',
  117: 'T20 · 17 · D20',
  116: 'T20 · 16 · D20',
  115: 'T20 · 15 · D20',
  114: 'T20 · 14 · D20',
  113: 'T20 · 13 · D20',
  112: 'T20 · 12 · D20',
  111: 'T20 · 19 · D16',
  110: 'T20 · 18 · D16',
  109: 'T20 · 17 · D16',
  108: 'T20 · 16 · D16',
  107: 'T19 · 18 · D16',
  106: 'T20 · 14 · D16',
  105: 'T20 · 13 · D16',
  104: 'T18 · 18 · D16',
  103: 'T20 · 11 · D16',
  102: 'T20 · 10 · D16',
  101: 'T17 · 10 · D20',
  100: 'T20 · D20',
  99: 'T19 · 10 · D16',
  98: 'T20 · D19',
  97: 'T19 · D20',
  96: 'T20 · D18',
  95: 'T19 · D19',
  94: 'T18 · D20',
  93: 'T19 · D18',
  92: 'T20 · D16',
  91: 'T17 · D20',
  90: 'T20 · D15',
  89: 'T19 · D16',
  88: 'T20 · D14',
  87: 'T17 · D18',
  86: 'T18 · D16',
  85: 'T15 · D20',
  84: 'T20 · D12',
  83: 'T17 · D16',
  82: 'BULL · D16',
  81: 'T19 · D12',
  80: 'T20 · D10',
  79: 'T19 · D11',
  78: 'T18 · D12',
  77: 'T19 · D10',
  76: 'T20 · D8',
  75: 'T17 · D12',
  74: 'T14 · D16',
  73: 'T19 · D8',
  72: 'T16 · D12',
  71: 'T13 · D16',
  70: 'T10 · D20',
  69: 'T19 · D6',
  68: 'T20 · D4',
  67: 'T17 · D8',
  66: 'T10 · D18',
  65: '25 · D20',
  64: 'T16 · D8',
  63: 'T13 · D12',
  62: 'T10 · D16',
  61: '25 · D18',
  60: '20 · D20',
  59: '19 · D20',
  58: '18 · D20',
  57: '17 · D20',
  56: '16 · D20',
  55: '15 · D20',
  54: '14 · D20',
  53: '13 · D20',
  52: '20 · D16',
  51: '19 · D16',
  50: 'BULL',
  49: '17 · D16',
  48: '16 · D16',
  47: '15 · D16',
  46: '14 · D16',
  45: '13 · D16',
  44: '12 · D16',
  43: '11 · D16',
  42: '10 · D16',
  41: '9 · D16',
  40: 'D20',
  39: '7 · D16',
  38: 'D19',
  37: '5 · D16',
  36: 'D18',
  35: '3 · D16',
  34: 'D17',
  33: '1 · D16',
  32: 'D16',
  31: '15 · D8',
  30: 'D15',
  29: '13 · D8',
  28: 'D14',
  27: '11 · D8',
  26: 'D13',
  25: '9 · D8',
  24: 'D12',
  23: '7 · D8',
  22: 'D11',
  21: '5 · D8',
  20: 'D10',
  19: '3 · D8',
  18: 'D9',
  17: '1 · D8',
  16: 'D8',
  15: '7 · D4',
  14: 'D7',
  13: '5 · D4',
  12: 'D6',
  11: '3 · D4',
  10: 'D5',
  9: '1 · D4',
  8: 'D4',
  7: '3 · D2',
  6: 'D3',
  5: '1 · D2',
  4: 'D2',
  3: '1 · D1',
  2: 'D1',
};

export function getCheckoutHint(remaining: number): string | null {
  if (remaining > 170 || remaining < 2) return null;
  return CHECKOUT_GUIDE[remaining] ?? null;
}

export function createX01Match(
  names: string[],
  startScore: X01StartScore,
  ruleMode: X01RuleMode,
  legsToWin = 1,
  starterIdx = 0
): X01MatchState {
  const safeNames = names.map((n, i) => n.trim() || `Player ${i + 1}`);
  const safeStarter = Math.max(0, Math.min(safeNames.length - 1, starterIdx));
  return {
    startScore,
    ruleMode,
    legsToWin,
    legNumber: 1,
    legStarterIdx: safeStarter,
    activeIdx: safeStarter,
    players: safeNames.map((name) => ({
      name,
      remaining: startScore,
      legsWon: 0,
      started: ruleMode === 'double-out',
      dartsThrown: 0,
      pointsScored: 0,
      turns: 0,
      first9Points: 0,
      first9Darts: 0,
      highestTurn: 0,
      tons: 0,
      tonForties: 0,
      max180s: 0,
      lastScore: null,
    })),
    history: [],
    winnerIdx: null,
    startedAt: Date.now(),
    endedAt: null,
  };
}

export function cloneX01State(s: X01MatchState): X01MatchState {
  return {
    ...s,
    players: s.players.map((p) => ({ ...p })),
    history: s.history.map((h) => ({ ...h })),
  };
}

function resetLegPlayers(state: X01MatchState): void {
  state.players.forEach((p) => {
    p.remaining = state.startScore;
    p.started = state.ruleMode === 'double-out';
    p.lastScore = null;
  });
}

export interface X01VisitOptions {
  isDoubleIn?: boolean;
  isDoubleOut?: boolean;
  dartsUsed?: number;
  darts?: DartHit[];
}

export function applyX01Visit(
  prev: X01MatchState,
  rawScore: number,
  options: X01VisitOptions = {}
): { state: X01MatchState; record: X01TurnRecord } {
  const next = cloneX01State(prev);
  const pIdx = next.activeIdx;
  const player = next.players[pIdx];
  const remainingBefore = player.remaining;
  const dartsUsed = options.dartsUsed ?? 3;

  let scored = rawScore;
  let bust = false;
  let doubleInHit = false;
  let checkout = false;

  // Exact dart-by-dart evaluation when full DartHit[] is provided (Autodarts or Dartboard picker)
  if (options.darts && options.darts.length > 0) {
    let simRemaining = player.remaining;
    let simStarted = player.started;
    let simScored = 0;

    for (const d of options.darts) {
      const isDouble = d.ring === 'double' || d.ring === 'bull';
      if (!simStarted) {
        if (isDouble) {
          simStarted = true;
          doubleInHit = true;
        } else {
          continue;
        }
      }
      const after = simRemaining - d.value;
      if (after < 0 || after === 1 || (after === 0 && !isDouble)) {
        bust = true;
        simScored = 0;
        simRemaining = player.remaining;
        break;
      }
      simRemaining = after;
      simScored += d.value;
      if (after === 0 && isDouble) {
        checkout = true;
        break;
      }
    }

    scored = bust ? 0 : simScored;
    if (next.ruleMode === 'double-in-out' && !player.started && simStarted && !bust) {
      player.started = true;
    }
    if (!bust) {
      player.remaining = simRemaining;
    }
  } else {
    // Manual numpad visit evaluation
    if (next.ruleMode === 'double-in-out' && !player.started) {
      if (options.isDoubleIn && rawScore >= 2) {
        player.started = true;
        doubleInHit = true;
      } else {
        scored = 0;
      }
    }

    if (scored > 0) {
      const after = player.remaining - scored;
      if (after < 0 || after === 1 || (after === 0 && !options.isDoubleOut)) {
        bust = true;
        scored = 0;
      } else if (after === 0 && options.isDoubleOut) {
        player.remaining = 0;
        checkout = true;
      } else {
        player.remaining = after;
      }
    }
  }

  player.dartsThrown += dartsUsed;
  player.turns += 1;
  player.pointsScored += scored;
  player.lastScore = bust ? 0 : scored;

  if (player.first9Darts < 9) {
    const count = Math.min(dartsUsed, 9 - player.first9Darts);
    player.first9Darts += count;
    player.first9Points += scored;
  }

  if (!bust) {
    if (scored > player.highestTurn) player.highestTurn = scored;
    if (scored === 180) player.max180s += 1;
    else if (scored >= 140) player.tonForties += 1;
    else if (scored >= 100) player.tons += 1;
  }

  const record: X01TurnRecord = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    playerIdx: pIdx,
    playerName: player.name,
    scored: bust ? 0 : scored,
    remainingBefore,
    remainingAfter: player.remaining,
    bust,
    doubleInHit,
    checkout,
    legNumber: next.legNumber,
    darts: options.darts,
    timestamp: Date.now(),
  };

  next.history.push(record);

  if (checkout) {
    player.legsWon += 1;
    if (player.legsWon >= next.legsToWin) {
      next.winnerIdx = pIdx;
      next.endedAt = Date.now();
    } else {
      next.legNumber += 1;
      next.legStarterIdx = (next.legStarterIdx + 1) % next.players.length;
      next.activeIdx = next.legStarterIdx;
      resetLegPlayers(next);
    }
  } else {
    next.activeIdx = (next.activeIdx + 1) % next.players.length;
  }

  return { state: next, record };
}

export function computeX01Average(player: X01PlayerState): number {
  if (player.dartsThrown === 0) return 0;
  return (player.pointsScored / player.dartsThrown) * 3;
}

export function computeFirst9Average(player: X01PlayerState): number {
  if (player.first9Darts === 0) return 0;
  return (player.first9Points / player.first9Darts) * 3;
}
