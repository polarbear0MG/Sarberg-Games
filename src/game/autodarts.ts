import { createDartHit } from './darts';
import type { DartHit } from './types';

export type AutodartsMode = 'local' | 'websocket';
export type AutodartsSubmitTrigger = 'third-dart' | 'takeout';
export type AutodartsConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface AutodartsConfig {
  mode: AutodartsMode;
  /** Local Board Manager URL (legacy v0.x or local HTTP proxy), e.g. http://192.168.1.50:3180 */
  localUrl: string;
  /** WebSocket endpoint for v2+ relay / companion bridge, e.g. wss://localhost:8765/events */
  wsUrl: string;
  /** Optional Autodarts Board UUID to filter or subscribe to on WS bridges */
  boardId: string;
  /** Whether to automatically submit the 3-dart visit into Darts Tennis */
  autoSubmit: boolean;
  /** Submit when 3rd dart lands or once player pulls darts (Takeout finished) */
  submitTrigger: AutodartsSubmitTrigger;
  /** Poll interval (ms) for local /api/state fallback */
  pollIntervalMs: number;
}

export interface AutodartsSnapshot {
  boardStatus: string; // e.g. 'Throw', 'Takeout', 'Takeout started', 'Takeout finished', 'Stopped', 'Calibration finished'
  trafficLight: string;
  numThrows: number;
  darts: DartHit[];
  rawTimestamp: number;
}

export interface AutodartsEventLog {
  id: string;
  time: number;
  summary: string;
  status?: string;
}

const STORAGE_KEY = 'darts_tennis_autodarts_cfg_v1';

export const DEFAULT_AUTODARTS_CONFIG: AutodartsConfig = {
  mode: 'local',
  localUrl: 'http://localhost:3180',
  wsUrl: 'ws://localhost:8765/events',
  boardId: '',
  autoSubmit: true,
  submitTrigger: 'third-dart',
  pollIntervalMs: 750,
};

export function loadAutodartsConfig(): AutodartsConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AUTODARTS_CONFIG };
    const parsed = JSON.parse(raw) as Partial<AutodartsConfig>;
    return {
      ...DEFAULT_AUTODARTS_CONFIG,
      ...parsed,
      pollIntervalMs: Math.max(300, Math.min(5000, Number(parsed.pollIntervalMs) || 750)),
    };
  } catch {
    return { ...DEFAULT_AUTODARTS_CONFIG };
  }
}

export function saveAutodartsConfig(cfg: AutodartsConfig): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
}

/**
 * Strips trailing slashes and validates HTTP(S) or WS(S) URL.
 */
export function normalizeUrl(raw: string, allowedProtocols: string[]): string | null {
  try {
    const u = new URL(raw.trim());
    if (!allowedProtocols.includes(u.protocol)) return null;
    return u.toString().replace(/\/+$/, '');
  } catch {
    return null;
  }
}

function inferRing(
  sector: number,
  multiplier: number,
  bed?: string
): DartHit['ring'] {
  if (multiplier <= 0 || sector <= 0) return 'miss';
  if (sector === 25 || bed === 'Bull' || bed === 'SingleBull' || bed === 'DoubleBull') {
    if (multiplier >= 2 || bed === 'Bull' || bed === 'DoubleBull' || sector === 50) {
      return 'bull';
    }
    return 'outer-bull';
  }
  if (multiplier === 3) return 'treble';
  if (multiplier === 2) return 'double';
  if (bed && bed.toLowerCase().includes('inner')) return 'single-inner';
  return 'single-outer';
}

/**
 * Converts an Autodarts throw object (supports both v0.x object segment format
 * and flat numeric segment/multiplier format) into a Darts Tennis DartHit.
 */
