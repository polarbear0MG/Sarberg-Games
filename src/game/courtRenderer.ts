import { currentReceiver, currentServer, getStakes, teamOf, totalPointsInGame } from './engine';
import type { BallState, MatchState, PlayerState } from './types';

const LOGICAL_W = 880;
const LOGICAL_H = 540;
const TAU = Math.PI * 2;
const TEAM_COLORS = ['#f8faf9', '#f6a21c'] as const;

type StandSide = 'top' | 'bottom' | 'left' | 'right';
type HairStyle = 'short' | 'parted' | 'wavy' | 'ponytail' | 'bun' | 'curly' | 'buzz' | 'bald';
type HatStyle = 'none' | 'cap' | 'panama' | 'bucket' | 'visor';
type OutfitStyle = 'tee' | 'polo' | 'blazer' | 'jacket' | 'hoodie' | 'sweater';
type GlassesStyle = 'none' | 'frames' | 'sunglasses';
type FanProp = 'none' | 'drink' | 'phone' | 'scarf' | 'program';
type CheerStyle = 'both-arms' | 'clap' | 'one-fist' | 'wave-flag' | 'scarf-raise' | 'photo';

interface Fan {
  a: number;
  y: number;
  baseX: number;
  baseY: number;
  side: StandSide;
  row: 0 | 1; // 0 = back tier, 1 = front tier
  front: boolean;
  scale: number;
  shoulderW: number;
  turn: number;
  turnY: number;
  turnRate: number;
  skin: string;
  shade: string;
  hair: string;
  hairStyle: HairStyle;
  hat: HatStyle;
  shirt: string;
  shirtShade: string;
  outfit: OutfitStyle;
  accent: string;
  glasses: GlassesStyle;
  beard: boolean;
  prop: FanProp;
  cheerStyle: CheerStyle;
  excite: number;
  breathPhase: number;
  breathSpeed: number;
  blinkPhase: number;
  blinkEvery: number;
  actionPhase: number;
  flagColor: string;
  flagStripe: string;
  seed: number;
  neighborLean: number;
}

interface CrowdFlash {
  x: number;
  y: number;
  t: number;
  dur: number;
  size: number;
}

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface FxParticle {
  kind: 'ripple' | 'spark';
  x: number;
  y: number;
  t: number;
}

export interface CourtRenderState {
  S: MatchState | null;
  P: PlayerState[];
  ball: BallState | null;
  names: string[];
  doubles: boolean;
  need: number;
  cheer: number | null;
  mark: { x: number; y: number } | null;
  markLabel: string;
  markKind: 'in' | 'miss';
  signs: string[];
  said: string;
}

function clampSide(t: number, px: number): number {
  return t ? Math.max(445, Math.min(755, px)) : Math.max(45, Math.min(355, px));
}

