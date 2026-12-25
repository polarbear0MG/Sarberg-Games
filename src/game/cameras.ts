export type CameraViewMode = 'off' | 'oche' | 'board' | 'split';

export interface CameraSlotConfig {
  /** 'device' uses navigator.mediaDevices.getUserMedia; 'url' renders an MJPEG/HTTP image stream */
  kind: 'device' | 'url';
  deviceId: string;
  streamUrl: string;
  flipH: boolean;
  rotate180: boolean;
}

export interface MultiCamConfig {
  mode: CameraViewMode;
  autoSwitchOnThrow: boolean;
  oche: CameraSlotConfig;
  board: CameraSlotConfig;
}

export interface DetectedCamera {
  deviceId: string;
  label: string;
}

const STORAGE_KEY = 'darts_tennis_multicam_cfg_v1';

export const DEFAULT_MULTICAM_CONFIG: MultiCamConfig = {
  mode: 'off',
  autoSwitchOnThrow: true,
  oche: {
    kind: 'device',
    deviceId: '',
    streamUrl: '',
    flipH: true,
    rotate180: false,
  },
  board: {
    kind: 'device',
    deviceId: '',
    streamUrl: '',
    flipH: false,
    rotate180: false,
  },
};

export function loadMultiCamConfig(): MultiCamConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_MULTICAM_CONFIG);
    const parsed = JSON.parse(raw) as Partial<MultiCamConfig>;
    return {
      ...DEFAULT_MULTICAM_CONFIG,
      ...parsed,
      oche: { ...DEFAULT_MULTICAM_CONFIG.oche, ...(parsed.oche ?? {}) },
      board: { ...DEFAULT_MULTICAM_CONFIG.board, ...(parsed.board ?? {}) },
    };
  } catch {
    return structuredClone(DEFAULT_MULTICAM_CONFIG);
  }
}

export function saveMultiCamConfig(cfg: MultiCamConfig): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
}

export async function listConnectedCameras(): Promise<DetectedCamera[]> {
  if (!navigator.mediaDevices?.enumerateDevices) return [];
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices
      .filter((d) => d.kind === 'videoinput')
      .map((d, idx) => ({
        deviceId: d.deviceId,
        label: d.label || `Camera ${idx + 1}`,
      }));
  } catch {
    return [];
  }
}

export async function requestCameraPermission(): Promise<boolean> {
  if (!navigator.mediaDevices?.getUserMedia) return false;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    stream.getTracks().forEach((t) => t.stop());
    return true;
  } catch {
    return false;
  }
}

export function cameraTransformClass(slot: Pick<CameraSlotConfig, 'flipH' | 'rotate180'>): string {
  const parts: string[] = [];
  if (slot.flipH) parts.push('scale-x-[-1]');
  if (slot.rotate180) parts.push('rotate-180');
  return parts.join(' ');
}

export function isValidStreamUrl(url: string): boolean {
  if (!url.trim()) return false;
  try {
    const u = new URL(url.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}