export function parseAutodartsThrow(raw: unknown): DartHit | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  let sector = 0;
  let multiplier = 0;
  let bed: string | undefined;
  let labelOverride: string | undefined;

  const seg = obj.segment;
  if (seg && typeof seg === 'object') {
    const sObj = seg as Record<string, unknown>;
    sector = Number(sObj.number ?? sObj.segment ?? 0);
    multiplier = Number(sObj.multiplier ?? 1);
    bed = typeof sObj.bed === 'string' ? sObj.bed : undefined;
    if (typeof sObj.name === 'string' && sObj.name.trim()) {
      labelOverride = sObj.name.trim();
    }
  } else if (typeof seg === 'number' || typeof seg === 'string') {
    sector = Number(seg);
    multiplier = Number(obj.multiplier ?? (sector > 0 ? 1 : 0));
  } else if (typeof obj.number === 'number') {
    sector = obj.number;
    multiplier = Number(obj.multiplier ?? (sector > 0 ? 1 : 0));
  }

  // Handle inner bull encoded as sector 50
  if (sector === 50) {
    sector = 25;
    multiplier = 2;
  }

  if (obj.isMiss === true || obj.miss === true) {
    return createDartHit(0, 'miss', true);
  }
  if (obj.isBullseye === true) {
    return createDartHit(50, 'bull', true);
  }

  const ring = inferRing(sector, multiplier, bed);
  const hit = createDartHit(ring === 'bull' ? 50 : ring === 'outer-bull' ? 25 : sector, ring, true);

  // Use real Autodarts cartesian coordinates if normalized inside [-1..1]
  if (obj.coords && typeof obj.coords === 'object') {
    const c = obj.coords as Record<string, unknown>;
    const cx = Number(c.x);
    const cy = Number(c.y);
    if (Number.isFinite(cx) && Number.isFinite(cy) && Math.abs(cx) <= 1.25 && Math.abs(cy) <= 1.25) {
      // Autodarts uses +Y up; SVG uses +Y down
      hit.x = Math.max(-0.98, Math.min(0.98, cx));
      hit.y = Math.max(-0.98, Math.min(0.98, -cy));
    }
  }

  if (labelOverride) {
    const upper = labelOverride.toUpperCase();
    if (upper === 'DBULL' || upper === 'BULL' || upper === 'B50') hit.label = 'Bull';
    else if (upper === 'SBULL' || upper === '25' || upper === 'S25') hit.label = '25';
    else if (upper === 'MISS' || upper === 'M' || upper === '0') hit.label = 'Miss';
    else hit.label = labelOverride;
  }

  return hit;
}

/**
 * Parses an Autodarts /api/state or WebSocket event payload into a normalized snapshot.
 */
export function parseAutodartsPayload(payload: unknown): AutodartsSnapshot | null {
  if (!payload || typeof payload !== 'object') return null;
  const p = payload as Record<string, unknown>;

  // Unwrap nested event envelope { type, data } if present
  const body =
    p.data && typeof p.data === 'object' ? (p.data as Record<string, unknown>) : p;

  const statusObj =
    body.status && typeof body.status === 'object'
      ? (body.status as Record<string, unknown>)
      : null;

  const boardStatus =
    typeof statusObj?.boardStatus === 'string'
      ? statusObj.boardStatus
      : typeof body.status === 'string'
        ? body.status
        : typeof body.state === 'string'
          ? body.state
          : typeof p.event === 'string'
            ? p.event
            : 'Throw';

  const trafficLight =
    typeof statusObj?.trafficLightState === 'string'
      ? statusObj.trafficLightState
      : '';

  const rawThrows = Array.isArray(body.throws)
    ? body.throws
    : body.throw
      ? [body.throw]
      : [];

  const darts: DartHit[] = [];
  for (const t of rawThrows.slice(0, 3)) {
    const parsed = parseAutodartsThrow(t);
    if (parsed) darts.push(parsed);
  }

  const numThrows =
    typeof body.numThrows === 'number' ? body.numThrows : darts.length;

  return {
    boardStatus,
    trafficLight,
    numThrows,
    darts,
    rawTimestamp: Date.now(),
  };
}

export interface AutodartsClientCallbacks {
  onStatus: (status: AutodartsConnectionStatus, detail: string) => void;
  onSnapshot: (snap: AutodartsSnapshot) => void;
  onLog: (entry: AutodartsEventLog) => void;
}

export class AutodartsClient {
  private cfg: AutodartsConfig;
  private cb: AutodartsClientCallbacks;
  private es: EventSource | null = null;
  private ws: WebSocket | null = null;
  private pollTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private active = false;
  private lastSignature = '';

  constructor(cfg: AutodartsConfig, cb: AutodartsClientCallbacks) {
    this.cfg = cfg;
    this.cb = cb;
  }

  public updateConfig(cfg: AutodartsConfig): void {
    const wasActive = this.active;
    this.disconnect();
    this.cfg = cfg;
    if (wasActive) {
      this.connect();
    }
  }

  public connect(): void {
    this.disconnect();
    this.active = true;
    this.lastSignature = '';

    if (this.cfg.mode === 'websocket') {
      this.connectWebSocket();
    } else {
      this.connectLocal();
    }
  }

  public disconnect(): void {
    this.active = false;
    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.es) {
      this.es.close();
      this.es = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.cb.onStatus('disconnected', 'Not connected');
  }

  public async resetBoard(): Promise<{ ok: boolean; message: string }> {
    const base = normalizeUrl(this.cfg.localUrl, ['http:', 'https:']);
    if (!base) {
      return { ok: false, message: 'Invalid local Board Manager URL.' };
    }
    try {
      const res = await fetch(`${base}/api/reset`, { method: 'POST' });
      if (!res.ok) {
        return { ok: false, message: `Reset returned HTTP ${res.status}` };
      }
      this.logEvent('Sent board reset command', 'Reset');
      return { ok: true, message: 'Board reset sent.' };
    } catch {
      return { ok: false, message: 'Could not reach local board URL.' };
    }
  }

  private logEvent(summary: string, status?: string): void {
    this.cb.onLog({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      time: Date.now(),
      summary,
      status,
    });
  }