export class CourtRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private standCache: HTMLCanvasElement | null = null;
  private grainPattern: CanvasPattern | null = null;
  private glowGradients: CanvasGradient[] | null = null;
  private fans: Fan[] = [];
  private flashes: CrowdFlash[] = [];
  private nextFlashAt = 0;
  private ballTrail: Array<{ x: number; y: number }> = [];
  private spin = 0;
  private prevBallPos: { x: number; y: number } | null = null;
  private fx: FxParticle[] = [];
  private lastState: CourtRenderState | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D court canvas context');
    }
    this.ctx = context;
    this.initFans();
    this.initGrain();
    this.syncSize();
  }

  private initFans(): void {
    this.fans = [];
    const rng = makeRng(20260407);
    const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];

    const skinPalette: Array<[string, string]> = [
      ['#f6d5b8', '#d4a682'],
      ['#eec199', '#c8946c'],
      ['#dfa87c', '#b67d54'],
      ['#c68d5f', '#9c6941'],
      ['#a76f47', '#815030'],
      ['#875332', '#643a20'],
      ['#633a22', '#472715'],
    ];
    const hairPalette = ['#161210', '#2b1b12', '#4a2e1b', '#6d4726', '#9b6e3c', '#c8a15c', '#8c8f94', '#b8b8bc'];
    const outfitPalette: Array<[string, string, string]> = [
      ['#1b3554', '#102238', '#e2e8f0'], // navy blazer
      ['#1d4f3d', '#113327', '#f5b935'], // Wimbledon emerald
      ['#7f2936', '#561822', '#f1e4c9'], // burgundy knit
      ['#2d3748', '#1b222c', '#94a3b8'], // charcoal jacket
      ['#a88749', '#7d6230', '#f8fafc'], // camel/ochre
      ['#cbd5dc', '#9aa8b3', '#1e3a5f'], // crisp light linen
      ['#3b6e8c', '#254a60', '#e5ecf0'], // slate blue polo
      ['#4b3f6b', '#312848', '#d8d2e8'], // plum sweater
      ['#6e503d', '#4c3527', '#e7d6c5'], // warm tweed
      ['#944a38', '#683123', '#f5e6d8'], // terracotta
      ['#24494d', '#152f32', '#d2e4e4'], // deep teal
      ['#d6ccb8', '#ab9f89', '#1e4231'], // cream Panama jacket
    ];
    const flagPairs: Array<[string, string]> = [
      ['#d8f23a', '#163526'],
      ['#f6a21c', '#1f2933'],
      ['#e63946', '#f8faf9'],
      ['#06d6a0', '#0c2d25'],
      ['#4cc9f0', '#162942'],
      ['#f8faf9', '#1d4f3d'],
      ['#f5b935', '#7f1d1d'],
    ];

    const isAisle = (xPos: number) =>
      Math.abs(xPos - 168) < 18 || Math.abs(xPos - 632) < 18;

    const createFan = (baseX: number, baseY: number, side: StandSide, row: 0 | 1): Fan => {
      const [skin, shade] = pick(skinPalette);
      const [shirt, shirtShade, accent] = pick(outfitPalette);
      const [flagColor, flagStripe] = pick(flagPairs);
      const hairStyle = pick<HairStyle>(['short', 'parted', 'wavy', 'ponytail', 'bun', 'curly', 'buzz', 'bald']);
      const hair = pick(hairPalette);
      const hatRoll = rng();
      let hat: HatStyle = 'none';
      if (hairStyle !== 'bun' && hairStyle !== 'ponytail' && hatRoll < 0.16) {
        hat = pick<HatStyle>(['cap', 'panama', 'bucket', 'visor']);
      }
      const glassesRoll = rng();
      const glasses: GlassesStyle = glassesRoll < 0.12 ? 'frames' : glassesRoll < 0.17 ? 'sunglasses' : 'none';
      const beard = hairStyle !== 'ponytail' && hairStyle !== 'bun' && hairStyle !== 'wavy' && rng() < 0.22;
      const outfit = pick<OutfitStyle>(['tee', 'polo', 'blazer', 'jacket', 'hoodie', 'sweater']);

      const propRoll = rng();
      let prop: FanProp = 'none';
      if (propRoll < 0.11) prop = 'drink';
      else if (propRoll < 0.20) prop = 'phone';
      else if (propRoll < 0.27) prop = 'scarf';
      else if (propRoll < 0.32) prop = 'program';

      const cheerRoll = rng();
      let cheerStyle: CheerStyle = 'both-arms';
      if (prop === 'phone' && cheerRoll < 0.65) cheerStyle = 'photo';
      else if (prop === 'scarf' && cheerRoll < 0.72) cheerStyle = 'scarf-raise';
      else if (cheerRoll < 0.28) cheerStyle = 'both-arms';
      else if (cheerRoll < 0.56) cheerStyle = 'clap';
      else if (cheerRoll < 0.78) cheerStyle = 'one-fist';
      else if (cheerRoll < 0.90) cheerStyle = 'wave-flag';
      else cheerStyle = 'scarf-raise';

      const jitterX = side === 'left' || side === 'right' ? (rng() - 0.5) * 2.2 : (rng() - 0.5) * 4.5;
      const jitterY = (rng() - 0.5) * 2.4;
      const depthScale = row === 0 ? 0.89 + rng() * 0.06 : 0.96 + rng() * 0.07;

      return {
        a: baseX + jitterX,
        y: baseY + jitterY,
        baseX,
        baseY,
        side,
        row,
        front: row === 1,
        scale: depthScale,
        shoulderW: 0.9 + rng() * 0.2,
        turn: side === 'left' ? 0.65 : side === 'right' ? -0.65 : (rng() - 0.5) * 0.4,
        turnY: side === 'top' ? 0.25 : side === 'bottom' ? -0.22 : 0,
        turnRate: 0.045 + rng() * 0.075,
        skin,
        shade,
        hair,
        hairStyle,
        hat,
        shirt,
        shirtShade,
        outfit,
        accent,
        glasses,
        beard,
        prop,
        cheerStyle,
        excite: 0.58 + rng() * 0.56,
        breathPhase: rng() * TAU,
        breathSpeed: 1150 + rng() * 750,
        blinkPhase: rng() * 6000,
        blinkEvery: 2900 + rng() * 3800,
        actionPhase: rng() * 14000,
        flagColor,
        flagStripe,
        seed: rng() * 1000,
        neighborLean: (rng() - 0.5) * 0.55,
      };
    };

    // Draw back rows first, then front rows for natural overlap
    const rowConfigs: Array<{ y: number; side: StandSide; row: 0 | 1; offset: number }> = [
      { y: -33, side: 'top', row: 0, offset: 12 },
      { y: 472, side: 'bottom', row: 0, offset: 11 },
      { y: -9, side: 'top', row: 1, offset: 0 },
      { y: 446, side: 'bottom', row: 1, offset: 3 },
    ];

    for (const cfg of rowConfigs) {
      for (let xPos = -22 + cfg.offset; xPos <= 824; xPos += 24) {
        if (isAisle(xPos)) continue;
        // Very rare single empty seat for natural realism while keeping packed arena vibe
        if (rng() < 0.035) continue;
        this.fans.push(createFan(xPos, cfg.y, cfg.side, cfg.row));
      }
    }

    // Side wing stands: outer (back) column first, inner (front) column second
    const sideConfigs: Array<{ x: number; side: StandSide; row: 0 | 1; yOff: number }> = [
      { x: -33, side: 'left', row: 0, yOff: 14 },
      { x: 833, side: 'right', row: 0, yOff: 10 },
      { x: -17, side: 'left', row: 1, yOff: 0 },
      { x: 817, side: 'right', row: 1, yOff: 4 },
    ];
    for (const cfg of sideConfigs) {
      for (let yPos = 24 + cfg.yOff; yPos <= 402; yPos += 28) {
        if (rng() < 0.04) continue;
        this.fans.push(createFan(cfg.x, yPos, cfg.side, cfg.row));
      }
    }
  }

  private initGrain(): void {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    if (!g) return;
    for (let i = 0; i < 900; i++) {
      g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.065)' : 'rgba(0,0,0,0.11)';
      g.fillRect((Math.random() * 64) | 0, (Math.random() * 64) | 0, 1, 1);
    }
    this.grainPattern = this.ctx.createPattern(c, 'repeat');
  }

  public syncSize(): void {
    const next = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = Math.round(LOGICAL_W * next);
    const h = Math.round(LOGICAL_H * next);
    if (next === this.dpr && this.canvas.width === w && this.canvas.height === h) {
      return;
    }
    this.dpr = next;
    this.canvas.width = w;
    this.canvas.height = h;
    this.standCache = null;
  }

  public resetTrail(): void {
    this.ballTrail = [];
    this.prevBallPos = null;
  }

  public spawn(kind: 'ripple' | 'spark', ball: BallState | null): void {
    if (!ball) return;
    this.fx.push({
      kind,
      x: ball.x,
      y: ball.y - (kind === 'spark' ? ball.h * 0.7 : 0),
      t: performance.now(),
    });
  }

  public trackBall(ball: BallState | null): void {
    if (!ball) {
      this.ballTrail = [];
      this.prevBallPos = null;
      return;
    }
    const p = { x: ball.x, y: ball.y - ball.h * 0.7 };
    const d = this.prevBallPos ? Math.hypot(p.x - this.prevBallPos.x, p.y - this.prevBallPos.y) : 0;
    this.spin += d / 18;
    if (d > 3 && this.prevBallPos) {
      this.ballTrail.push(this.prevBallPos);
      if (this.ballTrail.length > 8) this.ballTrail.shift();
    } else {
      this.ballTrail.shift();
    }
    this.prevBallPos = p;
  }

  public static createHomePositions(S: MatchState, doubles: boolean): PlayerState[] {
    const s = currentServer(S);
    const r = currentReceiver(S, doubles);
    const deuce = totalPointsInGame(S) % 2 === 0;
    const yFor = (t: number, d: boolean) => ((t === 0) === d ? 270 : 150);
    const out: PlayerState[] = [];
    const count = doubles ? 4 : 2;
    for (let i = 0; i < count; i++) {
      const t = teamOf(i);
      const base = t ? 730 : 70;
      let px = base;
      let py: number;
      if (i === s || i === r) {
        py = yFor(t, deuce);
      } else {
        px = t ? 540 : 260;
        py = 420 - yFor(t, deuce);
      }
      out[i] = { x: px, y: py, a: 0, sw: 0, s: 0 };
    }
    return out;
  }

  public static clampPlayerX(team: number, px: number): number {
    return clampSide(team, px);
  }

  public render(state: CourtRenderState): void {
    this.lastState = state;
    this.syncSize();
    const x = this.ctx;
    const now = performance.now();
    this.fx = this.fx.filter((f) => now - f.t < (f.kind === 'spark' ? 320 : 280));

    const st = getStakes(state.S, state.need);

    x.setTransform(this.dpr, 0, 0, this.dpr, 40 * this.dpr, 60 * this.dpr);

    // Night-session outer stadium surround
    const apron = x.createLinearGradient(0, -60, 0, 480);
    apron.addColorStop(0, '#121922');
    apron.addColorStop(1, '#0d141b');
    x.fillStyle = apron;
    x.fillRect(-40, -60, LOGICAL_W, LOGICAL_H);

    // Rich Wimbledon-style dark emerald outer court run-off
    const outer = x.createRadialGradient(400, 210, 60, 400, 210, 480);
    outer.addColorStop(0, '#276141');
    outer.addColorStop(1, '#143826');
    x.fillStyle = outer;
    x.fillRect(0, 0, 800, 420);

    // Subtle broadcast sideline banner stripe texture
    x.fillStyle = 'rgba(0,0,0,0.16)';
    x.fillRect(0, 0, 800, 8);
    x.fillRect(0, 412, 800, 8);

    this.drawCrowd(state, now, st.drama);

    // Championship blue hard court surface
    const lit = x.createRadialGradient(400, 210, 30, 400, 210, 420);
    lit.addColorStop(0, '#3e84ba');
    lit.addColorStop(0.55, '#255d89');
    lit.addColorStop(1, '#112e47');
    x.fillStyle = lit;
    x.fillRect(60, 50, 680, 320);

    if (this.grainPattern) {
      x.fillStyle = this.grainPattern;
      x.fillRect(60, 50, 680, 320);
    }

    // Court crisp white linework
    x.strokeStyle = 'rgba(255,255,255,0.92)';
    x.lineWidth = 3;
    x.strokeRect(60, 50, 680, 320);
    x.beginPath();
    for (const y of [90, 330]) {
      x.moveTo(60, y);
      x.lineTo(740, y);
    }
    for (const px of [220, 580]) {
      x.moveTo(px, 90);
      x.lineTo(px, 330);
    }
    x.moveTo(220, 210);
    x.lineTo(580, 210);
    // Center service marks on baselines
    x.moveTo(60, 210);
    x.lineTo(72, 210);
    x.moveTo(728, 210);
    x.lineTo(740, 210);
    x.stroke();

    // Net cast shadow
    const sun = x.createLinearGradient(400, 0, 438, 0);
    sun.addColorStop(0, 'rgba(0,0,0,0.45)');
    sun.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = sun;
    x.beginPath();
    x.moveTo(400, 44);
    x.lineTo(412, 52);
    x.lineTo(438, 390);
    x.lineTo(400, 376);
    x.fill();

    // Net mesh
    x.fillStyle = 'rgba(9, 20, 26, 0.56)';
    x.beginPath();
    x.moveTo(400, 44);
    x.lineTo(400, 376);
    x.lineTo(378, 350);
    x.lineTo(378, 18);
    x.fill();

    x.lineWidth = 1;
    x.strokeStyle = 'rgba(255,255,255,0.42)';
    x.beginPath();
    for (let y = 44; y <= 376; y += 12) {
      x.moveTo(400, y);
      x.lineTo(378, y - 26);
    }
    x.moveTo(389, 31);
    x.lineTo(389, 363);
    x.stroke();

    // Top net tape
    x.lineWidth = 6;
    x.strokeStyle = '#f4f7f5';
    x.beginPath();
    x.moveTo(378, 18);
    x.lineTo(378, 350);
    x.stroke();

    // Subtle net posts
    this.oval('#dce5df', 378, 18, 4.5, 4.5);
    this.oval('#dce5df', 378, 350, 4.5, 4.5);
    this.oval('#94a3b8', 400, 44, 3.5, 3.5);
    this.oval('#94a3b8', 400, 376, 3.5, 3.5);

    // Subtle court floor target callout bar (clean, high-contrast from oche)
    if (state.S && !state.S.over) {
      const n = state.S.target;
      const drawFloorBox = (px: number, w: number, bg: string, label: string, txtColor = '#fff') => {
        x.save();
        x.shadowColor = 'rgba(0,0,0,0.45)';
        x.shadowBlur = 10;
        x.shadowOffsetY = 2;
        x.fillStyle = bg;
        x.beginPath();
        x.roundRect(px + 2, 378, w - 4, 31, 6);
        x.fill();
        x.restore();
        x.strokeStyle = 'rgba(255,255,255,0.18)';
        x.lineWidth = 1;
        x.beginPath();
        x.roundRect(px + 2, 378, w - 4, 31, 6);
        x.stroke();
        x.fillStyle = txtColor;
        x.font = '700 18px "Barlow Condensed", "Arial Narrow", system-ui, sans-serif';
        x.textAlign = 'center';
        x.fillText(label, px + w / 2, 399.5, w - 16);
      };

      if (n === null) {
        drawFloorBox(60, 680, 'rgba(7, 25, 18, 0.9)', 'SERVE — YOUR 3-DART SCORE SETS THE TARGET', '#d8f23a');
      } else {
        drawFloorBox(60, 224, 'rgba(136, 26, 32, 0.88)', n < 20 ? 'LOSE: NONE' : `LOSE: 0–${n - 20}`);
        drawFloorBox(288, 224, 'rgba(138, 86, 6, 0.9)', `RALLY: ${Math.max(0, n - 19)}–${Math.min(180, n + 19)}`);
        drawFloorBox(516, 224, 'rgba(14, 96, 54, 0.9)', n > 160 ? 'WIN: NONE' : `WIN: ${n + 20}+`);
      }
    }

    if (state.P.length) {
      this.drawRipples(now);

      if (state.mark) {
        const color = state.markKind === 'miss' ? '#ff6b6b' : '#d8f23a';
        x.strokeStyle = color;
        x.lineWidth = 3.5;
        x.beginPath();
        x.ellipse(state.mark.x, state.mark.y, 18, 9, 0, 0, TAU);
        x.stroke();
        if (state.markLabel && state.markLabel !== 'SERVE') {
          x.font = '800 12px "Barlow Condensed", system-ui, sans-serif';
          x.textAlign = 'center';
          const tw = x.measureText(state.markLabel).width + 12;
          x.fillStyle = 'rgba(7, 16, 12, 0.9)';
          x.beginPath();
          x.roundRect(state.mark.x - tw / 2, state.mark.y - 29, tw, 18, 4);
          x.fill();
          x.fillStyle = color;
          x.fillText(state.markLabel, state.mark.x, state.mark.y - 16);
        }
      }

      state.P
        .map((p, i) => ({ p, i }))
        .sort((a, b) => a.p.y - b.p.y)
        .forEach(({ p, i }) => this.drawPerson(p, i, state, now));
    }

    if (state.ball) {
      this.drawBall(state.ball);
    }

    this.drawSparks(now);
    this.drawConfetti(state.cheer);
    this.drawLights(st.drama, now);
    this.drawChair(state.said);
  }

  public redrawLast(): void {
    if (this.lastState) this.render(this.lastState);
  }

  private line(c: string, w: number, ...pts: number[]): void {
    const x = this.ctx;
    x.strokeStyle = c;
    x.lineWidth = w;
    x.lineCap = 'round';
    x.lineJoin = 'round';
    x.beginPath();
    x.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) {
      x.lineTo(pts[i], pts[i + 1]);
    }
    x.stroke();
  }

  private oval(c: string | CanvasGradient, a: number, b: number, rx: number, ry = rx, from = 0, to = TAU): void {
    const x = this.ctx;
    x.fillStyle = c;
    x.beginPath();
    x.ellipse(a, b, rx, ry, 0, from, to);
    x.fill();
  }

  private limb(c: string, ax: number, ay: number, aw: number, bx: number, by: number, bw: number): void {
    const x = this.ctx;
    const n = Math.atan2(by - ay, bx - ax) + Math.PI / 2;
    const cx = Math.cos(n);
    const cy = Math.sin(n);
    x.fillStyle = c;
    x.beginPath();
    x.moveTo(ax + cx * aw, ay + cy * aw);
    x.lineTo(bx + cx * bw, by + cy * bw);
    x.lineTo(bx - cx * bw, by - cy * bw);
    x.lineTo(ax - cx * aw, ay - cy * aw);
    x.fill();
    this.oval(c, ax, ay, aw);
    this.oval(c, bx, by, bw);
  }

  private shape(c: string | CanvasGradient, d: string): void {
    const x = this.ctx;
    x.fillStyle = c;
    x.fill(new Path2D(d));
  }

  private drawPerson(p: PlayerState, i: number, state: CourtRenderState, now: number): void {
    const x = this.ctx;
    const t = teamOf(i);
    const d = t ? -1 : 1;
    const X = p.x;
    const G = p.y + 14;
    const bob = Math.sin(now / 300 + i) * 1.2;
    const stride = (p.s || 0) * d;
    const [skin, shade] = [
      ['#eab88f', '#c4906a'],
      ['#a86b43', '#84502f'],
      ['#d9a071', '#b47c52'],
      ['#7c4a2c', '#5f361f'],
    ][i % 4];
    const hair = ['#4a2f1d', '#17110e', '#8a5a2b', '#100c0a'][i % 4];
    const kit = t ? '#f6a21c' : '#f7f9fb';
    const fold = t ? '#c87a06' : '#c3ced9';
    const shorts = t ? '#1f2933' : '#1d3557';
    const on = Boolean(state.ball && state.S && !state.S.over && state.S.turn === i);

    this.oval('rgba(0,0,0,0.34)', X, G + 1, 23, 7.5);
    if (on) {
      x.strokeStyle = `rgba(216,242,58,${0.65 + 0.25 * Math.sin(now / 180)})`;
      x.lineWidth = 2.5;
      x.beginPath();
      x.ellipse(X, G + 1, 27, 9.5, 0, 0, TAU);
      x.stroke();
    }

    x.save();
    x.translate(X, G);
    x.scale(d * 1.12, 1.12);
    for (const k of [-1, 1]) {
      const tone = k < 0 ? shade : skin;
      const hx = k * 4.5;
      const hy = -33 + bob;
      const fx = k * 10 + stride;
      const fy = -4;
      const kx = (hx + fx) / 2 + 3.5;
      const ky = -18 + bob * 0.5;
      this.limb(tone, hx, hy, 4.6, kx, ky, 2.9);
      this.limb(tone, kx, ky, 2.9, (kx + fx * 2) / 3, (ky + fy * 2) / 3, 3.5);
      this.limb(tone, (kx + fx * 2) / 3, (ky + fy * 2) / 3, 3.5, fx, fy, 1.9);
      this.limb('#f4f6f8', (kx + fx * 4) / 5, (ky + fy * 4) / 5, 2.5, fx, fy, 2.3);
      this.shape('#fff', `M${fx - 3.5} ${fy - 1}Q${fx + 2} ${fy - 3} ${fx + 8} ${fy + 1}Q${fx + 10} ${fy + 4} ${fx + 7} ${fy + 4}H${fx - 3.5}Z`);
      this.line('#64748b', 1.4, fx - 3, fy + 4, fx + 7.5, fy + 4);
      this.line(TEAM_COLORS[1], 1, fx, fy + 1, fx + 5, fy + 1.5);
    }

    x.translate(0, bob);
    this.shape(shorts, 'M-8.5 -38H8.5L11 -23L2 -22L0 -29L-2 -22L-11 -23Z');
    this.line('#e8edf2', 1, -8, -34, -9.8, -24);
    this.limb(shade, -8, -52, 3.6, -13, -42, 2.5);
    this.limb(shade, -13, -42, 2.5, -5, -36, 1.7);
    this.oval(shade, -4.5, -35.5, 2.4);
    this.limb(kit, -8, -52, 4.3, -10.5, -47, 3.4);

    const tg = x.createLinearGradient(-11, 0, 12, 0);
    tg.addColorStop(0, fold);
    tg.addColorStop(0.45, kit);
    tg.addColorStop(1, fold);
    this.shape(tg, 'M-4 -57Q-12 -56 -11.5 -50Q-9 -45 -7.5 -37Q0 -35 8 -37Q9 -46 11.5 -50Q12 -56 4 -57Q0 -54 -4 -57Z');
    this.line(fold, 1, -5, -42, -2, -39);
    this.line(fold, 1, 3, -44, 6, -41);
    this.limb(shade, 0, -58, 2.8, 0.5, -55, 3);
    this.oval(skin, 1, -65, 6.2, 7.6);
    this.oval(shade, -4, -64, 1.5, 2.2);
    this.shape(skin, 'M6 -66L8.8 -62.5L6 -61.5Z');

    if (i % 2) {
      this.shape(hair, 'M-6 -63Q-9 -75 2 -74Q9 -73 7.5 -68Q2 -70 -1 -68Q-3 -65 -3 -61Z');
      this.shape(hair, 'M-5 -68Q-14 -66 -12 -55Q-8 -59 -4 -62Z');
    } else {
      this.shape(hair, 'M-5.5 -61Q-8.5 -74 2 -73.5Q9 -73 7.3 -68Q4 -70 0 -69Q-2 -67 -2.5 -63Z');
    }

    this.line(TEAM_COLORS[t ? 0 : 1], 2, -5.5, -68, 7, -69);
    this.line(hair, 1, 2.5, -67, 5.8, -67.4);
    this.oval('#1b1b1b', 4.4, -65.3, 1);
    this.line('#8d4a3b', 1, 3.5, -60.3, 6, -60.6);

    x.translate(8, -52);
    x.rotate(0.8 - (p.a || 0) * 2.3);
    if (p.sw) {
      for (let j = 0; j < 3; j++) {
        x.strokeStyle = `rgba(255,255,255,${p.sw * (0.65 - j * 0.18)})`;
        x.lineWidth = 5 - j;
        x.beginPath();
        x.arc(0, 0, 46 - j * 6, 0.2, 1.6);
        x.stroke();
      }
    }
    this.limb(skin, 0, 0, 3.5, 8, 9, 2.4);
    this.limb(skin, 8, 9, 2.7, 18, 11, 1.7);
    this.limb(kit, 0, 0, 4.2, 3.5, 4, 3.4);
    this.line('#f8fafc', 3.6, 15, 10.6, 17, 10.9);
    this.oval(skin, 19, 11, 2.6);
    this.line('#111827', 3.4, 18, 11, 26, 13);

    x.translate(26, 13);
    x.rotate(0.24);
    this.line('#dc2626', 1.8, 0, 0, 6, -4);
    this.line('#dc2626', 1.8, 0, 0, 6, 4);
    x.save();
    x.beginPath();
    x.ellipse(14, 0, 10, 7.6, 0, 0, TAU);
    x.clip();
    x.fillStyle = 'rgba(255,255,255,0.18)';
    x.fill();
    for (let k = -9; k <= 9; k += 3) {
      this.line('rgba(255,255,255,0.6)', 0.6, 4, k, 24, k);
      this.line('rgba(255,255,255,0.6)', 0.6, 14 + k, -8, 14 + k, 8);
    }
    x.restore();
    x.strokeStyle = '#dc2626';
    x.lineWidth = 2.4;
    x.beginPath();
    x.ellipse(14, 0, 10, 7.6, 0, 0, TAU);
    x.stroke();
    x.restore();

    // Floating broadcast player nameplate above player
    const displayName = state.names[i] || `Player ${i + 1}`;
    x.font = '700 13px "Barlow Condensed", system-ui, sans-serif';
    x.textAlign = 'center';
    const w = x.measureText(displayName.toUpperCase()).width + 18;
    const Y = G - 108;
    x.beginPath();
    x.roundRect(X - w / 2, Y, w, 20, 4);
    x.fillStyle = 'rgba(7, 16, 12, 0.88)';
    x.fill();
    if (on) {
      x.strokeStyle = '#d8f23a';
      x.lineWidth = 1.8;
      x.stroke();
    } else {
      x.strokeStyle = 'rgba(255,255,255,0.16)';
      x.lineWidth = 1;
      x.stroke();
    }
    x.fillStyle = TEAM_COLORS[t];
    x.fillText(displayName.toUpperCase(), X, Y + 14.5);
  }

  private drawWavingFlag(fx: number, fy: number, w: number, h: number, color: string, stripe: string, phase: number, dir: number): void {
    const x = this.ctx;
    const steps = 4;
    const topPts: Array<[number, number]> = [];
    const botPts: Array<[number, number]> = [];
    for (let s = 0; s <= steps; s++) {
      const k = s / steps;
      const wave = Math.sin(phase - k * 4.2) * (1.8 + k * 2.8);
      const px = fx + dir * k * w;
      topPts.push([px, fy + wave]);
      botPts.push([px, fy + h + wave * 0.85]);
    }
    x.fillStyle = color;
    x.beginPath();
    x.moveTo(topPts[0][0], topPts[0][1]);
    for (let s = 1; s <= steps; s++) x.lineTo(topPts[s][0], topPts[s][1]);
    for (let s = steps; s >= 0; s--) x.lineTo(botPts[s][0], botPts[s][1]);
    x.closePath();
    x.fill();

    // Accent center stripe
    x.strokeStyle = stripe;
    x.lineWidth = 2.2;
    x.beginPath();
    for (let s = 0; s <= steps; s++) {
      const mx = (topPts[s][0] + botPts[s][0]) * 0.5;
      const my = (topPts[s][1] + botPts[s][1]) * 0.5;
      if (s === 0) x.moveTo(mx, my);
      else x.lineTo(mx, my);
    }
    x.stroke();
  }

  private drawFan(
    f: Fan,
    now: number,
    up: boolean,
    jump: number,
    turn: number,
    turnY: number,
    cheer: number | null,
    drama: boolean,
    actionPulse: number,
  ): void {
    const x = this.ctx;
    const sideDir = f.side === 'left' ? 1 : f.side === 'right' ? -1 : 0;
    const isSide = sideDir !== 0;

    // Subtle breathing and organic torso sway
    const breath = Math.sin(now / f.breathSpeed + f.breathPhase) * (drama ? 0.45 : 0.9);
    const sway = up
      ? Math.sin(cheer! * 22 + f.seed) * 1.4 * f.excite
      : Math.sin(now / (f.breathSpeed * 2.1) + f.breathPhase) * 0.65 + f.neighborLean * 0.8;

    // Lean subtly toward court during tense break/set/match points
    const dramaLean = drama && !up ? (f.side === 'top' ? 1.8 : f.side === 'bottom' ? -1.4 : sideDir * 1.4) : 0;
    const baseA = f.a + sway + (isSide ? dramaLean : 0);
    const Y = f.y - jump + breath * 0.55 + (!isSide ? dramaLean : 0);

    // Lighting factor: front row catches more court floodlight than recessed back tier
    const backDim = f.row === 0 ? 0.28 : 0.08;
    const rimAlpha = f.row === 1 ? 0.28 : 0.14;

    x.save();
    x.translate(baseA, Y);
    x.scale(f.scale, f.scale);

    // Soft cast shadow behind/below fan onto seat back
    x.fillStyle = `rgba(0,0,0,${f.row === 1 ? 0.34 : 0.44})`;
    x.beginPath();
    x.ellipse(0, 7, 13.5 * f.shoulderW, 10, 0, Math.PI, TAU);
    x.fill();

    // Cheer arms rendered behind shoulders for natural silhouette
    if (up && cheer !== null) {
      const waveT = cheer * 28 + f.seed;
      const w = Math.sin(waveT) * 3.8 * f.excite;
      if (f.cheerStyle === 'both-arms') {
        for (const k of [-1, 1]) {
          const elbowX = k * (11.5 * f.shoulderW);
          const elbowY = -4 + Math.sin(waveT + k) * 2;
          const handX = k * (10.5 * f.shoulderW) + w * (k < 0 ? 0.7 : 1);
          const handY = -16.5 - Math.abs(Math.cos(waveT * 0.7 + k)) * 3.5;
          this.line(f.shirt, 4.6, k * 7.5 * f.shoulderW, 4, elbowX, elbowY);
          this.line(f.skin, 3.1, elbowX, elbowY, handX, handY);
          this.oval(f.skin, handX, handY - 1, 2.5, 2.8);
        }
      } else if (f.cheerStyle === 'one-fist') {
        const fistK = f.seed % 2 > 1 ? 1 : -1;
        const pump = Math.sin(waveT * 1.15) * 3.8;
        this.line(f.shirt, 4.6, fistK * 7.5 * f.shoulderW, 4, fistK * 11, -5 + pump * 0.4);
        this.line(f.skin, 3.1, fistK * 11, -5 + pump * 0.4, fistK * 10 + w * 0.35, -17.5 + pump);
        this.oval(f.skin, fistK * 10 + w * 0.35, -18.5 + pump, 3, 3);
        // Other arm slightly raised
        this.line(f.shirt, 4.3, -fistK * 7.5 * f.shoulderW, 4, -fistK * 11, 2);
      } else if (f.cheerStyle === 'scarf-raise') {
        const scarfLift = -16.5 - Math.abs(Math.sin(waveT * 0.7)) * 2.8;
        const sag = Math.sin(waveT * 1.1) * 1.8;
        for (const k of [-1, 1]) {
          this.line(f.shirt, 4.4, k * 7.5 * f.shoulderW, 4, k * 12.5, -5);
          this.line(f.skin, 2.9, k * 12.5, -5, k * 14, scarfLift);
          this.oval(f.skin, k * 14, scarfLift, 2.3);
        }
        // Billowing curved team scarf between raised hands
        x.strokeStyle = f.flagColor;
        x.lineWidth = 4.6;
        x.lineCap = 'round';
        x.beginPath();
        x.moveTo(-14.5, scarfLift);
        x.quadraticCurveTo(0, scarfLift + 2.2 + sag, 14.5, scarfLift);
        x.stroke();
        x.strokeStyle = f.flagStripe;
        x.lineWidth = 1.6;
        x.setLineDash([3, 3]);
        x.beginPath();
        x.moveTo(-13, scarfLift);
        x.quadraticCurveTo(0, scarfLift + 2.2 + sag, 13, scarfLift);
        x.stroke();
        x.setLineDash([]);
      } else if (f.cheerStyle === 'wave-flag') {
        const dir = isSide ? sideDir : f.seed % 2 > 1 ? 1 : -1;
        const poleTilt = Math.sin(waveT * 0.85) * 4.2;
        const hx = dir * 10.5;
        const hy = -6;
        this.line(f.shirt, 4.4, dir * 7.5 * f.shoulderW, 4, dir * 11, -2);
        this.line(f.skin, 2.9, dir * 11, -2, hx, hy);
        this.oval(f.skin, hx, hy, 2.3);
        const topX = hx + dir * 4 + poleTilt;
        const topY = hy - 22;
        this.line('#d6dde3', 1.8, hx, hy + 2, topX, topY);
        this.drawWavingFlag(topX, topY - 1, 16, 10, f.flagColor, f.flagStripe, waveT * 1.4, dir);
      } else if (f.cheerStyle === 'photo') {
        const dir = isSide ? sideDir : 1;
        this.line(f.shirt, 4.3, dir * 7.5 * f.shoulderW, 4, dir * 11, -4);
        this.line(f.skin, 2.8, dir * 11, -4, dir * 9.5, -13.5);
        // Glowing smartphone raised overhead
        x.fillStyle = '#0f172a';
        x.fillRect(dir * 9.5 - 2.4, -18.5, 4.8, 7);
        x.fillStyle = '#e0f2fe';
        x.fillRect(dir * 9.5 - 1.7, -17.8, 3.4, 5.4);
      }
    }

    // Shoulders & torso silhouette with outfit details
    const sw = 11.8 * f.shoulderW;
    const torsoGrad = x.createLinearGradient(-sw, -2, sw, 10);
    torsoGrad.addColorStop(0, f.shirtShade);
    torsoGrad.addColorStop(0.45, f.shirt);
    torsoGrad.addColorStop(1, f.shirtShade);
    this.oval(torsoGrad, 0, 12, sw, 13.5, Math.PI, TAU);

    // Subtle floodlight rim highlight on upper shoulders
    x.strokeStyle = `rgba(225,242,255,${rimAlpha})`;
    x.lineWidth = 1.1;
    x.beginPath();
    x.ellipse(0, 12, sw - 0.5, 13, 0, Math.PI + 0.35, TAU - 0.35);
    x.stroke();

    // Outfit styling (collar, lapels, hoodie strings, scarf)
    if (f.outfit === 'blazer') {
      // Crisp shirt V & blazer lapels
      this.shape(f.accent, 'M-3.5 -0.8 L0 6.5 L3.5 -0.8 Z');
      this.line(f.shirtShade, 1.5, -4.4, -0.5, -1.2, 6.2);
      this.line(f.shirtShade, 1.5, 4.4, -0.5, 1.2, 6.2);
    } else if (f.outfit === 'polo' || f.outfit === 'jacket') {
      this.line(f.accent, 1.1, -3.5, 0, 0, 3.6, 3.5, 0);
      this.line('rgba(255,255,255,0.22)', 0.9, 0, 3.6, 0, 9);
    } else if (f.outfit === 'hoodie') {
      this.oval(f.shirtShade, 0, 0.5, 5.8, 3.2, 0, Math.PI);
      this.line('rgba(255,255,255,0.45)', 0.8, -2.2, 1.8, -2.5, 7);
      this.line('rgba(255,255,255,0.45)', 0.8, 2.2, 1.8, 2.5, 7);
    } else {
      this.line('rgba(255,255,255,0.26)', 1, -3.2, 0, 0, 2.5, 3.2, 0);
    }

    // Draped neck scarf
    if (f.prop === 'scarf') {
      x.strokeStyle = f.flagColor;
      x.lineWidth = 3.2;
      x.lineCap = 'round';
      x.beginPath();
      x.moveTo(-4.8, -0.2);
      x.quadraticCurveTo(0, 3.5, 4.8, -0.2);
      x.stroke();
      this.line(f.flagStripe, 1.2, 2.2, 1.8, 3.1, 8.2);
    }

    // Subtle idle micro-actions (sip drink, snap photo, wave program)
    if (!up && actionPulse > 0) {
      if (f.prop === 'drink') {
        const sipY = -4 - actionPulse * 2.5;
        this.line(f.skin, 2.4, 7.5, 5, 4.2, sipY + 2);
        x.fillStyle = 'rgba(248,250,252,0.88)';
        x.fillRect(1.6, sipY - 3, 4.2, 5.6);
        x.fillStyle = 'rgba(217,155,38,0.85)';
        x.fillRect(2, sipY - 0.8, 3.4, 3);
      } else if (f.prop === 'phone') {
        const phX = 5.5 + (isSide ? sideDir * 2 : 0);
        const phY = -5 - actionPulse * 4.5;
        this.line(f.skin, 2.3, 8, 5, phX, phY + 2);
        x.fillStyle = '#0f172a';
        x.fillRect(phX - 2, phY - 3.5, 4, 6.2);
        x.fillStyle = '#bae6fd';
        x.fillRect(phX - 1.3, phY - 2.8, 2.6, 4.6);
      } else if (f.prop === 'program') {
        x.save();
        x.translate(6.5, 1 - actionPulse * 2);
        x.rotate(0.25 + actionPulse * 0.3);
        x.fillStyle = '#f1f5f9';
        x.fillRect(-3, -4.5, 6, 7.5);
        x.fillStyle = '#1d4f3d';
        x.fillRect(-3, -4.5, 6, 2.2);
        x.restore();
      }
    }

    // Neck & Head with directional look
    const headShift = turn * (isSide ? 2.4 : 1.7);
    const headTiltY = turnY * 1.4 - (up ? 1.1 : 0);
    const faceX = turn * (isSide ? 4.3 : 3.4);
    const hy = -8.2 + headTiltY + breath * 0.35;

    this.line(f.shade, 4.8, 0, -1.8, headShift * 0.65, 0.8);

    // Long back hair behind head
    if (f.hairStyle === 'wavy' || f.hairStyle === 'ponytail') {
      if (f.hairStyle === 'wavy') {
        this.oval(f.hair, headShift - turn * 1.8, hy + 1.5, 7.9, 9.6);
      } else {
        this.oval(f.hair, headShift - turn * 5.2, hy + 1.2, 3.2, 5.2);
      }
    } else if (f.hairStyle === 'bun') {
      this.oval(f.hair, headShift - turn * 2.2, hy - 8.2, 3.6, 3.2);
    }

    // Head shape
    this.oval(f.skin, headShift, hy, 6.2, 7.4);
    // Volumetric head shadow on far side from court / gaze
    x.save();
    x.beginPath();
    x.ellipse(headShift, hy, 6.2, 7.4, 0, 0, TAU);
    x.clip();
    this.oval('rgba(0,0,0,0.16)', headShift - turn * 3.8 + 1.2, hy + 0.8, 4.8, 7.2);
    x.restore();

    // Ears
    if (f.hairStyle !== 'wavy' && f.hairStyle !== 'curly') {
      for (const k of [-1, 1]) {
        if (k * turn < 0.55) {
          this.oval(f.shade, headShift + k * 6.0 - turn * 1.6, hy + 0.5, 1.3, 2.0);
        }
      }
    }

    // Hair styles
    if (f.hairStyle === 'bald') {
      // Soft side hair + specular top highlight
      this.oval(f.hair, headShift - turn * 4.5, hy - 1.2, 1.8, 3.6);
      this.oval('rgba(255,255,255,0.28)', headShift + 0.8, hy - 4.6, 2.8, 1.4);
    } else if (f.hairStyle === 'curly') {
      this.oval(f.hair, headShift - turn * 0.8, hy - 4.2, 7.2, 4.8, Math.PI, TAU);
      for (let c = -2; c <= 2; c++) {
        this.oval(f.hair, headShift + c * 2.5 - turn * 0.7, hy - 5.4 + Math.abs(c) * 0.6, 2.7, 2.4);
      }
    } else if (f.hairStyle === 'buzz') {
      this.oval(f.hair, headShift - turn * 1.1, hy - 2.6, 6.3, 5.1, Math.PI, TAU);
    } else if (f.hairStyle === 'parted') {
      this.oval(f.hair, headShift - turn * 1.0, hy - 3.2, 6.9, 5.2, Math.PI, TAU);
      this.oval(f.hair, headShift - turn * 4.2, hy - 1.8, 2.7, 4.2);
      this.line(f.skin, 0.8, headShift - 2, hy - 6.8, headShift + 0.5, hy - 4.5);
    } else {
      this.oval(f.hair, headShift - turn * 1.1, hy - 3.1, 6.9, 5.1, Math.PI, TAU);
      this.oval(f.hair, headShift - turn * 4.5, hy - 1.8, 2.6, 4.3);
    }

    // Headwear (Wimbledon Panama, cap, bucket hat, visor)
    if (f.hat === 'panama') {
      this.oval('#ebe0c8', headShift, hy - 4.4, 9.6, 2.4);
      this.oval('#dfd1b2', headShift, hy - 5.2, 6.2, 4.6, Math.PI, TAU);
      this.line('#1f3d2d', 1.8, headShift - 5.8, hy - 5.1, headShift + 5.8, hy - 5.1);
    } else if (f.hat === 'cap') {
      this.oval(f.shirt, headShift, hy - 3.8, 6.7, 4.7, Math.PI, TAU);
      this.line(f.shirtShade, 2.6, headShift + faceX * 0.45, hy - 3.7, headShift + turn * 9.8, hy - 3.0);
    } else if (f.hat === 'bucket') {
      this.oval(f.accent, headShift, hy - 3.4, 8.6, 2.4);
      this.oval(f.shirt, headShift, hy - 4.3, 6.2, 4.3, Math.PI, TAU);
    } else if (f.hat === 'visor') {
      this.line(f.accent, 2.5, headShift - 5.8, hy - 4.2, headShift + 5.8, hy - 4.2);
      this.line('#e2e8f0', 2.2, headShift + faceX * 0.4, hy - 3.9, headShift + turn * 9.2, hy - 3.1);
    }

    // Eyes with natural periodic blinking + gaze tracking
    const blinkWindow = (now + f.blinkPhase) % f.blinkEvery;
    const isBlinking = !up && blinkWindow < 115;

    for (const k of [-1, 1]) {
      const eyeSpacing = isSide ? 1.7 : 2.3;
      const ex = headShift + faceX * 0.85 + k * eyeSpacing * (1 - Math.abs(turn) * 0.3);
      const ey = hy - 0.3 + turnY * 0.9;
      if (isSide && k * sideDir < -0.5) continue;

      if (f.glasses === 'sunglasses') {
        x.fillStyle = '#0c1118';
        x.beginPath();
        x.roundRect(ex - 2.1, ey - 1.5, 4.2, 3.0, 0.9);
        x.fill();
        this.line('rgba(255,255,255,0.28)', 0.7, ex - 1.2, ey - 0.9, ex + 0.5, ey - 0.9);
      } else if (isBlinking) {
        this.line(f.shade, 0.9, ex - 1.3, ey, ex + 1.3, ey);
      } else {
        this.oval('#f8fafc', ex, ey, 1.25, 0.95);
        this.oval('#14100e', ex + turn * 0.55, ey + turnY * 0.35, 0.72);
      }

      if (f.glasses === 'frames') {
        x.strokeStyle = '#1e293b';
        x.lineWidth = 0.85;
        x.beginPath();
        x.roundRect(ex - 2.0, ey - 1.6, 4.0, 3.1, 0.8);
        x.stroke();
      }
      if (f.glasses !== 'sunglasses') {
        const browLift = up ? -0.9 : drama ? 0.3 : 0;
        this.line(f.hair, 0.85, ex - 1.3, ey - 1.9 + browLift, ex + 1.3, ey - 1.85 + browLift);
      }
    }
    if (f.glasses !== 'none' && !isSide) {
      this.line('#1e293b', 0.8, headShift + faceX * 0.85 - 0.7, hy - 0.4, headShift + faceX * 0.85 + 0.7, hy - 0.4);
    }

    // Nose & optional beard
    this.line(f.shade, 1.15, headShift + faceX * 0.88, hy + 0.1, headShift + faceX * 0.88 + turn * 1.5, hy + 2.2, headShift + faceX * 0.88, hy + 2.5);
    if (f.beard) {
      this.oval(f.hair, headShift + faceX * 0.55, hy + 4.3, 4.3, 3.1, 0, Math.PI);
    }

    // Expressive mouth (cheering roar vs focused watching)
    const mouthX = headShift + faceX * 0.82;
    const mouthY = hy + 4.8 + turnY * 0.4;
    if (up) {
      const openH = 1.6 + Math.abs(Math.sin(cheer! * 26 + f.seed)) * 1.1;
      this.oval('#4c0f12', mouthX, mouthY, 1.9, openH);
    } else if (drama) {
      this.line('#7a3530', 1.0, mouthX - 1.4, mouthY + 0.2, mouthX + 1.4, mouthY + 0.2);
    } else {
      this.line('#8a3f36', 0.95, mouthX - 1.7, mouthY - 0.1, mouthX, mouthY + 0.35, mouthX + 1.7, mouthY - 0.1);
    }

    // Foreground clapping hands during cheer
    if (up && cheer !== null && f.cheerStyle === 'clap') {
      const clapOsc = Math.abs(Math.sin(cheer * 36 + f.seed));
      const gap = 1.2 + clapOsc * 4.5;
      for (const k of [-1, 1]) {
        this.line(f.skin, 2.5, k * 8.5, 4.5, k * gap, -1.8);
        this.oval(f.skin, k * gap, -2.2, 2.1, 2.4);
      }
      if (clapOsc < 0.22) {
        this.oval('rgba(255,255,255,0.45)', 0, -2.2, 3.4, 2.6);
      }
    }

    // Subtle atmospheric night-session dimming on back row
    if (backDim > 0.1) {
      x.fillStyle = `rgba(9, 15, 22, ${backDim})`;
      x.beginPath();
      x.ellipse(0, 1, sw + 1, 17, 0, 0, TAU);
      x.fill();
    }

    x.restore();
  }

  private drawStands(ctx: CanvasRenderingContext2D): void {
    // Deep stadium bowl base ONLY in the stand margins (leave 0..800, 0..420 court run-off transparent)
    ctx.fillStyle = '#0c1218';
    ctx.fillRect(-40, -60, LOGICAL_W, 60);
    ctx.fillRect(-40, 420, LOGICAL_W, 60);
    ctx.fillRect(-40, 0, 40, 420);
    ctx.fillRect(800, 0, 40, 420);

    // Horizontal tiered concrete risers (top and bottom stands)
    const tiers: Array<{ y: number; h: number; bg: string; lip: string; lipY: number }> = [
      { y: -60, h: 31, bg: '#131d27', lip: 'rgba(255,255,255,0.08)', lipY: -30 },
      { y: -29, h: 30, bg: '#192633', lip: 'rgba(255,255,255,0.11)', lipY: -29 },
      { y: 420, h: 31, bg: '#182430', lip: 'rgba(255,255,255,0.10)', lipY: 420 },
      { y: 451, h: 30, bg: '#121b24', lip: 'rgba(255,255,255,0.07)', lipY: 451 },
    ];
    for (const t of tiers) {
      ctx.fillStyle = t.bg;
      ctx.fillRect(-40, t.y, 880, t.h);
      ctx.fillStyle = t.lip;
      ctx.fillRect(-40, t.lipY, 880, 1.5);
    }

    // Tier riser drop shadows for 3D stepped depth
    const topShadow = ctx.createLinearGradient(0, -29, 0, -17);
    topShadow.addColorStop(0, 'rgba(0,0,0,0.45)');
    topShadow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topShadow;
    ctx.fillRect(-40, -29, 880, 12);

    const botShadow = ctx.createLinearGradient(0, 451, 0, 463);
    botShadow.addColorStop(0, 'rgba(0,0,0,0.45)');
    botShadow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = botShadow;
    ctx.fillRect(-40, 451, 880, 12);

    // Side wing tiered risers
    ctx.fillStyle = '#121a22';
    ctx.fillRect(-40, 0, 40, 420);
    ctx.fillRect(800, 0, 40, 420);
    ctx.fillStyle = '#182430';
    ctx.fillRect(-24, 0, 24, 420);
    ctx.fillRect(800, 0, 24, 420);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(-24, 0, 1.5, 420);
    ctx.fillRect(823, 0, 1.5, 420);

    // Individual dark-emerald stadium seat backs behind spectator positions
    const drawSeat = (sx: number, sy: number, w: number, h: number) => {
      ctx.fillStyle = '#162d26';
      ctx.beginPath();
      ctx.roundRect(sx - w / 2, sy - h / 2, w, h, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(sx - w / 2 + 2, sy - h / 2 + 1, w - 4, 1.4);
    };

    for (const f of this.fans) {
      if (f.side === 'top' || f.side === 'bottom') {
        drawSeat(f.baseX, f.baseY - (f.side === 'top' ? 6 : 6), 19, 14);
      } else {
        drawSeat(f.baseX + (f.side === 'left' ? -5 : 5), f.baseY - 4, 14, 18);
      }
    }

    // Two architectural concrete aisle stairways with subtle amber step LEDs
    for (const aisleX of [168, 632]) {
      // Top stand aisle
      ctx.fillStyle = '#202b36';
      ctx.fillRect(aisleX - 14, -60, 28, 61);
      for (let sy = -54; sy < -2; sy += 9) {
        ctx.fillStyle = '#151e27';
        ctx.fillRect(aisleX - 14, sy, 28, 3);
        ctx.fillStyle = 'rgba(245,185,53,0.48)';
        ctx.fillRect(aisleX - 12, sy + 2.5, 3, 2);
        ctx.fillRect(aisleX + 9, sy + 2.5, 3, 2);
      }
      // Subtle aisle handrail
      ctx.strokeStyle = 'rgba(203,213,225,0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(aisleX, -58);
      ctx.lineTo(aisleX, -2);
      ctx.stroke();

      // Bottom stand aisle
      ctx.fillStyle = '#202b36';
      ctx.fillRect(aisleX - 14, 420, 28, 60);
      for (let sy = 426; sy < 478; sy += 9) {
        ctx.fillStyle = '#151e27';
        ctx.fillRect(aisleX - 14, sy, 28, 3);
        ctx.fillStyle = 'rgba(245,185,53,0.48)';
        ctx.fillRect(aisleX - 12, sy + 2.5, 3, 2);
        ctx.fillRect(aisleX + 9, sy + 2.5, 3, 2);
      }
      ctx.strokeStyle = 'rgba(203,213,225,0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(aisleX, 422);
      ctx.lineTo(aisleX, 478);
      ctx.stroke();
    }

    // Soft dark vignette over upper & lower back canopy edges
    const topCanopy = ctx.createLinearGradient(0, -60, 0, -24);
    topCanopy.addColorStop(0, 'rgba(6, 10, 15, 0.52)');
    topCanopy.addColorStop(1, 'rgba(6, 10, 15, 0)');
    ctx.fillStyle = topCanopy;
    ctx.fillRect(-40, -60, 880, 36);

    const botCanopy = ctx.createLinearGradient(0, 480, 0, 444);
    botCanopy.addColorStop(0, 'rgba(6, 10, 15, 0.55)');
    botCanopy.addColorStop(1, 'rgba(6, 10, 15, 0)');
    ctx.fillStyle = botCanopy;
    ctx.fillRect(-40, 444, 880, 36);
  }

  private drawRails(): void {
    const x = this.ctx;

    // Classic dark-emerald perimeter fascia walls
    x.fillStyle = '#0c2319';
    x.fillRect(-4, -2, 808, 5);
    x.fillRect(-4, 417, 808, 5);

    // Metallic handrails + soft highlight
    this.line('#7d8fa1', 2.6, -4, 0.5, 804, 0.5);
    this.line('#cbd5e1', 0.9, -4, -0.3, 804, -0.3);
    this.line('#7d8fa1', 2.6, -4, 419.5, 804, 419.5);
    this.line('#cbd5e1', 0.9, -4, 418.7, 804, 418.7);

    // Side wing barriers
    this.line('#64748b', 2.2, 0.5, 0, 0.5, 420);
    this.line('#64748b', 2.2, 799.5, 0, 799.5, 420);

    // Stanchion posts along top & bottom rails
    x.fillStyle = '#94a3b8';
    for (let px = 40; px <= 760; px += 80) {
      x.fillRect(px - 1.5, -2, 3, 5.5);
      x.fillRect(px - 1.5, 416.5, 3, 5.5);
    }

    // Soft cast shadow onto outer court emerald run-off
    for (const [Y, dir] of [
      [3, 1],
      [417, -1],
    ] as const) {
      const g = x.createLinearGradient(0, Y, 0, Y + dir * 13);
      g.addColorStop(0, 'rgba(0,0,0,0.42)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g;
      x.fillRect(-4, dir > 0 ? Y : Y - 13, 808, 13);
    }
  }

  private drawCrowdFlashes(now: number, up: boolean, drama: boolean): void {
    const x = this.ctx;
    // Spawn subtle night-session camera flash pops from fans holding phones
    if (now >= this.nextFlashAt && this.fans.length) {
      const phoneFans = this.fans.filter((f) => f.prop === 'phone');
      const pool = phoneFans.length ? phoneFans : this.fans;
      const pick = pool[(Math.random() * pool.length) | 0];
      this.flashes.push({
        x: pick.a + (Math.random() - 0.5) * 6,
        y: pick.y - 11 + (Math.random() - 0.5) * 4,
        t: now,
        dur: 170 + Math.random() * 90,
        size: up ? 14 + Math.random() * 8 : 9 + Math.random() * 5,
      });
      const baseGap = up ? 140 : drama ? 480 : 1900;
      this.nextFlashAt = now + baseGap + Math.random() * baseGap * 1.4;
    }

    this.flashes = this.flashes.filter((fl) => now - fl.t < fl.dur);
    for (const fl of this.flashes) {
      const p = (now - fl.t) / fl.dur;
      const alpha = Math.sin(p * Math.PI);
      const r = fl.size * (0.65 + p * 0.6);
      const g = x.createRadialGradient(fl.x, fl.y, 0.5, fl.x, fl.y, r);
      g.addColorStop(0, `rgba(255,255,255,${alpha * 0.95})`);
      g.addColorStop(0.28, `rgba(220,242,255,${alpha * 0.55})`);
      g.addColorStop(1, 'rgba(220,242,255,0)');
      x.fillStyle = g;
      x.beginPath();
      x.arc(fl.x, fl.y, r, 0, TAU);
      x.fill();

      // Tiny crisp lens cross-star
      x.strokeStyle = `rgba(255,255,255,${alpha * 0.8})`;
      x.lineWidth = 1;
      const star = r * 0.72;
      x.beginPath();
      x.moveTo(fl.x - star, fl.y);
      x.lineTo(fl.x + star, fl.y);
      x.moveTo(fl.x, fl.y - star);
      x.lineTo(fl.x, fl.y + star);
      x.stroke();
    }
  }

  private drawCrowd(state: CourtRenderState, now: number, drama = false): void {
    const x = this.ctx;
    const held: Array<{ x: number; y: number; text: string; tilt: number; bottom: boolean }> = [];
    const up = state.cheer !== null;
    const cheer = state.cheer ?? 0;

    // Always draw from cached tiered stands for crisp 60fps performance
    if (!this.standCache) {
      this.standCache = document.createElement('canvas');
      this.standCache.width = Math.round(LOGICAL_W * this.dpr);
      this.standCache.height = Math.round(LOGICAL_H * this.dpr);
      const sc = this.standCache.getContext('2d');
      if (sc) {
        sc.setTransform(this.dpr, 0, 0, this.dpr, 40 * this.dpr, 60 * this.dpr);
        this.drawStands(sc);
      }
    }
    x.drawImage(this.standCache, -40, -60, LOGICAL_W, LOGICAL_H);

    // Smooth stand-up attack and settle decay across the cheer window
    const env = up ? Math.min(1, cheer * 5.2) * Math.min(1, (1 - cheer) * 3.8 + 0.25) : 0;

    let signCount = 0;
    this.fans.forEach((f, i) => {
      // Natural gaze tracking of the ball (with side-stand inward angle)
      let wantX: number;
      let wantY: number;
      if (f.side === 'left') {
        wantX = 0.78;
        wantY = state.ball ? Math.max(-0.6, Math.min(0.6, (state.ball.y - f.y) / 170)) : Math.sin(now / 2100 + f.seed) * 0.22;
      } else if (f.side === 'right') {
        wantX = -0.78;
        wantY = state.ball ? Math.max(-0.6, Math.min(0.6, (state.ball.y - f.y) / 170)) : Math.sin(now / 2100 + f.seed) * 0.22;
      } else {
        wantX = state.ball
          ? Math.max(-1, Math.min(1, (state.ball.x - f.a) / 210))
          : Math.sin(now / 2300 + f.seed * 0.7) * 0.55;
        const baseYLook = f.side === 'top' ? 0.28 : -0.24;
        wantY = state.ball
          ? Math.max(-0.55, Math.min(0.55, baseYLook + (state.ball.y - 210) / 560))
          : baseYLook;
      }
      f.turn += (wantX - f.turn) * f.turnRate;
      f.turnY += (wantY - f.turnY) * f.turnRate;

      // Occasional independent idle micro-action (sip drink / take photo / raise program)
      let actionPulse = 0;
      if (!up && f.prop !== 'none' && f.prop !== 'scarf') {
        const cycle = (now + f.actionPhase) % 13500;
        if (cycle < 1800) {
          actionPulse = Math.sin((cycle / 1800) * Math.PI);
        }
      }

      let jump = 0;
      let isCheering = false;
      if (up) {
        // Staggered outward wave from court center (front row erupts fractionally sooner)
        const distFromCenter = Math.abs(f.a - 400) / 440;
        const rowDelay = f.row === 1 ? 0 : 0.055;
        const waveDelay = distFromCenter * 0.1 + rowDelay;
        const localCheer = Math.max(0, cheer - waveDelay);
        if (localCheer > 0) {
          isCheering = true;
          const bounce = Math.abs(Math.sin(localCheer * 18.5 + f.seed * 0.6));
          jump = (2.5 + bounce * 8.5) * f.excite * env;
        }
      } else if (i % 11 === 4 && !drama) {
        // Rare subtle spontaneous fidget / shift
        const shift = Math.sin(now / 1100 + f.seed);
        jump = shift > 0.86 ? (shift - 0.86) * 18 : 0;
      }

      this.drawFan(f, now, isCheering, jump, f.turn, f.turnY, isCheering ? cheer : null, drama, actionPulse);

      if (isCheering && f.front && (f.side === 'top' || f.side === 'bottom') && signCount < 4 && i % 9 === 2 && state.signs.length) {
        held.push({
          x: f.a,
          y: f.y - jump - (f.side === 'top' ? 27 : 26),
          text: state.signs[signCount % state.signs.length],
          tilt: Math.sin(cheer * 16 + f.seed) * 0.09,
          bottom: f.side === 'bottom',
        });
        signCount++;
      }
    });

    this.drawRails();
    this.drawCrowdFlashes(now, up, drama);

    // Held championship signs bobbing above cheering fans
    if (held.length) {
      x.font = '800 13px "Barlow Condensed", system-ui, sans-serif';
      x.textAlign = 'center';
      for (const s of held) {
        const w = x.measureText(s.text).width + 14;
        const px = Math.max(-36 + w / 2, Math.min(836 - w / 2, s.x));
        // Keep bottom-stand signs cleanly below the floor target readout bar (y <= 409)
        const py = s.bottom ? Math.max(422, s.y) : Math.max(-50, s.y);
        x.save();
        x.translate(px, py);
        x.rotate(s.tilt);
        this.line('#7a5330', 3, 0, 2, 0, 24);
        x.shadowColor = 'rgba(0,0,0,0.45)';
        x.shadowBlur = 8;
        x.fillStyle = '#f8faf8';
        x.beginPath();
        x.roundRect(-w / 2, -10, w, 20, 3);
        x.fill();
        x.shadowBlur = 0;
        x.strokeStyle = '#991b1b';
        x.lineWidth = 2;
        x.stroke();
        x.fillStyle = '#8b1414';
        x.fillText(s.text, 0, 4.5);
        x.restore();
      }
    }
  }

  private drawChair(said: string): void {
    const x = this.ctx;
    this.line('#cbd5e1', 4, 376, 44, 384, 4);
    this.line('#cbd5e1', 4, 412, 44, 404, 4);
    this.line('#cbd5e1', 2, 379, 28, 409, 28);
    x.fillStyle = '#14532d';
    x.fillRect(380, 0, 28, 7);
    x.fillStyle = '#1e3a8a';
    x.fillRect(385, -20, 18, 21);
    this.oval('#e0ac69', 394, -28, 8);
    this.oval('#666', 394, -31, 8, 6, Math.PI, TAU);
    this.oval('#111', 391, -28, 1.2);
    this.oval('#111', 397, -28, 1.2);
    this.line('#111', 2, 386, -22, 391, -24);

    if (!said) return;
    x.font = '700 15px "Barlow Condensed", system-ui, sans-serif';
    x.textAlign = 'left';
    const rows = [''];
    for (const w of said.split(' ')) {
      const i = rows.length - 1;
      const cand = `${rows[i]} ${w}`.trim();
      if (x.measureText(cand).width > 340 && rows[i]) {
        rows.push(w);
      } else {
        rows[i] = cand;
      }
    }
    const wd = Math.max(...rows.map((r) => x.measureText(r).width)) + 20;
    const h = rows.length * 18 + 10;
    x.save();
    x.fillStyle = '#f8faf9';
    x.shadowColor = 'rgba(0,0,0,0.4)';
    x.shadowBlur = 12;
    x.beginPath();
    x.roundRect(416, -56, wd, h, 6);
    x.fill();
    x.beginPath();
    x.moveTo(416, -40);
    x.lineTo(404, -26);
    x.lineTo(416, -30);
    x.fill();
    x.restore();
    x.fillStyle = '#0a1d15';
    rows.forEach((r, i) => x.fillText(r, 426, -38 + i * 18));
  }

  private drawBall(ball: BallState): void {
    const x = this.ctx;
    const h = ball.h;
    const r = 9 + h / 14 + (ball.apex ? 2.5 : 0);
    const Y = ball.y - h * 0.7;

    this.oval(`rgba(0,0,0,${Math.max(0.15, 0.55 - h / 300)})`, ball.x, ball.y, Math.max(3, 8 - h / 25));
    this.ballTrail.forEach((p, i) => {
      const k = (i + 1) / (this.ballTrail.length + 1);
      this.oval(`rgba(216,242,58,${k * 0.45})`, p.x, p.y, r * (0.35 + 0.6 * k));
    });

    const g = x.createRadialGradient(ball.x - r * 0.4, Y - r * 0.4, 1, ball.x, Y, r);
    g.addColorStop(0, '#fbffd0');
    g.addColorStop(0.45, '#d8f23a');
    g.addColorStop(1, '#6f9412');
    this.oval(g, ball.x, Y, r);

    x.save();
    x.translate(ball.x, Y);
    x.rotate(this.spin);
    x.beginPath();
    x.arc(0, 0, r, 0, TAU);
    x.clip();
    x.strokeStyle = '#fff';
    x.lineWidth = 1.6;
    for (const k of [-1, 1]) {
      x.beginPath();
      x.arc(k * r * 1.25, 0, r * 0.95, 0, TAU);
      x.stroke();
    }
    x.restore();
  }

  private drawRipples(now: number): void {
    const x = this.ctx;
    for (const f of this.fx) {
      if (f.kind === 'ripple') {
        const k = Math.max(0, Math.min(1, (now - f.t) / 280));
        x.lineWidth = 4 * (1 - k) + 1;
        x.strokeStyle = `rgba(216,242,58,${1 - k})`;
        x.beginPath();
        x.ellipse(f.x, f.y, 6 + 34 * k, 3 + 17 * k, 0, 0, TAU);
        x.stroke();
      }
    }
  }

  private drawSparks(now: number): void {
    for (const f of this.fx) {
      if (f.kind === 'spark') {
        const k = Math.max(0, Math.min(1, (now - f.t) / 320));
        for (let i = 0; i < 8; i++) {
          const a = i * 0.785 + f.x;
          const d = 8 + 30 * k;
          this.oval(`rgba(255,221,60,${1 - k})`, f.x + Math.cos(a) * d, f.y + Math.sin(a) * d, 3.5 * (1 - k) + 0.5);
        }
      }
    }
  }

  private drawConfetti(cheer: number | null): void {
    if (cheer === null) return;
    const x = this.ctx;
    const colors = ['#f5b935', '#e63946', '#4cc9f0', '#d8f23a', '#f8faf9'];
    for (let i = 0; i < 90; i++) {
      x.fillStyle = colors[i % 5];
      x.fillRect(
        ((i * 137) % 880) - 40 + Math.sin(cheer * 12 + i) * 12,
        -60 + (((i * 71) % 300) + cheer * 520) % 540,
        5,
        8
      );
    }
  }

  private drawLights(drama: boolean, now: number): void {
    const x = this.ctx;
    if (!this.glowGradients) {
      this.glowGradients = [
        [-40, -60, 0.08, 460],
        [840, -60, 0.08, 460],
      ].map(([a, b, o, r]) => {
        const g = x.createRadialGradient(a, b, 0, a, b, r);
        g.addColorStop(0, `rgba(255,255,230,${o})`);
        g.addColorStop(0.35, `rgba(255,255,230,${o / 2})`);
        g.addColorStop(1, 'rgba(255,255,230,0)');
        return g;
      });
    }
    const v = x.createRadialGradient(400, 210, 300, 400, 210, 540);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.34)');
    for (const g of [v, ...this.glowGradients]) {
      x.fillStyle = g;
      x.fillRect(-40, -60, LOGICAL_W, LOGICAL_H);
    }
    if (drama) {
      const pulse = 0.07 + 0.05 * Math.sin(now / 260);
      const rim = x.createRadialGradient(400, 210, 270, 400, 210, 530);
      rim.addColorStop(0, 'rgba(245,185,53,0)');
      rim.addColorStop(1, `rgba(245,185,53,${pulse})`);
      x.fillStyle = rim;
      x.fillRect(-40, -60, LOGICAL_W, LOGICAL_H);
    }
  }
}
