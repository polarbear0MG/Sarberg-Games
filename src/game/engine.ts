import type {
  MatchState,
  SavedMatchSummary,
  ShotRecord,
  StakesInfo,
  TeamIndex,
  TeamStats,
} from './types';

export const HISTORY_STORAGE_KEY = 'darts_tennis_broadcast_history_v1';

export function teamOf(playerIdx: number): TeamIndex {
  return (playerIdx % 2) as TeamIndex;
}

export function teamDisplayName(
  names: string[],
  team: TeamIndex,
  doubles: boolean
): string {
  return doubles ? `${names[team]} & ${names[team + 2]}` : names[team];
}

export function surnameUpper(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  const last = parts.pop() ?? '';
  if (/^\d+$/.test(last)) {
    return [...parts, last].join(' ').toUpperCase();
  }
  return [...parts, last.toUpperCase()].join(' ');
}

export function totalPointsInGame(s: MatchState): number {
  return s.pts[0] + s.pts[1];
}

export function currentServer(s: MatchState): number {
  let n = s.gameNo;
  if (s.tb) {
    n += Math.floor((totalPointsInGame(s) + 1) / 2);
  }
  return s.order[n % s.order.length];
}

export function currentReceiver(s: MatchState, doubles: boolean): number {
  const t = (1 - teamOf(currentServer(s))) as TeamIndex;
  return doubles ? t + 2 * (totalPointsInGame(s) % 2) : t;
}

export function pointCall(s: MatchState, t: TeamIndex): string {
  const a = s.pts[t];
  const b = s.pts[1 - t];
  if (s.tb) return String(a);
  if (a >= 3 && b >= 3) return a > b ? 'Ad' : '40';
  return ['0', '15', '30', '40'][a] ?? String(a);
}

export function fullScoreCallText(s: MatchState): string {
  if (s.over) return 'Final';
  const srvTeam = teamOf(currentServer(s));
  const a = s.pts[srvTeam];
  const b = s.pts[1 - srvTeam];
  if (s.tb) return `${a}-${b} TB`;
  if (a >= 3 && b >= 3) {
    if (a === b) return 'Deuce';
    return a > b ? 'Ad In' : 'Ad Out';
  }
  return `${pointCall(s, srvTeam)}-${pointCall(s, (1 - srvTeam) as TeamIndex)}`;
}

export function getStakes(s: MatchState | null, need: number): StakesInfo {
  if (!s || s.over) return { drama: false, label: '', team: -1 };
  const goal = s.tb ? 7 : 4;
  for (let t = 0; t < 2; t++) {
    const team = t as TeamIndex;
    const o = 1 - t;
    const a = s.pts[t];
    const b = s.pts[o];
    const pointUp = a >= goal - 1 && a - b >= 1;
    if (!pointUp) continue;
    const g = s.games[t];
    const go = s.games[o];
    const gameUp = s.tb || (g >= 5 && g - go >= 1) || (g === 6 && go === 6);
    const setUp = gameUp && s.sets[t] === need - 1;
    if (setUp) return { drama: true, label: 'MP', team };
    if (gameUp) return { drama: true, label: 'SP', team };
    if (teamOf(currentServer(s)) !== team) {
      return { drama: true, label: 'BP', team };
    }
  }
  const deuce = !s.tb && s.pts[0] >= 3 && s.pts[0] === s.pts[1];
  return { drama: deuce, label: deuce ? 'DEUCE' : '', team: -1 };
}

export function createInitialMatchState(
  doubles: boolean,
  winnerOfToss?: TeamIndex,
  mateFirst?: boolean
): { state: MatchState; order: number[] } {
  const w: TeamIndex = winnerOfToss ?? (Math.random() < 0.5 ? 0 : 1);
  const m = doubles && (mateFirst ?? Math.random() < 0.5) ? 2 : 0;
  const order = doubles ? [w + m, 1 - w, w + 2 - m, 3 - w] : [w, 1 - w];
  const state: MatchState = {
    pts: [0, 0],
    games: [0, 0],
    sets: [0, 0],
    done: [],
    tie: {},
    gameNo: 0,
    order,
    tb: false,
    over: false,
    turn: order[0],
    target: null,
    last: [0, 1],
    thrown: [null, null],
    first: true,
    t0: Date.now(),
    t1: null,
    winnerTeam: null,
    currentRally: 0,
    longestRally: 0,
  };
  return { state, order };
}

/**
 * Mutates a cloned MatchState to award a point and returns the umpire announcement note.
 */
