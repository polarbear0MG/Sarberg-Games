import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Film } from 'lucide-react';
import { CricketScoreboard } from './components/CricketScoreboard';
import { CricketSetupScreen } from './components/CricketSetupScreen';
import { DevicesView } from './components/DevicesView';
import { KeypadConsole } from './components/KeypadConsole';
import { MainMenu, type GameId } from './components/MainMenu';
import { OcheCamPiP, ShotVideoModal, type OcheCamHandle } from './components/OcheCamMonitor';
import { ReplayView } from './components/ReplayView';
import { ScoreboardBug } from './components/ScoreboardBug';
import { SetupScreen } from './components/SetupScreen';
import { StatsView } from './components/StatsView';
import { TargetDeltaBar } from './components/TargetDeltaBar';
import { X01Scoreboard } from './components/X01Scoreboard';
import { X01SetupScreen } from './components/X01SetupScreen';
import { broadcastAudio } from './game/audio';
import {
  advanceCricketTurn,
  applyCricketDart,
  cloneCricketState,
  convertDartHitToCricket,
  createCricketMatch,
  simulateCricketDart,
  type CricketMatchState,
  type CricketMode,
  type CricketTarget,
} from './game/cricketEngine';
import {
  applyX01Visit,
  cloneX01State,
  createX01Match,
  type X01MatchState,
  type X01RuleMode,
  type X01StartScore,
} from './game/x01Engine';
import {
  AutodartsClient,
  loadAutodartsConfig,
  saveAutodartsConfig,
  type AutodartsConfig,
  type AutodartsConnectionStatus,
  type AutodartsEventLog,
  type AutodartsSnapshot,
} from './game/autodarts';
import {
  loadMultiCamConfig,
  saveMultiCamConfig,
  type CameraViewMode,
  type MultiCamConfig,
} from './game/cameras';
import { CourtRenderer } from './game/courtRenderer';
import { isValidThreeDartScore, simulateSingleDart, simulateThreeDarts } from './game/darts';
import {
  applyPointAward,
  buildUmpireAnnouncement,
  clearMatchHistory,
  computeTeamStats,
  createInitialMatchState,
  currentReceiver,
  currentServer,
  fullScoreCallText,
  loadMatchHistory,
  saveMatchSummary,
  teamDisplayName,
  teamOf,
} from './game/engine';
import type {
  AppView,
  BallState,
  DartHit,
  ImpactBanner,
  MatchState,
  PlayerState,
  SavedMatchSummary,
  ShotOutcome,
  ShotRecord,
  TeamIndex,
  UndoSnapshot,
} from './game/types';

interface AnimRefState {
  run: number;
  S: MatchState | null;
  P: PlayerState[];
  ball: BallState | null;
  cheer: number | null;
  mark: { x: number; y: number } | null;
  markLabel: string;
  markKind: 'in' | 'miss';
  signs: string[];
  said: string;
  lastW: TeamIndex;
  names: string[];
  doubles: boolean;
  need: number;
}

function cloneState<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