  private emitIfChanged(snap: AutodartsSnapshot): void {
    const sig = `${snap.boardStatus}|${snap.numThrows}|${snap.darts.map((d) => `${d.label}:${d.value}`).join(',')}`;
    if (sig === this.lastSignature) return;
    this.lastSignature = sig;
    this.logEvent(
      snap.darts.length
        ? `${snap.boardStatus} · ${snap.darts.map((d) => d.label).join(' ')}`
        : `Board state: ${snap.boardStatus}`,
      snap.boardStatus
    );
    this.cb.onSnapshot(snap);
  }

  private connectLocal(): void {
    const base = normalizeUrl(this.cfg.localUrl, ['http:', 'https:']);
    if (!base) {
      this.cb.onStatus('error', 'Enter a valid http:// or https:// board URL.');
      return;
    }

    const mixedContentBlocked =
      window.location.protocol === 'https:' && base.startsWith('http://');
    this.cb.onStatus('connecting', `Connecting to ${base}…`);

    const pollOnce = async () => {
      if (!this.active) return;
      try {
        const res = await fetch(`${base}/api/state`, { cache: 'no-store' });
        if (!res.ok) {
          this.cb.onStatus('error', `HTTP ${res.status} from ${base}/api/state`);
          return;
        }
        const json: unknown = await res.json();
        this.cb.onStatus('connected', `Local board connected (${base})`);
        const snap = parseAutodartsPayload(json);
        if (snap) this.emitIfChanged(snap);
      } catch {
        this.cb.onStatus(
          'error',
          mixedContentBlocked
            ? 'Browser blocked http:// board from this https:// page. Use an https:// / wss:// proxy or open the app locally over http://.'
            : `Cannot reach ${base}/api/state. Verify Autodarts is running & CORS is enabled.`
        );
      }
    };

    void pollOnce();

    // Try SSE /api/events for instant dart delivery; polling runs as backup
    try {
      const es = new EventSource(`${base}/api/events`);
      es.onopen = () => {
        if (!this.active) return;
        this.cb.onStatus('connected', `Live SSE stream (${base})`);
        this.logEvent('SSE stream connected', 'Connected');
      };
      es.onmessage = (ev) => {
        if (!this.active) return;
        try {
          const data: unknown = JSON.parse(ev.data);
          const snap = parseAutodartsPayload(data);
          if (snap) this.emitIfChanged(snap);
        } catch {
          // ignore malformed SSE heartbeat
        }
      };
      es.onerror = () => {
        // Keep silent; HTTP poll fallback remains active
        es.close();
        if (this.es === es) this.es = null;
      };
      this.es = es;
    } catch {
      // SSE unavailable; polling handles state
    }

    this.pollTimer = window.setInterval(() => {
      void pollOnce();
    }, this.cfg.pollIntervalMs);
  }

  private connectWebSocket(): void {
    const wsUrl = normalizeUrl(this.cfg.wsUrl, ['ws:', 'wss:']);
    if (!wsUrl) {
      this.cb.onStatus('error', 'Enter a valid ws:// or wss:// WebSocket URL.');
      return;
    }

    const mixedContentBlocked =
      window.location.protocol === 'https:' && wsUrl.startsWith('ws://');
    this.cb.onStatus('connecting', `Connecting to ${wsUrl}…`);

    try {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      ws.onopen = () => {
        if (!this.active) return;
        this.cb.onStatus('connected', `WebSocket live (${wsUrl})`);
        this.logEvent('WebSocket connected', 'Connected');
        if (this.cfg.boardId.trim()) {
          // Standard subscription envelope understood by Autodarts-compatible WS relays
          ws.send(
            JSON.stringify({
              type: 'subscribe',
              channel: 'autodarts.boards',
              topic: `${this.cfg.boardId.trim()}.state`,
              boardId: this.cfg.boardId.trim(),
            })
          );
        }
      };

      ws.onmessage = (ev) => {
        if (!this.active) return;
        try {
          const data: unknown = JSON.parse(String(ev.data));
          const snap = parseAutodartsPayload(data);
          if (snap) this.emitIfChanged(snap);
        } catch {
          // ignore non-JSON ping
        }
      };

      ws.onerror = () => {
        if (!this.active) return;
        this.cb.onStatus(
          'error',
          mixedContentBlocked
            ? 'Browser blocked ws:// from this https:// page. Use wss:// or run locally over http://.'
            : `WebSocket error connecting to ${wsUrl}.`
        );
      };

      ws.onclose = () => {
        if (!this.active) return;
        if (this.reconnectTimer !== null) window.clearTimeout(this.reconnectTimer);
        this.reconnectTimer = window.setTimeout(() => {
          if (this.active) this.connectWebSocket();
        }, 4000);
      };
    } catch {
      this.cb.onStatus('error', `Could not open WebSocket to ${wsUrl}.`);
    }
  }
}
