import { useEffect, useState } from 'react';
import {
  Camera,
  ExternalLink,
  FlipHorizontal2,
  Plug,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Target,
  Unplug,
  Wifi,
} from 'lucide-react';
import type {
  AutodartsConfig,
  AutodartsConnectionStatus,
  AutodartsEventLog,
} from '../game/autodarts';
import {
  listConnectedCameras,
  requestCameraPermission,
  type CameraSlotConfig,
  type CameraViewMode,
  type DetectedCamera,
  type MultiCamConfig,
} from '../game/cameras';
import { CameraFeedTile } from './OcheCamMonitor';
import { RingPlacementGuide } from './RingPlacementGuide';
import { WiringDiagram } from './WiringDiagram';

interface DevicesViewProps {
  adConfig: AutodartsConfig;
  adStatus: AutodartsConnectionStatus;
  adStatusDetail: string;
  adBoardStatus: string;
  adLogs: AutodartsEventLog[];
  onAdConfigChange: (next: AutodartsConfig) => void;
  onAdConnect: () => void;
  onAdDisconnect: () => void;
  onAdResetBoard: () => Promise<{ ok: boolean; message: string }>;
  onSendTestDart: () => void;
  camConfig: MultiCamConfig;
  onCamConfigChange: (next: MultiCamConfig) => void;
}