export default function App() {
  const [view, setView] = useState<AppView>('menu');
  const [activeGame, setActiveGame] = useState<GameId>('tennis');

  // Check Out (X01) state
  const [x01PlayerCount, setX01PlayerCount] = useState(2);
  const [x01Names, setX01Names] = useState(['Player 1', 'Player 2', 'Player 3', 'Player 4']);
  const [x01StartScore, setX01StartScore] = useState<X01StartScore>(501);
  const [x01RuleMode, setX01RuleMode] = useState<X01RuleMode>('double-out');
  const [x01LegsToWin, setX01LegsToWin] = useState(2);
  const [x01State, setX01State] = useState<X01MatchState | null>(null);
  const [x01UndoCount, setX01UndoCount] = useState(0);
  const x01UndoRef = useRef<X01MatchState[]>([]);
  const x01StateRef = useRef<X01MatchState | null>(null);

  // Killer (Cricket) state
  const [cricketPlayerCount, setCricketPlayerCount] = useState(2);
  const [cricketNames, setCricketNames] = useState(['Player 1', 'Player 2', 'Player 3', 'Player 4']);
  const [cricketMode, setCricketMode] = useState<CricketMode>('standard');
  const [cricketStarterIdx, setCricketStarterIdx] = useState(0);
  const [cricketState, setCricketState] = useState<CricketMatchState | null>(null);
  const [cricketUndoCount, setCricketUndoCount] = useState(0);
  const cricketUndoRef = useRef<CricketMatchState[]>([]);
  const cricketStateRef = useRef<CricketMatchState | null>(null);
  const lastCricketAdCountRef = useRef(0);

  // Darts Tennis state
  const [doubles, setDoubles] = useState(false);
  const [bestOf, setBestOf] = useState(2); // 1=1 set, 2=Bo3, 3=Bo5
  const [playerNames, setPlayerNames] = useState(['Player 1', 'Player 2', 'Player 3', 'Player 4']);
  const [matchState, setMatchState] = useState<MatchState | null>(null);
  const [shots, setShots] = useState<ShotRecord[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [starting, setStarting] = useState(false);
  const [randomizerText, setRandomizerText] = useState('');
  const [undoCount, setUndoCount] = useState(0);
  const [muted, setMuted] = useState(false);
  const [inputStr, setInputStr] = useState('');
  const [inputError, setInputError] = useState('');
  const [camConfig, setCamConfig] = useState<MultiCamConfig>(() => loadMultiCamConfig());
  const [directorCut, setDirectorCut] = useState<'oche' | 'board' | null>(null);
  const [camNotice, setCamNotice] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [impact, setImpact] = useState<ImpactBanner | null>(null);
  const [history, setHistory] = useState<SavedMatchSummary[]>(() => loadMatchHistory());
  const [replayShot, setReplayShot] = useState<ShotRecord | null>(null);

  // Autodarts live hardware state
  const [adConfig, setAdConfig] = useState<AutodartsConfig>(() => loadAutodartsConfig());
  const [adStatus, setAdStatus] = useState<AutodartsConnectionStatus>('disconnected');
  const [adStatusDetail, setAdStatusDetail] = useState('');
  const [adBoardStatus, setAdBoardStatus] = useState('');
  const [adLogs, setAdLogs] = useState<AutodartsEventLog[]>([]);
  const [liveDarts, setLiveDarts] = useState<DartHit[]>([]);

  const viewRef = useRef<AppView>(view);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<CourtRenderer | null>(null);
  const camRef = useRef<OcheCamHandle | null>(null);
  const adClientRef = useRef<AutodartsClient | null>(null);
  const directorTimerRef = useRef<number | null>(null);
  const liveDartsRef = useRef<DartHit[]>([]);
  const visitSubmittedRef = useRef(false);
  const adConfigRef = useRef(adConfig);
  const undoStackRef = useRef<UndoSnapshot[]>([]);
  const impactTimerRef = useRef<number | null>(null);
  const shotsRef = useRef<ShotRecord[]>([]);

  const gRef = useRef<AnimRefState>({
    run: 0,
    S: null,
    P: [],
    ball: null,
    cheer: null,
    mark: null,
    markLabel: '',
    markKind: 'in',
    signs: [],
    said: '',
    lastW: 0,
    names: ['Player 1', 'Player 2', 'Player 3', 'Player 4'],
    doubles: false,
    need: 2,
  });

  useEffect(() => {
    shotsRef.current = shots;
  }, [shots]);

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  useEffect(() => {
    x01StateRef.current = x01State;
  }, [x01State]);

  useEffect(() => {
    cricketStateRef.current = cricketState;
  }, [cricketState]);

  useEffect(() => {
    liveDartsRef.current = liveDarts;
  }, [liveDarts]);

  useEffect(() => {
    adConfigRef.current = adConfig;
    saveAutodartsConfig(adConfig);
    adClientRef.current?.updateConfig(adConfig);
  }, [adConfig]);

  useEffect(() => {
    saveMultiCamConfig(camConfig);
  }, [camConfig]);

  const triggerDirectorBoardCut = useCallback(() => {
    if (directorTimerRef.current !== null) {
      window.clearTimeout(directorTimerRef.current);
    }
    setDirectorCut('board');
    directorTimerRef.current = window.setTimeout(() => {
      setDirectorCut(null);
      directorTimerRef.current = null;
    }, 3200);
  }, []);

  const showImpact = useCallback((banner: Omit<ImpactBanner, 'id'>) => {
    if (impactTimerRef.current !== null) {
      window.clearTimeout(impactTimerRef.current);
    }
    setImpact({ ...banner, id: Date.now() + Math.random() });
    impactTimerRef.current = window.setTimeout(() => {
      setImpact(null);
      impactTimerRef.current = null;
    }, 1650);
  }, []);

  const renderCourt = useCallback(() => {
    const r = rendererRef.current;
    if (!r) return;
    const g = gRef.current;
    r.render({
      S: g.S,
      P: g.P,
      ball: g.ball,
      names: g.names,
      doubles: g.doubles,
      need: g.need,
      cheer: g.cheer,
      mark: g.mark,
      markLabel: g.markLabel,
      markKind: g.markKind,
      signs: g.signs,
      said: g.said,
    });
  }, []);

  // Mount & maintain high-DPI court renderer + idle animation loop
  useEffect(() => {
    if (view !== 'match') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new CourtRenderer(canvas);
    rendererRef.current = renderer;
    renderCourt();

    let rafId = 0;
    let lastIdle = 0;
    const onResize = () => {
      renderer.syncSize();
      renderCourt();
    };
    window.addEventListener('resize', onResize);

    const tick = (t: number) => {
      if (t - lastIdle > 32) {
        lastIdle = t;
        renderCourt();
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      rendererRef.current = null;
    };
  }, [view, renderCourt]);

  // Keep tablet screen awake while match is active
  useEffect(() => {
    if (view !== 'match') return;
    let sentinel: { release: () => Promise<void> } | null = null;
    const wl = (navigator as unknown as { wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock;
    if (wl?.request) {
      wl.request('screen')
        .then((s) => {
          sentinel = s;
        })
        .catch(() => {});
    }
    return () => {
      if (sentinel) {
        void sentinel.release().catch(() => {});
      }
    };
  }, [view]);

  // Track fullscreen changes
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const anim = useCallback(
    (ms: number, fn: (k: number) => void): Promise<void> => {
      const id = gRef.current.run;
      const dur = ms * 1.5;
      return new Promise((resolve) => {
        let t0: number | null = null;
        const step = (t: number) => {
          if (id !== gRef.current.run) {
            resolve();
            return;
          }
          t0 ??= t;
          const k = Math.min(1, (t - t0) / dur);
          fn(k);
          rendererRef.current?.trackBall(gRef.current.ball);
          if (k === 1) {
            rendererRef.current?.resetTrail();
          }
          renderCourt();
          if (k < 1) {
            window.requestAnimationFrame(step);
          } else {
            resolve();
          }
        };
        window.requestAnimationFrame(step);
      });
    },
    [renderCourt]
  );

  const fly = useCallback(
    (
      to: { x: number; y: number; h?: number },
      ms: number,
      h: number,
      movers: Array<{ i: number; x: number; y: number }> = [],
      swinger?: number,
      mode?: 'serve' | 'in' | 'miss',
      fromOverride?: { x: number; y: number; h: number }
    ): Promise<void> => {
      const g = gRef.current;
      const from = fromOverride ? { ...fromOverride } : g.ball ? { ...g.ball } : { x: 400, y: 210, h: 0 };
      const starts = movers.map((m) => ({ ...g.P[m.i] }));
      return anim(ms, (k) => {
        const arc = from.h * (1 - k) + (to.h ?? 0) * k + Math.sin(Math.PI * k) * h;
        g.ball = {
          x: from.x + (to.x - from.x) * k,
          y: from.y + (to.y - from.y) * k,
          h: Math.max(0, arc),
          apex: false,
        };
        movers.forEach((m, j) => {
          const destX = CourtRenderer.clampPlayerX(teamOf(m.i), m.x);
          g.P[m.i].x = starts[j].x + (destX - starts[j].x) * k;
          g.P[m.i].y = starts[j].y + (m.y - starts[j].y) * k;
          g.P[m.i].s = k < 1 ? Math.sin(k * 28) * 7 : 0;
        });
        if (swinger !== undefined && g.P[swinger]) {
          g.P[swinger].sw =
            mode === 'serve'
              ? Math.sin(Math.max(0, ((k - 0.65) / 0.35) * Math.PI))
              : mode === 'in'
                ? k > 0.78
                  ? Math.sin(((k - 0.78) / 0.22) * Math.PI)
                  : 0
                : mode === 'miss'
                  ? k > 0.65 && k < 0.9
                    ? 1
                    : 0
                  : k < 0.25
                    ? 1 - k / 0.25
                    : 0;

          g.P[swinger].a =
            mode === 'serve'
              ? k < 0.7
                ? -0.35 * (k / 0.7)
                : -0.35 + 1.25 * ((k - 0.7) / 0.3)
              : mode === 'in'
                ? k < 0.6
                  ? 0
                  : k < 0.8
                    ? (-0.5 * (k - 0.6)) / 0.2
                    : -0.5 + (0.85 * (k - 0.8)) / 0.2
                : mode === 'miss'
                  ? k > 0.65 && k < 0.95
                    ? Math.sin(((k - 0.65) / 0.3) * Math.PI)
                    : 0
                  : k < 0.12
                    ? 0.35 + (0.65 * k) / 0.12
                    : k < 0.35
                      ? 1 - (k - 0.12) / 0.23
                      : 0;
        }
      });
    },
    [anim]
  );

  const setReadyPositions = useCallback(
    (prefix = '') => {
      const g = gRef.current;
      const S = g.S;
      if (!S) return;
      g.P = CourtRenderer.createHomePositions(S, g.doubles);
      g.mark = null;
      g.markLabel = '';
      g.markKind = 'in';

      if (S.over) {
        g.ball = null;
        S.turn = null;
        setMsg(prefix);
      } else {
        const srv = currentServer(S);
        const rcv = currentReceiver(S, g.doubles);
        S.turn = srv;
        S.target = null;
        S.currentRally = 0;
        g.ball = {
          x: g.P[srv].x + (teamOf(srv) ? -20 : 20),
          y: g.P[srv].y,
          h: 0,
          apex: false,
        };
        const srvName = g.names[srv] || `Player ${srv + 1}`;
        const rcvName = g.names[rcv] || `Player ${rcv + 1}`;
        setMsg(`${prefix ? `${prefix} ` : ''}${srvName} to serve to ${rcvName}.`);
      }

      setMatchState(cloneState(S));
      renderCourt();
    },
    [renderCourt]
  );

  const celebratePoint = useCallback(
    async (w: TeamIndex, note: string) => {
      const g = gRef.current;
      g.lastW = w;
      const winnerLabel = g.names[w] || `Player ${w + 1}`;
      const partnerLabel = g.doubles ? g.names[w + 2] || `Player ${w + 3}` : winnerLabel;
      g.signs = [
        note.includes('match') ? 'CHAMPIONS!' : note.includes('Game') ? 'GAME!' : 'WHAT A SHOT!',
        `GO ${winnerLabel.toUpperCase()}!`,
        `COME ON ${partnerLabel.toUpperCase()}`,
        'DARTS TENNIS',
      ];
      setMsg(note);
      if (g.S) setMatchState(cloneState(g.S));
      broadcastAudio.roar();
      await anim(1850, (k) => {
        g.cheer = k < 1 ? k : null;
      });
      g.cheer = null;
    },
    [anim]
  );

  const handleStartMatch = useCallback(async () => {
    if (starting) return;
    broadcastAudio.unlock();
    const cleanedNames = playerNames.map((n, i) => n.trim() || `Player ${i + 1}`);
    const id = ++gRef.current.run;
    setStarting(true);
    setBusy(true);
    setInputStr('');
    setInputError('');
    setShots([]);
    shotsRef.current = [];
    undoStackRef.current = [];
    setUndoCount(0);

    const { state, order } = createInitialMatchState(doubles);
    gRef.current.names = cleanedNames;
    gRef.current.doubles = doubles;
    gRef.current.need = bestOf;
    gRef.current.S = state;
    gRef.current.cheer = null;
    gRef.current.mark = null;
    gRef.current.markLabel = '';
    gRef.current.markKind = 'in';
    gRef.current.said = '';
    gRef.current.ball = null;
    gRef.current.P = CourtRenderer.createHomePositions(state, doubles);

    for (let i = 0; i < 12; i++) {
      if (id !== gRef.current.run) return;
      const pick = order[i % order.length];
      setRandomizerText(`Server draw: ${cleanedNames[pick]}`);
      broadcastAudio.tap();
      await new Promise((r) => window.setTimeout(r, 55 + i * 10));
    }
    if (id !== gRef.current.run) return;

    const firstServerName = cleanedNames[order[0]];
    setRandomizerText('');
    setStarting(false);
    setMatchState(cloneState(state));
    setView('match');

    // Wait a frame so canvas mounts cleanly before setting court positions
    window.requestAnimationFrame(() => {
      if (id !== gRef.current.run) return;
      setReadyPositions(`${firstServerName} wins the serve draw.`);
      const announcement = buildUmpireAnnouncement(state, 0, '', cleanedNames, doubles);
      gRef.current.said = announcement;
      broadcastAudio.speak(announcement);
      renderCourt();
      setBusy(false);
    });
  }, [starting, playerNames, doubles, bestOf, setReadyPositions, renderCourt]);

  const executeShot = useCallback(
    async (score: number, source: 'sim' | 'manual' | 'builder', darts?: DartHit[]) => {
      const g = gRef.current;
      const S = g.S;
      if (busy || !S || S.over || S.turn === null) return;
      if (!isValidThreeDartScore(score)) {
        setInputError('Impossible 3-dart score. Enter 0–180.');
        return;
      }

      setInputError('');
      setInputStr('');
      setBusy(true);
      broadcastAudio.unlock();
      broadcastAudio.cancelSpeech();
      g.said = '';
      if (camConfig.autoSwitchOnThrow && camConfig.mode !== 'off' && camConfig.mode !== 'split') {
        triggerDirectorBoardCut();
      }

      // Grab rolling Oche Cam clip if camera is live (non-blocking if off)
      let videoUrl: string | undefined;
      if (camRef.current?.isActive()) {
        try {
          videoUrl = await camRef.current.captureClip();
        } catch {
          videoUrl = undefined;
        }
      }

      // Push snapshot to Undo stack
      undoStackRef.current.push({
        S: cloneState(S),
        P: cloneState(g.P),
        ball: g.ball ? cloneState(g.ball) : null,
        mark: g.mark ? { ...g.mark } : null,
        markLabel: g.markLabel,
        markKind: g.markKind,
        msg,
        shots: cloneState(shotsRef.current),
      });
      setUndoCount(undoStackRef.current.length);

      g.mark = null;
      g.markLabel = '';
      g.markKind = 'in';

      const id = g.run;
      const me = S.turn;
      const t = teamOf(me);
      const isServe = S.target === null;
      const targetBefore = S.target;
      const opp = isServe ? currentReceiver(S, g.doubles) : (g.doubles ? S.last[1 - t] ^ 2 : 1 - t);
      const setNum = S.done.length + 1;
      const gameNum = S.games[0] + S.games[1] + 1;
      const callBefore = fullScoreCallText(S);

      S.last[t] = me;
      S.thrown[t] = score;
      S.currentRally = isServe ? 1 : S.currentRally + 1;
      if (S.currentRally > S.longestRally) {
        S.longestRally = S.currentRally;
      }

      const diff = targetBefore === null ? null : score - targetBefore;
      let outcome: ShotOutcome = isServe ? 'serve' : 'rally';
      if (diff !== null) {
        if (diff >= 20) outcome = 'winner';
        else if (diff <= -20) outcome = 'miss';
      }

      // High-impact broadcast flash banners for big scores
      if (score === 180) {
        broadcastAudio.fanfare180();
        showImpact({
          kicker: g.names[me],
          title: '180 MAXIMUM',
          sub: isServe ? 'Power serve sets the max target' : 'Huge score on the board',
          tone: 'gold',
        });
      } else if (score >= 140) {
        showImpact({
          kicker: g.names[me],
          title: `${score}`,
          sub: outcome === 'winner' ? `Winner (+${diff})` : isServe ? 'Monster serve' : 'Ton forty+',
          tone: 'lime',
        });
      }

      let noteText = '';
      if (isServe) {
        noteText = `${g.names[me]} serves ${score}. ${g.names[opp]} needs ${Math.min(180, score + 20)}+ to win, ≤${score - 20} loses.`;
        if (score > 160) {
          noteText = `${g.names[me]} serves ${score}. ${g.names[opp]} must hit ${score - 19}+ to rally.`;
        } else if (score < 20) {
          noteText = `${g.names[me]} serves ${score}. ${g.names[opp]} wins with ${score + 20}+.`;
        }
      } else if (outcome === 'winner') {
        noteText = `${g.names[me]} throws ${score} vs ${targetBefore} (+${diff}). Winner!`;
      } else if (outcome === 'miss') {
        noteText = `${g.names[me]} throws ${score} vs ${targetBefore} (${diff}). Swing and a miss!`;
      } else {
        noteText = `${g.names[me]} returns ${score} vs ${targetBefore}. Rally on!`;
      }

      const shotRecord: ShotRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        playerIdx: me,
        team: t,
        playerName: g.names[me] || `Player ${me + 1}`,
        score,
        targetBefore,
        diff,
        outcome,
        darts,
        setNumber: setNum,
        gameNumber: gameNum,
        rallyStep: S.currentRally,
        scoreCallBefore: callBefore,
        note: noteText,
        timestamp: Date.now(),
        source,
        videoUrl,
      };

      const nextShots = [...shotsRef.current, shotRecord];
      shotsRef.current = nextShots;
      setShots(nextShots);
      setMatchState(cloneState(S));
      setMsg(noteText);

      try {
        if (isServe) {
          const startBall = g.ball
            ? { x: g.ball.x, y: g.ball.y, h: 0 }
            : { x: g.P[me].x, y: g.P[me].y, h: 0 };
          const apex = {
            x: CourtRenderer.clampPlayerX(t, g.P[me].x + (t ? -22 : 22)),
            y: g.P[me].y - 10,
            h: 115,
          };
          await anim(520, (k) => {
            const lift = Math.sin(Math.min(1, k / 0.85) * (Math.PI / 2));
            g.ball = {
              x: startBall.x + (apex.x - startBall.x) * k,
              y: startBall.y + (apex.y - startBall.y) * k,
              h: lift * 115,
              apex: k >= 0.86,
            };
            g.P[me].a = k < 0.75 ? -0.35 * (k / 0.75) : -0.35 + 1.15 * ((k - 0.75) / 0.25);
            g.P[me].sw = k > 0.82 ? (k - 0.82) / 0.18 : 0;
          });
          if (id !== g.run) return;
          const boxY = g.P[opp].y < 210 ? 160 : 260;
          const spot = { x: t ? 275 : 525, y: boxY, h: 0 };
          broadcastAudio.hit();
          rendererRef.current?.spawn('spark', g.ball);
          await fly(
            spot,
            600,
            24,
            [{ i: opp, x: t ? 115 : 685, y: boxY + (boxY < 210 ? 18 : -18) }],
            me,
            'serve',
            g.ball ? { ...g.ball } : undefined
          );
          if (id !== g.run) return;
          g.P[me].sw = 0;
          g.mark = spot;
          g.markLabel = 'SERVE';
          g.markKind = 'in';
          broadcastAudio.bounce();
          rendererRef.current?.spawn('ripple', g.ball);
          await fly({ x: t ? 165 : 635, y: g.P[opp].y, h: 16 }, 300, 28);
          if (id !== g.run) return;
          g.mark = null;
          g.markLabel = '';
          S.turn = opp;
          S.target = score;
          S.first = true;
          setMatchState(cloneState(S));
          renderCourt();
        } else {
          const dVal = diff ?? 0;
          if (dVal > -20) {
            await fly({ x: g.P[me].x + (t ? -24 : 24), y: g.P[me].y, h: 12 }, S.first ? 340 : 250, S.first ? 16 : 12, [], me, 'in');
            if (id !== g.run) return;
          }
          S.first = false;

          if (dVal >= 20 || dVal <= -20) {
            const won = dVal > 0;
            const wTeam = (won ? t : 1 - t) as TeamIndex;
            let spot: { x: number; y: number; h: number };

            if (won) {
              const y = g.P[opp].y < 210 ? 305 : 115;
              spot = { x: t ? 115 : 685, y, h: 0 };
              if (score < 140) {
                showImpact({
                  kicker: g.names[me],
                  title: `WINNER +${dVal}`,
                  sub: `${score} drilled past ${targetBefore}`,
                  tone: 'lime',
                });
              }
              broadcastAudio.hit();
              rendererRef.current?.spawn('spark', g.ball);
              await fly(spot, 780, 85, [{ i: opp, x: t ? 520 : 280, y: (g.P[opp].y + y) / 2 }], me);
              g.markKind = 'in';
              g.markLabel = 'IN';
            } else {
              const curY = g.ball?.y ?? 210;
              spot = { x: t ? 725 : 75, y: Math.max(105, Math.min(305, curY + 36)), h: 0 };
              showImpact({
                kicker: g.names[me],
                title: `MISS ${dVal}`,
                sub: `${score} fell short of ${targetBefore}`,
                tone: 'red',
              });
              window.setTimeout(() => broadcastAudio.swoosh(), 750);
              await fly(spot, 660, 38, [{ i: me, x: t ? 630 : 170, y: g.P[me].y }], me, 'miss');
              g.markKind = 'miss';
              g.markLabel = 'OUT';
            }
            if (id !== g.run) return;
            g.mark = spot;
            broadcastAudio.bounce();
            rendererRef.current?.spawn('ripple', g.ball);
            await fly({ x: spot.x < 400 ? -30 : 830, y: spot.y, h: 0 }, 380, 36);
            if (id !== g.run) return;

            const pointNote = applyPointAward(S, wTeam, g.names, g.doubles, g.need);
            const fullNote = `${g.names[me]} throws ${score} vs ${targetBefore}. ${won ? 'Winner! ' : 'Missed. '}${pointNote}`;

            // Update last shot note with award result
            shotRecord.note = fullNote;
            setShots([...shotsRef.current]);

            if (S.over) {
              const statsA = computeTeamStats(shotsRef.current, 0);
              const statsB = computeTeamStats(shotsRef.current, 1);
              const summary: SavedMatchSummary = {
                id: `${S.t0}`,
                date: Date.now(),
                doubles: g.doubles,
                bestOf: g.need,
                teamAName: teamDisplayName(g.names, 0, g.doubles),
                teamBName: teamDisplayName(g.names, 1, g.doubles),
                sets: [...S.sets] as [number, number],
                done: cloneState(S.done),
                winnerTeam: wTeam,
                durationSec: Math.round(((S.t1 ?? Date.now()) - S.t0) / 1000),
                totalShots: shotsRef.current.length,
                longestRally: S.longestRally,
                avgA: statsA.avg,
                avgB: statsB.avg,
              };
              setHistory(saveMatchSummary(summary));
            }

            await celebratePoint(wTeam, fullNote);
            if (id !== g.run) return;
            setReadyPositions(fullNote);
            const announcement = buildUmpireAnnouncement(S, wTeam, pointNote, g.names, g.doubles);
            g.said = announcement;
            broadcastAudio.speak(announcement);
            renderCourt();
          } else {
            const rallyY = 115 + Math.random() * 190;
            const oppY = Math.max(105, Math.min(315, rallyY + (rallyY < 210 ? 12 : -12)));
            const px = t ? 85 : 715;
            const spot = { x: t ? 215 + Math.random() * 50 : 535 + Math.random() * 50, y: rallyY, h: 0 };
            broadcastAudio.hit();
            rendererRef.current?.spawn('spark', g.ball);
            await fly(spot, 520, 74, [{ i: opp, x: px, y: oppY }], me);
            if (id !== g.run) return;
            g.P[me].sw = 0;
            g.mark = spot;
            g.markLabel = '';
            g.markKind = 'in';
            broadcastAudio.bounce();
            rendererRef.current?.spawn('ripple', g.ball);
            await fly({ x: t ? 145 : 655, y: oppY, h: 22 }, 240, 24);
            if (id !== g.run) return;
            g.mark = null;
            S.turn = opp;
            S.target = score;
            setMatchState(cloneState(S));
            renderCourt();
            setMsg(`Rally (${S.currentRally}) · ${g.names[opp]} needs ${score + 20}+ to win, ${Math.max(0, score - 19)}+ to stay in.`);
          }
        }
      } finally {
        if (id === g.run) {
          setBusy(false);
        }
      }
    },
    [busy, msg, anim, fly, celebratePoint, setReadyPositions, renderCourt, showImpact]
  );

  const handleSimulate = useCallback(() => {
    if (busy || !gRef.current.S || gRef.current.S.over) return;
    const { darts, total } = simulateThreeDarts();
    void executeShot(total, 'sim', darts);
  }, [busy, executeShot]);

  const handleUndo = useCallback(() => {
    if (busy || !undoStackRef.current.length) return;
    const snap = undoStackRef.current.pop();
    if (!snap) return;
    const g = gRef.current;
    g.S = cloneState(snap.S);
    g.P = cloneState(snap.P).map((p) => ({ ...p, a: 0, sw: 0 }));
    g.ball = snap.ball ? cloneState(snap.ball) : null;
    g.mark = snap.mark ? { ...snap.mark } : null;
    g.markLabel = snap.markLabel;
    g.markKind = snap.markKind;
    g.said = '';
    g.cheer = null;
    rendererRef.current?.resetTrail();
    shotsRef.current = snap.shots;
    setShots(snap.shots);
    setMatchState(cloneState(snap.S));
    setMsg('Last throw undone.');
    setUndoCount(undoStackRef.current.length);
    broadcastAudio.cancelSpeech();
    renderCourt();
  }, [busy, renderCourt]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      broadcastAudio.setMuted(next);
      return next;
    });
  }, []);

  const handleToggleCam = useCallback(() => {
    setCamNotice('');
    setCamConfig((prev) => ({
      ...prev,
      mode: prev.mode === 'off' ? 'oche' : prev.mode === 'oche' ? 'split' : 'off',
    }));
  }, []);

  const handleCamModeChange = useCallback((mode: CameraViewMode) => {
    setCamNotice('');
    setCamConfig((prev) => ({ ...prev, mode }));
  }, []);

  const handleSubmitLiveVisit = useCallback(() => {
    const darts = liveDartsRef.current;
    if (!darts.length || busy || !gRef.current.S || gRef.current.S.over) return;
    const total = darts.reduce((sum, d) => sum + d.value, 0);
    visitSubmittedRef.current = true;
    setLiveDarts([]);
    liveDartsRef.current = [];
    void executeShot(total, 'builder', darts);
  }, [busy, executeShot]);

  const handleClearLiveVisit = useCallback(() => {
    visitSubmittedRef.current = false;
    setLiveDarts([]);
    liveDartsRef.current = [];
  }, []);

  // Game Launcher & Check Out (X01) / Killer (Cricket) handlers
  const handleSelectGame = useCallback((game: GameId) => {
    setActiveGame(game);
    setLiveDarts([]);
    liveDartsRef.current = [];
    visitSubmittedRef.current = false;
    lastCricketAdCountRef.current = 0;
    if (game === 'checkout') {
      setView(x01StateRef.current ? 'x01-match' : 'x01-setup');
    } else if (game === 'cricket') {
      setView(cricketStateRef.current ? 'cricket-match' : 'cricket-setup');
    } else {
      setView(gRef.current.S ? 'match' : 'setup');
    }
  }, []);

  const handleStartX01 = useCallback(() => {
    broadcastAudio.unlock();
    const fresh = createX01Match(
      x01Names.slice(0, x01PlayerCount),
      x01StartScore,
      x01RuleMode,
      x01LegsToWin
    );
    x01UndoRef.current = [];
    setX01UndoCount(0);
    setX01State(fresh);
    x01StateRef.current = fresh;
    setLiveDarts([]);
    liveDartsRef.current = [];
    visitSubmittedRef.current = false;
    setActiveGame('checkout');
    setView('x01-match');
  }, [x01Names, x01PlayerCount, x01StartScore, x01RuleMode, x01LegsToWin]);

  const handleX01ManualVisit = useCallback(
    (score: number, opts: { isDoubleIn: boolean; isDoubleOut: boolean }) => {
      const cur = x01StateRef.current;
      if (!cur || cur.winnerIdx !== null) return;
      broadcastAudio.unlock();
      x01UndoRef.current.push(cloneX01State(cur));
      setX01UndoCount(x01UndoRef.current.length);
      const { state: next, record } = applyX01Visit(cur, score, opts);
      x01StateRef.current = next;
      setX01State(next);
      if (record.checkout) {
        broadcastAudio.roar();
      } else if (record.bust) {
        broadcastAudio.swoosh();
      } else if (record.scored === 180) {
        broadcastAudio.fanfare180();
      } else {
        broadcastAudio.tap();
      }
    },
    []
  );

  const handleX01DartsVisit = useCallback((darts: DartHit[]) => {
    const cur = x01StateRef.current;
    if (!cur || cur.winnerIdx !== null || darts.length === 0) return;
    broadcastAudio.unlock();
    x01UndoRef.current.push(cloneX01State(cur));
    setX01UndoCount(x01UndoRef.current.length);
    const total = darts.reduce((sum, d) => sum + d.value, 0);
    const { state: next, record } = applyX01Visit(cur, total, {
      darts,
      dartsUsed: darts.length,
    });
    x01StateRef.current = next;
    setX01State(next);
    setLiveDarts([]);
    liveDartsRef.current = [];
    visitSubmittedRef.current = true;
    if (record.checkout) {
      broadcastAudio.roar();
    } else if (record.bust) {
      broadcastAudio.swoosh();
    } else if (record.scored === 180) {
      broadcastAudio.fanfare180();
    } else {
      broadcastAudio.tap();
    }
  }, []);

  const handleX01Undo = useCallback(() => {
    const prev = x01UndoRef.current.pop();
    if (!prev) return;
    x01StateRef.current = prev;
    setX01State(prev);
    setX01UndoCount(x01UndoRef.current.length);
  }, []);

  const handleStartCricket = useCallback(() => {
    broadcastAudio.unlock();
    const fresh = createCricketMatch(
      cricketNames.slice(0, cricketPlayerCount),
      cricketMode,
      cricketStarterIdx
    );
    cricketUndoRef.current = [];
    setCricketUndoCount(0);
    lastCricketAdCountRef.current = 0;
    setCricketState(fresh);
    cricketStateRef.current = fresh;
    setActiveGame('cricket');
    setView('cricket-match');
  }, [cricketNames, cricketPlayerCount, cricketMode, cricketStarterIdx]);

  const handleCricketThrowDart = useCallback(
    (target: CricketTarget | 0, multiplier: 0 | 1 | 2 | 3) => {
      const cur = cricketStateRef.current;
      if (!cur || cur.winnerIdx !== null) return;
      broadcastAudio.unlock();
      cricketUndoRef.current.push(cloneCricketState(cur));
      setCricketUndoCount(cricketUndoRef.current.length);
      const { state: next, log } = applyCricketDart(cur, target, multiplier);
      cricketStateRef.current = next;
      setCricketState(next);
      if (next.winnerIdx !== null) {
        broadcastAudio.roar();
      } else if (log.closedNow || log.pointsScored > 0) {
        broadcastAudio.hit();
      } else if (log.target === 0) {
        broadcastAudio.swoosh();
      } else {
        broadcastAudio.tap();
      }
    },
    []
  );

  const handleCricketAdvanceTurn = useCallback(() => {
    const cur = cricketStateRef.current;
    if (!cur || cur.winnerIdx !== null) return;
    cricketUndoRef.current.push(cloneCricketState(cur));
    setCricketUndoCount(cricketUndoRef.current.length);
    const next = advanceCricketTurn(cur);
    cricketStateRef.current = next;
    setCricketState(next);
    lastCricketAdCountRef.current = 0;
  }, []);

  const handleCricketSimulateDart = useCallback(() => {
    const cur = cricketStateRef.current;
    if (!cur || cur.winnerIdx !== null) return;
    const sim = simulateCricketDart(cur);
    handleCricketThrowDart(sim.target, sim.multiplier);
  }, [handleCricketThrowDart]);

  const handleCricketUndo = useCallback(() => {
    const prev = cricketUndoRef.current.pop();
    if (!prev) return;
    cricketStateRef.current = prev;
    setCricketState(prev);
    setCricketUndoCount(cricketUndoRef.current.length);
  }, []);

  const appendAdLog = useCallback((entry: AutodartsEventLog) => {
    setAdLogs((prev) => [entry, ...prev].slice(0, 20));
  }, []);

  const processAutodartsSnapshot = useCallback(
    (snap: AutodartsSnapshot) => {
      setAdBoardStatus(snap.boardStatus);
      const statusLower = snap.boardStatus.toLowerCase();
      const cfg = adConfigRef.current;
      const currentView = viewRef.current;

      // Direct per-dart live forwarding for Killer (Cricket)
      if (currentView === 'cricket-match' && cricketStateRef.current && cricketStateRef.current.winnerIdx === null) {
        if (snap.darts.length === 0) {
          lastCricketAdCountRef.current = 0;
          setLiveDarts([]);
          liveDartsRef.current = [];
          return;
        }
        if (snap.darts.length > lastCricketAdCountRef.current) {
          const newDarts = snap.darts.slice(lastCricketAdCountRef.current);
          lastCricketAdCountRef.current = snap.darts.length;
          for (const d of newDarts) {
            const { target, multiplier } = convertDartHitToCricket(d);
            handleCricketThrowDart(target, multiplier);
          }
        }
        setLiveDarts(snap.darts);
        liveDartsRef.current = snap.darts;
        return;
      }

      if (snap.darts.length > 0) {
        setLiveDarts(snap.darts);
        liveDartsRef.current = snap.darts;
        if (camConfig.autoSwitchOnThrow && camConfig.mode !== 'off' && camConfig.mode !== 'split') {
          triggerDirectorBoardCut();
        }
        if (
          cfg.autoSubmit &&
          cfg.submitTrigger === 'third-dart' &&
          snap.darts.length >= 3 &&
          !visitSubmittedRef.current
        ) {
          if (currentView === 'x01-match' && x01StateRef.current && x01StateRef.current.winnerIdx === null) {
            visitSubmittedRef.current = true;
            handleX01DartsVisit([...snap.darts]);
          } else if (currentView === 'match' && gRef.current.S && !gRef.current.S.over) {
            visitSubmittedRef.current = true;
            const total = snap.darts.reduce((sum, d) => sum + d.value, 0);
            const toSend = [...snap.darts];
            setLiveDarts([]);
            liveDartsRef.current = [];
            void executeShot(total, 'builder', toSend);
          }
        }
      }

      if (
        statusLower.includes('takeout finished') ||
        (snap.darts.length === 0 && (statusLower === 'throw' || statusLower.includes('started')))
      ) {
        if (
          cfg.autoSubmit &&
          cfg.submitTrigger === 'takeout' &&
          liveDartsRef.current.length > 0 &&
          !visitSubmittedRef.current
        ) {
          if (currentView === 'x01-match' && x01StateRef.current && x01StateRef.current.winnerIdx === null) {
            visitSubmittedRef.current = true;
            handleX01DartsVisit([...liveDartsRef.current]);
          } else if (currentView === 'match' && gRef.current.S && !gRef.current.S.over) {
            visitSubmittedRef.current = true;
            const toSend = [...liveDartsRef.current];
            const total = toSend.reduce((sum, d) => sum + d.value, 0);
            setLiveDarts([]);
            liveDartsRef.current = [];
            void executeShot(total, 'builder', toSend);
          }
        } else if (snap.darts.length === 0) {
          visitSubmittedRef.current = false;
        }
      }
    },
    [executeShot, handleCricketThrowDart, handleX01DartsVisit, triggerDirectorBoardCut, camConfig.autoSwitchOnThrow, camConfig.mode]
  );

  // Keep latest snapshot handler ref for AutodartsClient callbacks
  const snapHandlerRef = useRef(processAutodartsSnapshot);
  useEffect(() => {
    snapHandlerRef.current = processAutodartsSnapshot;
  }, [processAutodartsSnapshot]);

  useEffect(() => {
    const client = new AutodartsClient(adConfigRef.current, {
      onStatus: (status, detail) => {
        setAdStatus(status);
        setAdStatusDetail(detail);
      },
      onSnapshot: (snap) => snapHandlerRef.current(snap),
      onLog: appendAdLog,
    });
    adClientRef.current = client;
    return () => {
      client.disconnect();
      adClientRef.current = null;
      if (directorTimerRef.current !== null) {
        window.clearTimeout(directorTimerRef.current);
      }
    };
  }, [appendAdLog]);

  const handleSendTestDart = useCallback(() => {
    const current = liveDartsRef.current;
    const hit = simulateSingleDart();
    const next = current.length >= 3 ? [hit] : [...current, hit];
    if (current.length >= 3) {
      visitSubmittedRef.current = false;
    }
    const status = next.length === 3 ? 'Takeout' : 'Throw detected';
    appendAdLog({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      time: Date.now(),
      summary: `Test dart · ${hit.label} (${next.length}/3)`,
      status,
    });
    snapHandlerRef.current({
      boardStatus: status,
      trafficLight: next.length === 3 ? 'yellow' : 'green',
      numThrows: next.length,
      darts: next,
      rawTimestamp: Date.now(),
    });
  }, [appendAdLog]);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleNewMatch = useCallback(() => {
    gRef.current.run++;
    broadcastAudio.cancelSpeech();
    setBusy(false);
    setStarting(false);
    setInputStr('');
    setInputError('');
    setLiveDarts([]);
    liveDartsRef.current = [];
    visitSubmittedRef.current = false;
    setImpact(null);
    setView('setup');
  }, []);

  // Global keyboard / Bluetooth dartboard numpad listener during active match
  useEffect(() => {
    if (view !== 'match') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key >= '0' && e.key <= '9') {
        setInputError('');
        setInputStr((prev) => {
          const next = prev === '0' ? e.key : `${prev}${e.key}`;
          if (next.length <= 3 && Number(next) <= 180) return next;
          return prev;
        });
      } else if (e.key === 'Backspace') {
        setInputStr((prev) => prev.slice(0, -1));
      } else if (e.key === 'Escape') {
        setInputStr('');
        setReplayShot(null);
      } else if (e.key === 'Enter' && inputStr !== '') {
        const n = Number(inputStr);
        if (isValidThreeDartScore(n)) {
          void executeShot(n, 'manual');
        } else {
          setInputError('Invalid 3-dart score');
        }
      } else if (e.key.toLowerCase() === 's' && !e.metaKey && !e.ctrlKey) {
        handleSimulate();
      } else if (e.key.toLowerCase() === 'u' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z')) {
        handleUndo();
      } else if (e.key.toLowerCase() === 'm') {
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [view, inputStr, executeShot, handleSimulate, handleUndo, handleToggleMute]);

  const statsA = useMemo(() => computeTeamStats(shots, 0), [shots]);
  const statsB = useMemo(() => computeTeamStats(shots, 1), [shots]);
  const latestShot = shots.length > 0 ? shots[shots.length - 1] : null;
  const recentFive = useMemo(() => shots.slice(-5).reverse(), [shots]);

  const activeNames = matchState ? gRef.current.names : playerNames;
  const activeDoubles = matchState ? gRef.current.doubles : doubles;
  const activeNeed = matchState ? gRef.current.need : bestOf;
  const parsedPreview = inputStr !== '' && isValidThreeDartScore(Number(inputStr)) ? Number(inputStr) : null;
  const activePlayerName =
    matchState && matchState.turn !== null
      ? activeNames[matchState.turn] || `Player ${matchState.turn + 1}`
      : activeNames[0];

  const navLinks: Array<[AppView, string]> = (() => {
    if (view === 'menu') {
      return [
        ['menu', 'Games'],
        ['devices', 'Devices'],
      ];
    }
    if (view === 'x01-setup' || view === 'x01-match' || (view === 'devices' && activeGame === 'checkout')) {
      return x01State
        ? [
            ['menu', 'Menu'],
            ['x01-match', 'Scoreboard'],
            ['x01-setup', 'Setup'],
            ['devices', 'Devices'],
          ]
        : [
            ['menu', 'Menu'],
            ['x01-setup', 'Setup'],
            ['devices', 'Devices'],
          ];
    }
    if (view === 'cricket-setup' || view === 'cricket-match' || (view === 'devices' && activeGame === 'cricket')) {
      return cricketState
        ? [
            ['menu', 'Menu'],
            ['cricket-match', 'Scoreboard'],
            ['cricket-setup', 'Setup'],
            ['devices', 'Devices'],
          ]
        : [
            ['menu', 'Menu'],
            ['cricket-setup', 'Setup'],
            ['devices', 'Devices'],
          ];
    }
    return matchState
      ? [
          ['menu', 'Menu'],
          ['match', 'Court'],
          ['stats', 'Stats'],
          ['replay', 'Replay'],
          ['devices', 'Devices'],
        ]
      : [
          ['menu', 'Menu'],
          ['setup', 'Setup'],
          ['devices', 'Devices'],
        ];
  })();

  const handleHeaderAction = () => {
    if (view === 'menu') {
      setView('devices');
    } else if (view === 'x01-setup') {
      handleStartX01();
    } else if (view === 'cricket-setup') {
      handleStartCricket();
    } else if (view === 'setup') {
      void handleStartMatch();
    } else if (view === 'x01-match') {
      setView('x01-setup');
    } else if (view === 'cricket-match') {
      setView('cricket-setup');
    } else {
      handleNewMatch();
    }
  };

  const headerActionLabel =
    view === 'menu'
      ? 'Devices'
      : view === 'setup' || view === 'x01-setup' || view === 'cricket-setup'
        ? 'Start Match'
        : 'New Match';

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#07100c] text-[#f2f6f4] lg:overflow-hidden">
      {/* Top Broadcast Header — Clean 3-Zone Contract */}
      <header className="shrink-0 h-14 px-4 sm:px-6 flex items-center justify-between gap-8 bg-[#091510] border-b border-white/10">
        {/* Zone 1: Single wordmark */}
        <button
          type="button"
          onClick={() => setView('menu')}
          className="font-display font-extrabold italic text-2xl tracking-wide text-[#f2f6f4] whitespace-nowrap shrink-0 hover:text-[#d8f23a] transition-colors"
        >
          SARBERG GAMES
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Broadcast Views" className="flex items-center gap-5 sm:gap-7 overflow-x-auto">
          {navLinks.map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={`relative h-14 flex items-center text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                view === id ? 'text-[#d8f23a]' : 'text-[#9cb6a8] hover:text-white'
              }`}
            >
              {label}
              {view === id && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#d8f23a]" />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={handleHeaderAction}
            disabled={view === 'setup' && starting}
            className={`px-4 py-2 rounded-md text-xs font-bold whitespace-nowrap shrink-0 transition-all disabled:opacity-50 ${
              view === 'setup' || view === 'x01-setup' || view === 'cricket-setup'
                ? 'bg-[#d8f23a] text-[#07100c] hover:brightness-105'
                : 'bg-white/8 hover:bg-white/15 border border-white/12 text-[#f2f6f4]'
            }`}
          >
            {headerActionLabel}
          </button>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
        {view === 'menu' && (
          <div className="h-full overflow-y-auto lg:overflow-hidden">
            <MainMenu
              onSelectGame={handleSelectGame}
              onOpenDevices={() => setView('devices')}
              adConnected={adStatus === 'connected'}
            />
          </div>
        )}

        {view === 'x01-setup' && (
          <div className="h-full overflow-y-auto">
            <X01SetupScreen
              playerCount={x01PlayerCount}
              names={x01Names}
              startScore={x01StartScore}
              ruleMode={x01RuleMode}
              legsToWin={x01LegsToWin}
              onPlayerCountChange={setX01PlayerCount}
              onNameChange={(idx, val) =>
                setX01Names((prev) => {
                  const next = [...prev];
                  next[idx] = val;
                  return next;
                })
              }
              onShuffleOrder={() =>
                setX01Names((prev) => {
                  const active = prev.slice(0, x01PlayerCount);
                  for (let i = active.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [active[i], active[j]] = [active[j], active[i]];
                  }
                  return [...active, ...prev.slice(x01PlayerCount)];
                })
              }
              onStartScoreChange={setX01StartScore}
              onRuleModeChange={setX01RuleMode}
              onLegsToWinChange={setX01LegsToWin}
              onStart={handleStartX01}
              onBack={() => setView('menu')}
            />
          </div>
        )}

        {view === 'x01-match' && x01State && (
          <div className="h-full overflow-y-auto lg:overflow-hidden">
            <X01Scoreboard
              state={x01State}
              canUndo={x01UndoCount > 0}
              muted={muted}
              adStatus={adStatus}
              liveDarts={liveDarts}
              onSubmitManualVisit={handleX01ManualVisit}
              onSubmitDartsVisit={handleX01DartsVisit}
              onClearLiveDarts={handleClearLiveVisit}
              onUndo={handleX01Undo}
              onToggleMute={handleToggleMute}
              onPlayAgain={handleStartX01}
              onOpenSetup={() => setView('x01-setup')}
            />
          </div>
        )}

        {view === 'cricket-setup' && (
          <div className="h-full overflow-y-auto">
            <CricketSetupScreen
              playerCount={cricketPlayerCount}
              names={cricketNames}
              mode={cricketMode}
              starterIdx={cricketStarterIdx}
              onPlayerCountChange={setCricketPlayerCount}
              onNameChange={(idx, val) =>
                setCricketNames((prev) => {
                  const next = [...prev];
                  next[idx] = val;
                  return next;
                })
              }
              onModeChange={setCricketMode}
              onStarterIdxChange={setCricketStarterIdx}
              onStart={handleStartCricket}
              onBack={() => setView('menu')}
            />
          </div>
        )}

        {view === 'cricket-match' && cricketState && (
          <div className="h-full overflow-y-auto lg:overflow-hidden">
            <CricketScoreboard
              state={cricketState}
              canUndo={cricketUndoCount > 0}
              muted={muted}
              adStatus={adStatus}
              onThrowDart={handleCricketThrowDart}
              onAdvanceTurn={handleCricketAdvanceTurn}
              onSimulateDart={handleCricketSimulateDart}
              onUndo={handleCricketUndo}
              onToggleMute={handleToggleMute}
              onPlayAgain={handleStartCricket}
              onOpenSetup={() => setView('cricket-setup')}
            />
          </div>
        )}

        {view === 'setup' && (
          <div className="h-full overflow-y-auto">
            <SetupScreen
              doubles={doubles}
              bestOf={bestOf}
              names={playerNames}
              history={history}
              starting={starting}
              randomizerText={randomizerText}
              onDoublesChange={setDoubles}
              onBestOfChange={setBestOf}
              onNameChange={(idx, val) =>
                setPlayerNames((prev) => {
                  const next = [...prev];
                  next[idx] = val;
                  return next;
                })
              }
              onSwapTeams={() =>
                setPlayerNames((prev) => [prev[1], prev[0], prev[3], prev[2]])
              }
              onStart={() => void handleStartMatch()}
            />
          </div>
        )}

        {view === 'match' && matchState && (
          <div className="h-full max-w-[1480px] mx-auto p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_364px] gap-3 sm:gap-4 lg:items-stretch">
            {/* Left Broadcast Stage: Scoreboard + Delta Bar + Court + Lower Third */}
            <div className="flex flex-col gap-2.5 min-w-0 min-h-0">
              <ScoreboardBug
                S={matchState}
                names={activeNames}
                doubles={activeDoubles}
                need={activeNeed}
                statsA={statsA}
                statsB={statsB}
              />

              <TargetDeltaBar
                S={matchState}
                previewScore={parsedPreview}
                activePlayerName={activePlayerName}
              />

              {/* Animated Championship Court Canvas */}
              <div className="relative flex-1 min-h-[260px] rounded-xl overflow-hidden bg-[#0c141c] border border-white/10 flex items-center justify-center">
                <canvas
                  ref={canvasRef}
                  aria-label="Animated championship tennis court"
                  className="w-full h-full object-contain max-h-full aspect-[880/540]"
                />

                {/* Multi-Camera Broadcast Picture-in-Picture (Oche / Board / Dual Split) */}
                <OcheCamPiP
                  ref={camRef}
                  config={camConfig}
                  directorCut={directorCut}
                  onModeChange={handleCamModeChange}
                  onError={(m) => setCamNotice(m)}
                  latestShot={latestShot}
                />

                {/* Transient Broadcast Impact Callout (180, 140+, Winner, Miss) */}
                {impact && (
                  <div
                    key={impact.id}
                    className="pointer-events-none absolute top-1/2 left-1/2 z-30 animate-impact-pop"
                  >
                    <div
                      className={`px-6 py-3 rounded-lg bg-[#07100c]/92 border text-center shadow-2xl ${
                        impact.tone === 'gold'
                          ? 'border-[#f5b935]'
                          : impact.tone === 'red'
                            ? 'border-[#f87171]'
                            : 'border-[#d8f23a]'
                      }`}
                    >
                      <div className="text-[11px] font-semibold uppercase tracking-widest text-[#b7cfc2]">
                        {impact.kicker}
                      </div>
                      <div
                        className={`font-display font-extrabold text-4xl sm:text-5xl leading-none tracking-tight mt-0.5 ${
                          impact.tone === 'gold'
                            ? 'text-[#f5b935]'
                            : impact.tone === 'red'
                              ? 'text-[#f87171]'
                              : 'text-[#d8f23a]'
                        }`}
                      >
                        {impact.title}
                      </div>
                      <div className="text-xs text-[#dce8e2] mt-1">{impact.sub}</div>
                    </div>
                  </div>
                )}

                {camNotice && (
                  <div className="absolute bottom-3 left-3 z-20 px-3 py-1.5 rounded-md bg-[#7f1d1d]/90 text-xs text-white flex items-center gap-2">
                    <span>{camNotice}</span>
                    <button
                      type="button"
                      onClick={() => setCamNotice('')}
                      className="underline text-white/90 hover:text-white"
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>

              {/* Slim Broadcast Lower-Third Commentary + Recent Shot Tape */}
              <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2 rounded-lg bg-[#0c1a14] border border-white/10">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#f2f6f4] truncate" aria-live="polite">
                    {msg || 'Ready for play.'}
                  </div>
                  {latestShot?.darts && latestShot.darts.length > 0 && (
                    <div className="text-[11px] text-[#9ab6a7] font-mono-num">
                      Last darts: {latestShot.darts.map((d) => d.label).join(' · ')} = {latestShot.score}
                    </div>
                  )}
                </div>

                {recentFive.length > 0 && (
                  <div className="flex items-center gap-1.5 shrink-0 overflow-x-auto">
                    {recentFive.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          if (s.videoUrl) {
                            setReplayShot(s);
                          } else {
                            setView('replay');
                          }
                        }}
                        title={`${s.playerName}: ${s.score} (${s.outcome})`}
                        className="px-2 py-1 rounded bg-[#07120d] hover:bg-[#173628] border border-white/10 flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <span
                          className="w-1.5 h-3.5 rounded-[1px]"
                          style={{ backgroundColor: s.team === 0 ? '#f8faf9' : '#f6a21c' }}
                          aria-hidden="true"
                        />
                        <span className="font-display font-bold text-sm tabular-nums text-[#f2f6f4]">
                          {s.score}
                        </span>
                        {s.videoUrl && <Film className="w-3 h-3 text-[#d8f23a]" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Touch Scoring Console */}
            <KeypadConsole
              S={matchState}
              names={activeNames}
              doubles={activeDoubles}
              busy={busy}
              canUndo={undoCount > 0}
              muted={muted}
              camEnabled={camConfig.mode !== 'off'}
              isFullscreen={isFullscreen}
              inputStr={inputStr}
              onInputStrChange={(val) => {
                setInputError('');
                setInputStr(val);
              }}
              latestShot={latestShot}
              errorText={inputError}
              adStatus={adStatus}
              adBoardStatus={adBoardStatus}
              liveDarts={liveDarts}
              onSubmitLiveVisit={handleSubmitLiveVisit}
              onClearLiveVisit={handleClearLiveVisit}
              onSubmitScore={(score, source, darts) => void executeShot(score, source, darts)}
              onSimulate={handleSimulate}
              onUndo={handleUndo}
              onToggleMute={handleToggleMute}
              onToggleCam={handleToggleCam}
              onToggleFullscreen={handleToggleFullscreen}
              onNewMatch={handleNewMatch}
            />
          </div>
        )}

        {view === 'stats' && (
          <div className="h-full overflow-y-auto">
            <StatsView
              S={matchState}
              names={activeNames}
              doubles={activeDoubles}
              statsA={statsA}
              statsB={statsB}
              history={history}
              onClearHistory={() => {
                clearMatchHistory();
                setHistory([]);
              }}
            />
          </div>
        )}

        {view === 'replay' && (
          <div className="h-full overflow-y-auto">
            <ReplayView
              shots={shots}
              onPlayVideo={(shot) => setReplayShot(shot)}
            />
          </div>
        )}

        {view === 'devices' && (
          <div className="h-full overflow-y-auto">
            <DevicesView
              adConfig={adConfig}
              adStatus={adStatus}
              adStatusDetail={adStatusDetail}
              adBoardStatus={adBoardStatus}
              adLogs={adLogs}
              onAdConfigChange={setAdConfig}
              onAdConnect={() => adClientRef.current?.connect()}
              onAdDisconnect={() => adClientRef.current?.disconnect()}
              onAdResetBoard={async () =>
                adClientRef.current
                  ? adClientRef.current.resetBoard()
                  : { ok: false, message: 'Client not ready.' }
              }
              onSendTestDart={handleSendTestDart}
              camConfig={camConfig}
              onCamConfigChange={setCamConfig}
            />
          </div>
        )}
      </main>

      {/* Video Replay Modal */}
      {replayShot && replayShot.videoUrl && (
        <ShotVideoModal
          shot={replayShot}
          onClose={() => setReplayShot(null)}
        />
      )}
    </div>
  );
}
