export type TeamIndex = 0 | 1;

export type ShotOutcome = 'serve' | 'rally' | 'winner' | 'miss';

export type AppView =
  | 'menu'
  | 'setup'
  | 'match'
  | 'stats'
  | 'replay'
  | 'devices'
  | 'x01-setup'
  | 'x01-match'
  | 'cricket-setup'
  | 'cricket-match';

export type StakesLabel = '' | 'BP' | 'SP' | 'MP' | 'DEUCE';

export interface StakesInfo {
  drama: boolean;
  label: StakesLabel;
  team: -1 | TeamIndex;
}

export interface DartHit {
  label: string;
  value: number;
  /** Ring type for SVG pin placement */
  ring: 'miss' | 'single-inner' | 'single-outer' | 'double' | 'treble' | 'outer-bull' | 'bull';
  /** Sector number 1..20, or 25/50 for bull, 0 for miss */
  sector: number;
  /** Normalized SVG offset inside dartboard (-1..1) */
  x: number;
  y: number;
}

export interface ShotRecord {
  id: string;
  playerIdx: number;
  team: TeamIndex;
  playerName: string;
  score: number;
  targetBefore: number | null;
  diff: number | null;
  outcome: ShotOutcome;
  darts?: DartHit[];
  setNumber: number;
  gameNumber: number;
  rallyStep: number;
  scoreCallBefore: string;
  note: string;
  timestamp: number;
  source: 'sim' | 'manual' | 'builder';
  videoUrl?: string;
}

export interface PlayerState {
  x: number;
  y: number;
  a: number;
  sw: number;
  s?: number;
}

export interface BallState {
  x: number;
  y: number;
  h: number;
  apex: boolean;
}

export interface MatchState {
  pts: [number, number];
  games: [number, number];
  sets: [number, number];
  done: [number, number][];
  tie: Record<number, [number, number]>;
  gameNo: number;
  order: number[];
  tb: boolean;
  over: boolean;
  turn: number | null;
  target: number | null;
  last: [number, number];
  thrown: [number | null, number | null];
  first: boolean;
  t0: number;
  t1: number | null;
  winnerTeam: TeamIndex | null;
  currentRally: number;
  longestRally: number;
}

export interface UndoSnapshot {
  S: MatchState;
  P: PlayerState[];
  ball: BallState | null;
  mark: { x: number; y: number } | null;
  markLabel: string;
  markKind: 'in' | 'miss';
  msg: string;
  shots: ShotRecord[];
}

export interface TeamStats {
  throws: number;
  totalScore: number;
  avg: number;
  serveThrows: number;
  serveAvg: number;
  rallyThrows: number;
  rallyAvg: number;
  highest: number;
  winners: number;
  misses: number;
  rallies: number;
  tons: number;      // 100-139
  tonForties: number; // 140-179
  max180s: number;   // 180
  pointsWon: number;
  scoreHistory: number[];
}

export interface SavedMatchSummary {
  id: string;
  date: number;
  doubles: boolean;
  bestOf: number;
  teamAName: string;
  teamBName: string;
  sets: [number, number];
  done: [number, number][];
  winnerTeam: TeamIndex;
  durationSec: number;
  totalShots: number;
  longestRally: number;
  avgA: number;
  avgB: number;
}

export interface ImpactBanner {
  id: number;
  kicker: string;
  title: string;
  sub: string;
  tone: 'lime' | 'gold' | 'red' | 'white';
}