function SlotEditor({
  title,
  subtitle,
  slot,
  cameras,
  previewActive,
  onChange,
}: {
  title: string;
  subtitle: string;
  slot: CameraSlotConfig;
  cameras: DetectedCamera[];
  previewActive: boolean;
  onChange: (next: CameraSlotConfig) => void;
}) {
  return (
    <div className="rounded-lg bg-[#091510] border border-white/10 p-3.5 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h4 className="font-display font-bold text-lg text-[#f2f6f4] leading-none">{title}</h4>
          <p className="text-[11px] text-[#8fad9d] mt-1">{subtitle}</p>
        </div>
        <div className="flex items-center gap-1 p-0.5 rounded bg-white/5 text-[11px]">
          {(
            [
              ['device', 'USB / Cam'],
              ['url', 'Stream URL'],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => onChange({ ...slot, kind: k })}
              className={`px-2 py-1 rounded font-medium transition-colors ${
                slot.kind === k ? 'bg-[#1a3e2e] text-[#d8f23a]' : 'text-[#9ab6a7] hover:text-white'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* Live Preview */}
      <div className="rounded-md overflow-hidden border border-white/10">
        <CameraFeedTile label={title} slot={slot} active={previewActive} />
      </div>

      {slot.kind === 'device' ? (
        <div>
          <label className="block text-[11px] text-[#9ab6a7] mb-1">Select Camera Device</label>
          <select
            value={slot.deviceId}
            onChange={(e) => onChange({ ...slot, deviceId: e.target.value })}
            className="w-full min-h-[40px] px-2.5 rounded-md bg-[#060f0b] border border-white/14 text-sm text-[#f2f6f4] focus:outline-none focus:border-[#d8f23a]"
          >
            <option value="">Default camera</option>
            {cameras.map((cam) => (
              <option key={cam.deviceId} value={cam.deviceId}>
                {cam.label}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div>
          <label className="block text-[11px] text-[#9ab6a7] mb-1">
            MJPEG / HTTP Image Stream URL
          </label>
          <input
            type="url"
            value={slot.streamUrl}
            onChange={(e) => onChange({ ...slot, streamUrl: e.target.value })}
            placeholder="http://192.168.1.50:8080/video"
            className="w-full min-h-[40px] px-2.5 rounded-md bg-[#060f0b] border border-white/14 text-sm font-mono-num text-[#f2f6f4] focus:outline-none focus:border-[#d8f23a]"
          />
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange({ ...slot, flipH: !slot.flipH })}
          className={`flex-1 min-h-[36px] rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
            slot.flipH
              ? 'bg-[#d8f23a]/15 border-[#d8f23a]/40 text-[#d8f23a]'
              : 'bg-white/5 border-white/10 text-[#b7cfc2] hover:text-white'
          }`}
        >
          <FlipHorizontal2 className="w-3.5 h-3.5" />
          Mirror H
        </button>
        <button
          type="button"
          onClick={() => onChange({ ...slot, rotate180: !slot.rotate180 })}
          className={`flex-1 min-h-[36px] rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
            slot.rotate180
              ? 'bg-[#d8f23a]/15 border-[#d8f23a]/40 text-[#d8f23a]'
              : 'bg-white/5 border-white/10 text-[#b7cfc2] hover:text-white'
          }`}
        >
          <RotateCw className="w-3.5 h-3.5" />
          Rotate 180°
        </button>
      </div>
    </div>
  );
}

export function DevicesView({
  adConfig,
  adStatus,
  adStatusDetail,
  adBoardStatus,
  adLogs,
  onAdConfigChange,
  onAdConnect,
  onAdDisconnect,
  onAdResetBoard,
  onSendTestDart,
  camConfig,
  onCamConfigChange,
}: DevicesViewProps) {
  const [cameras, setCameras] = useState<DetectedCamera[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [resetFeedback, setResetFeedback] = useState('');

  const refreshCameras = async (askPermission = false) => {
    if (askPermission) {
      await requestCameraPermission();
    }
    const found = await listConnectedCameras();
    setCameras(found);
  };

  useEffect(() => {
    void refreshCameras(false);
  }, []);

  const handleReset = async () => {
    setResetFeedback('Sending reset…');
    const res = await onAdResetBoard();
    setResetFeedback(res.message);
  };

  const statusColor =
    adStatus === 'connected'
      ? 'text-[#d8f23a]'
      : adStatus === 'connecting'
        ? 'text-[#f5b935]'
        : adStatus === 'error'
          ? 'text-[#f87171]'
          : 'text-[#9ab6a7]';

  const statusLabel =
    adStatus === 'connected'
      ? 'Connected'
      : adStatus === 'connecting'
        ? 'Connecting'
        : adStatus === 'error'
          ? 'Connection Error'
          : 'Disconnected';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-white/10 pb-3">
        <div>
          <h2 className="font-display font-extrabold text-3xl tracking-wide text-[#f2f6f4]">
            Autodarts & Camera Studio
          </h2>
          <p className="text-xs text-[#98b4a5] mt-0.5">
            Connect your Autodarts board feed and configure dual broadcast cameras for the tablet
          </p>
        </div>
        <a
          href="https://docs.autodarts.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-medium text-[#d8f23a] hover:underline flex items-center gap-1 whitespace-nowrap"
        >
          Autodarts Docs
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Autodarts Board Integration */}
        <section className="lg:col-span-5 rounded-xl bg-[#0e1c16] border border-white/10 p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <Wifi className="w-5 h-5 text-[#d8f23a]" />
              <div>
                <h3 className="font-display font-bold text-2xl text-[#f2f6f4] leading-none">
                  Autodarts Board
                </h3>
                <p className={`text-xs font-semibold mt-1 ${statusColor}`}>
                  {statusLabel}
                  {adStatus === 'connected' && adBoardStatus ? ` · ${adBoardStatus}` : ''}
                </p>
              </div>
            </div>
          </div>

          <p className="text-xs text-[#9ab6a7] leading-relaxed">
            {adStatusDetail ||
              'Stream automatic dart detection directly into Darts Tennis. Legacy Board Manager (v0.x) uses Local HTTP/SSE on port 3180; Autodarts v2+ uses WebSocket relay bridges.'}
          </p>

          {/* Connection Mode */}
          <div>
            <div className="text-xs font-medium text-[#95b3a3] mb-1.5">Connection Mode</div>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#08130e]">
              {(
                [
                  ['local', 'Local API (:3180)'],
                  ['websocket', 'WebSocket (v2+)'],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onAdConfigChange({ ...adConfig, mode: m })}
                  className={`min-h-[38px] rounded-md text-xs font-semibold transition-colors ${
                    adConfig.mode === m
                      ? 'bg-[#17392a] text-[#d8f23a]'
                      : 'text-[#9ab6a7] hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Endpoint Inputs */}
          {adConfig.mode === 'local' ? (
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-[#9ab6a7] mb-1">
                  Board Manager Base URL
                </label>
                <input
                  type="url"
                  value={adConfig.localUrl}
                  onChange={(e) => onAdConfigChange({ ...adConfig, localUrl: e.target.value })}
                  placeholder="http://192.168.1.50:3180"
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#060f0b] border border-white/14 text-sm font-mono-num text-[#f2f6f4] focus:outline-none focus:border-[#d8f23a]"
                />
                <p className="text-[11px] text-[#7ea08f] mt-1">
                  Connects to <span className="font-mono-num">/api/events</span> (SSE) and polls <span className="font-mono-num">/api/state</span>.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-[#9ab6a7] mb-1">
                  WebSocket Bridge / Relay URL
                </label>
                <input
                  type="url"
                  value={adConfig.wsUrl}
                  onChange={(e) => onAdConfigChange({ ...adConfig, wsUrl: e.target.value })}
                  placeholder="wss://localhost:8765/events"
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#060f0b] border border-white/14 text-sm font-mono-num text-[#f2f6f4] focus:outline-none focus:border-[#d8f23a]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#9ab6a7] mb-1">
                  Board ID (optional)
                </label>
                <input
                  type="text"
                  value={adConfig.boardId}
                  onChange={(e) => onAdConfigChange({ ...adConfig, boardId: e.target.value })}
                  placeholder="UUID from Autodarts Desktop"
                  className="w-full min-h-[42px] px-3 rounded-lg bg-[#060f0b] border border-white/14 text-sm font-mono-num text-[#f2f6f4] focus:outline-none focus:border-[#d8f23a]"
                />
                <p className="text-[11px] text-[#7ea08f] mt-1">
                  For Autodarts v2.0+, run a local relay authenticated with your account and point it here.
                </p>
              </div>
            </div>
          )}

          {/* Auto-Submit Timing */}
          <div className="space-y-2 pt-2 border-t border-white/10">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-sm text-[#dce8e2]">Auto-submit detected visits</span>
              <input
                type="checkbox"
                checked={adConfig.autoSubmit}
                onChange={(e) => onAdConfigChange({ ...adConfig, autoSubmit: e.target.checked })}
                className="w-4 h-4 accent-[#d8f23a]"
              />
            </label>
            {adConfig.autoSubmit && (
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#08130e]">
                {(
                  [
                    ['third-dart', 'After 3rd Dart'],
                    ['takeout', 'After Takeout'],
                  ] as const
                ).map(([t, label]) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onAdConfigChange({ ...adConfig, submitTrigger: t })}
                    className={`min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
                      adConfig.submitTrigger === t
                        ? 'bg-[#17392a] text-[#d8f23a]'
                        : 'text-[#9ab6a7] hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Primary Actions */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            {adStatus === 'connected' || adStatus === 'connecting' ? (
              <button
                type="button"
                onClick={onAdDisconnect}
                className="min-h-[46px] rounded-lg bg-[#7f1d1d]/70 hover:bg-[#991b1b] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Unplug className="w-4 h-4" />
                Disconnect
              </button>
            ) : (
              <button
                type="button"
                onClick={onAdConnect}
                className="min-h-[46px] rounded-lg bg-[#d8f23a] text-[#07100c] font-display font-extrabold text-lg uppercase tracking-wide flex items-center justify-center gap-2 hover:brightness-105 transition-all"
              >
                <Plug className="w-4 h-4" />
                Connect
              </button>
            )}

            <button
              type="button"
              onClick={onSendTestDart}
              className="min-h-[46px] rounded-lg bg-white/8 hover:bg-white/14 border border-white/12 text-[#f2f6f4] font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <Target className="w-4 h-4 text-[#d8f23a]" />
              Test Dart Event
            </button>
          </div>

          {adConfig.mode === 'local' && (
            <div className="flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => void handleReset()}
                className="text-[#b7cfc2] hover:text-[#d8f23a] flex items-center gap-1 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset local board (/api/reset)
              </button>
              {resetFeedback && <span className="text-[#98b4a5]">{resetFeedback}</span>}
            </div>
          )}

          {/* Recent Board Events */}
          <div className="pt-2 border-t border-white/10">
            <div className="text-[11px] font-medium text-[#95b3a3] uppercase tracking-wider mb-1.5">
              Recent Board Events
            </div>
            {adLogs.length === 0 ? (
              <p className="text-xs text-[#7ea08f]">No board events received yet.</p>
            ) : (
              <div className="space-y-1 max-h-36 overflow-y-auto font-mono-num text-[11px]">
                {adLogs.slice(0, 6).map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between gap-2 py-1 border-b border-white/5 text-[#c9dcd2]"
                  >
                    <span className="truncate">{l.summary}</span>
                    <span className="text-[#7ea08f] shrink-0">
                      {new Date(l.time).toLocaleTimeString([], { hour12: false })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right: Multi-Camera Broadcast Studio */}
        <section className="lg:col-span-7 rounded-xl bg-[#0e1c16] border border-white/10 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-[#d8f23a]" />
              <div>
                <h3 className="font-display font-bold text-2xl text-[#f2f6f4] leading-none">
                  Broadcast Cameras
                </h3>
                <p className="text-xs text-[#9ab6a7] mt-1 tabular-nums">
                  {cameras.length} local video {cameras.length === 1 ? 'device' : 'devices'} detected
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void refreshCameras(true)}
                className="min-h-[38px] px-3 rounded-lg bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-[#f2f6f4] flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Scan Cameras
              </button>
              <button
                type="button"
                onClick={() => setPreviewOpen((p) => !p)}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                  previewOpen
                    ? 'bg-[#d8f23a] text-[#07100c]'
                    : 'bg-[#17392a] text-[#d8f23a] hover:bg-[#1e4a37]'
                }`}
              >
                {previewOpen ? 'Stop Preview' : 'Test Feeds'}
              </button>
            </div>
          </div>

          {/* Active Court Monitor Mode */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center pt-1">
            <div>
              <div className="text-xs font-medium text-[#95b3a3] mb-1.5">Court PiP Layout</div>
              <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#08130e]">
                {(
                  [
                    ['off', 'Off'],
                    ['oche', 'Oche'],
                    ['board', 'Board'],
                    ['split', 'Dual'],
                  ] as Array<[CameraViewMode, string]>
                ).map(([m, lbl]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onCamConfigChange({ ...camConfig, mode: m })}
                    className={`min-h-[36px] rounded text-xs font-semibold transition-colors ${
                      camConfig.mode === m
                        ? 'bg-[#17392a] text-[#d8f23a]'
                        : 'text-[#9ab6a7] hover:text-white'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer pt-4 sm:pt-5">
              <input
                type="checkbox"
                checked={camConfig.autoSwitchOnThrow}
                onChange={(e) =>
                  onCamConfigChange({ ...camConfig, autoSwitchOnThrow: e.target.checked })
                }
                className="w-4 h-4 mt-0.5 accent-[#d8f23a]"
              />
              <div>
                <div className="text-sm font-medium text-[#f2f6f4] leading-tight">
                  Director auto-cut
                </div>
                <div className="text-[11px] text-[#8fad9d]">
                  Cuts to Board Cam on darts thrown, returns to Oche Cam between turns
                </div>
              </div>
            </label>
          </div>

          {/* Dual Camera Slot Configs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
            <SlotEditor
              title="Oche Cam"
              subtitle="Player view · Records replay clips"
              slot={camConfig.oche}
              cameras={cameras}
              previewActive={previewOpen}
              onChange={(next) => onCamConfigChange({ ...camConfig, oche: next })}
            />
            <SlotEditor
              title="Board Cam"
              subtitle="Dartboard view · USB or IP stream"
              slot={camConfig.board}
              cameras={cameras}
              previewActive={previewOpen}
              onChange={(next) => onCamConfigChange({ ...camConfig, board: next })}
            />
          </div>
        </section>
      </div>

      {/* Interactive 3-Camera Light Ring Alignment Tool */}
      <RingPlacementGuide />

      {/* Hardware Wiring & Cabinet Connection Diagram */}
      <WiringDiagram />
    </div>
  );
}