export function applyPointAward(
  s: MatchState,
  w: TeamIndex,
  names: string[],
  doubles: boolean,
  need: number
): string {
  const nextName = teamDisplayName(names, w, doubles);
  let note = `Point ${nextName}.`;
  s.pts[w]++;
  const a = s.pts[w];
  const b = s.pts[1 - w];

  if (a >= (s.tb ? 7 : 4) && a - b >= 2) {
    if (s.tb) {
      s.tie[s.done.length] = [s.pts[0], s.pts[1]];
    }
    s.games[w]++;
    s.pts = [0, 0];
    s.gameNo++;
    note = `Game ${nextName}.`;
    const g = s.games[w];
    const o = s.games[1 - w];
    if (s.tb || (g >= 6 && g - o >= 2)) {
      s.done.push([s.games[0], s.games[1]]);
      s.sets[w]++;
      s.games = [0, 0];
      s.tb = false;
      note = `Game and set ${nextName}.`;
      if (s.sets[w] === need) {
        s.over = true;
        s.winnerTeam = w;
        s.t1 = Date.now();
        note = `Game, set and match ${nextName}!`;
      }
    } else if (g === 6 && o === 6) {
      s.tb = true;
      note += ' Six all, tiebreak to 7.';
    }
  } else if (!s.tb && a >= 3 && a === b) {
    note += ' Deuce.';
  }

  return note;
}

export function buildUmpireAnnouncement(
  s: MatchState,
  lastW: TeamIndex,
  note: string,
  names: string[],
  doubles: boolean
): string {
  const words: Record<string, string> = {
    '0': 'Love',
    '15': 'Fifteen',
    '30': 'Thirty',
    '40': 'Forty',
  };
  const srv = s.over ? (0 as TeamIndex) : teamOf(currentServer(s));
  const winnerName = teamDisplayName(names, lastW, doubles);

  if (s.over) {
    const setsText = s.done
      .map((g) => `${g[lastW]} games to ${g[1 - lastW]}`)
      .join(', ');
    return `Game, set and match, ${winnerName}. ${setsText}.`;
  }

  if (totalPointsInGame(s) === 0) {
    const [a, b] = s.games;
    if (note.includes('set')) return `Game and set, ${winnerName}.`;
    if (note.includes('Game')) {
      const leadText =
        a === b
          ? `${a} games all.`
          : `${teamDisplayName(names, a > b ? 0 : 1, doubles)} leads, ${Math.max(a, b)} games to ${Math.min(a, b)}.`;
      return `Game, ${winnerName}. ${leadText}${s.tb ? ' Tiebreak.' : ''}`;
    }
    return `${names[currentServer(s)]} to serve. Play.`;
  }

  const a = s.pts[srv];
  const b = s.pts[1 - srv];
  if (s.tb) {
    return a === b
      ? `${a} all.`
      : `${Math.max(a, b)}, ${Math.min(a, b)}. ${teamDisplayName(names, (a > b ? srv : 1 - srv) as TeamIndex, doubles)}.`;
  }
  if (a >= 3 && b >= 3) {
    return a === b
      ? 'Deuce.'
      : `Advantage, ${teamDisplayName(names, (a > b ? srv : 1 - srv) as TeamIndex, doubles)}.`;
  }
  const c1 = words[pointCall(s, srv)] ?? pointCall(s, srv);
  const c2 = words[pointCall(s, (1 - srv) as TeamIndex)] ?? pointCall(s, (1 - srv) as TeamIndex);
  return a === b ? `${c1} all.` : `${c1}, ${c2}.`;
}

export function computeTeamStats(shots: ShotRecord[], team: TeamIndex): TeamStats {
  const mine = shots.filter((sh) => sh.team === team);
  const serves = mine.filter((sh) => sh.outcome === 'serve');
  const returns = mine.filter((sh) => sh.outcome !== 'serve');
  const totalScore = mine.reduce((acc, sh) => acc + sh.score, 0);
  const serveTotal = serves.reduce((acc, sh) => acc + sh.score, 0);
  const returnTotal = returns.reduce((acc, sh) => acc + sh.score, 0);

  let winners = 0;
  let misses = 0;
  let rallies = 0;
  let tons = 0;
  let tonForties = 0;
  let max180s = 0;
  let highest = 0;

  for (const sh of mine) {
    if (sh.score > highest) highest = sh.score;
    if (sh.outcome === 'winner') winners++;
    else if (sh.outcome === 'miss') misses++;
    else if (sh.outcome === 'rally') rallies++;

    if (sh.score === 180) max180s++;
    else if (sh.score >= 140) tonForties++;
    else if (sh.score >= 100) tons++;
  }

  // Points won by this team = my winners + opponent misses
  const oppMisses = shots.filter((sh) => sh.team !== team && sh.outcome === 'miss').length;
  const pointsWon = winners + oppMisses;

  return {
    throws: mine.length,
    totalScore,
    avg: mine.length ? totalScore / mine.length : 0,
    serveThrows: serves.length,
    serveAvg: serves.length ? serveTotal / serves.length : 0,
    rallyThrows: returns.length,
    rallyAvg: returns.length ? returnTotal / returns.length : 0,
    highest,
    winners,
    misses,
    rallies,
    tons,
    tonForties,
    max180s,
    pointsWon,
    scoreHistory: mine.map((sh) => sh.score),
  };
}

export function loadMatchHistory(): SavedMatchSummary[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

export function saveMatchSummary(entry: SavedMatchSummary): SavedMatchSummary[] {
  try {
    const existing = loadMatchHistory().filter((item) => item.id !== entry.id);
    const updated = [entry, ...existing].slice(0, 20);
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export function clearMatchHistory(): void {
  try {
    window.localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
