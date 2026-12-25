import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { CameraOff, Pause, Play, RotateCcw, Video, X } from 'lucide-react';
import { cameraTransformClass, isValidStreamUrl, type CameraSlotConfig, type CameraViewMode, type MultiCamConfig } from '../game/cameras';
import type { ShotRecord } from '../game/types';

export interface OcheCamHandle {
  /** Stops current rolling buffer on the primary camera and returns a Blob URL of the last ~5 seconds. */
  captureClip: () => Promise<string | undefined>;
  isActive: () => boolean;
}

interface CameraFeedTileProps {
  label: string;
  slot: CameraSlotConfig;
  active: boolean;
  onStreamReady?: (stream: MediaStream | null) => void;
  onError?: (msg: string) => void;
  compact?: boolean;
}

export function CameraFeedTile({
  label,
  slot,
  active,
  onStreamReady,
  onError,
  compact = false,
}: CameraFeedTileProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<'idle' | 'starting' | 'live' | 'error'>('idle');
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    const stop = () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      onStreamReady?.(null);
    };

    if (!active) {
      stop();
      setStatus('idle');
      return;
    }

    if (slot.kind === 'url') {
      stop();
      if (isValidStreamUrl(slot.streamUrl)) {
        setStatus('live');
        setErrMsg('');
      } else {
        setStatus('error');
        setErrMsg('No stream URL set');
      }
      return;
    }

    let cancelled = false;
    setStatus('starting');
    setErrMsg('');

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (!cancelled) {
          setStatus('error');
          setErrMsg('Camera API unavailable');
          onError?.('Camera access is not available in this browser.');
        }
        return;
      }
      try {
        const videoConstraints: MediaTrackConstraints = slot.deviceId
          ? { deviceId: { exact: slot.deviceId }, width: { ideal: 640 }, height: { ideal: 360 } }
          : { width: { ideal: 640 }, height: { ideal: 360 }, facingMode: 'user' };
        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setStatus('live');
        onStreamReady?.(stream);
      } catch {
        if (!cancelled) {
          setStatus('error');
          setErrMsg('Camera unavailable');
          onError?.(`${label} could not be started. Check permissions or selected device.`);
        }
      }
    })();

    return () => {
      cancelled = true;
      stop();
    };
  }, [active, slot.kind, slot.deviceId, slot.streamUrl, label]);

  const txClass = cameraTransformClass(slot);

  return (
    <div className="relative aspect-video bg-[#040a07] overflow-hidden">
      {slot.kind === 'url' && isValidStreamUrl(slot.streamUrl) ? (
        <img
          src={slot.streamUrl}
          alt={label}
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover ${txClass}`}
          onError={() => {
            setStatus('error');
            setErrMsg('Stream unreachable');
          }}
        />
      ) : (
        <video
          ref={videoRef}
          muted
          playsInline
          className={`w-full h-full object-cover ${txClass}`}
        />
      )}

      {status !== 'live' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-[#040a07] text-[#8fad9d] text-[11px] px-2 text-center">
          <CameraOff className="w-4 h-4" />
          <span>{status === 'starting' ? 'Connecting…' : errMsg || 'Camera off'}</span>
        </div>
      )}

      {!compact && (
        <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-semibold tracking-wider uppercase text-[#f2f6f4]">
          {label}
        </div>
      )}
    </div>
  );
}

interface OcheCamPiPProps {
  config: MultiCamConfig;
  /** Temporary director override camera ('oche' | 'board') when auto-switch triggers */
  directorCut: 'oche' | 'board' | null;
  onModeChange: (mode: CameraViewMode) => void;
  onError: (msg: string) => void;
  latestShot: ShotRecord | null;
}

export const OcheCamPiP = forwardRef<OcheCamHandle, OcheCamPiPProps>(function OcheCamPiP(
  { config, directorCut, onModeChange, onError, latestShot },
  ref
) {
  const ocheStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  const startRollingRecorder = (stream: MediaStream) => {
    if (typeof MediaRecorder === 'undefined') return;
    try {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
        ? 'video/webm;codecs=vp8'
        : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : '';
      const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
          if (chunksRef.current.length > 6) chunksRef.current.shift();
        }
      };
      rec.start(1000);
      recorderRef.current = rec;
    } catch {
      // Optional recording
    }
  };

  const handleOcheStream = (stream: MediaStream | null) => {
    ocheStreamRef.current = stream;
    if (stream) {
      startRollingRecorder(stream);
    } else {
      try {
        if (recorderRef.current && recorderRef.current.state !== 'inactive') {
          recorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      recorderRef.current = null;
      chunksRef.current = [];
    }
  };

  useImperativeHandle(ref, () => ({
    isActive: () => Boolean(ocheStreamRef.current),
    captureClip: async () => {
      const rec = recorderRef.current;
      const stream = ocheStreamRef.current;
      if (!rec || !stream || rec.state === 'inactive') return undefined;

      return new Promise<string | undefined>((resolve) => {
        const prevChunks = [...chunksRef.current];
        const onStop = () => {
          const all = chunksRef.current.length ? chunksRef.current : prevChunks;
          let url: string | undefined;
          if (all.length) {
            try {
              const blob = new Blob(all, { type: rec.mimeType || 'video/webm' });
              if (blob.size > 0) url = URL.createObjectURL(blob);
            } catch {
              url = undefined;
            }
          }
          if (ocheStreamRef.current) {
            startRollingRecorder(ocheStreamRef.current);
          }
          resolve(url);
        };
        rec.addEventListener('stop', onStop, { once: true });
        try {
          rec.stop();
        } catch {
          resolve(undefined);
        }
      });
    },
  }));

  if (config.mode === 'off') return null;

  const effectiveMode: 'oche' | 'board' | 'split' =
    config.mode === 'split'
      ? 'split'
      : config.autoSwitchOnThrow && directorCut
        ? directorCut
        : config.mode;

  const showOche = effectiveMode === 'oche' || effectiveMode === 'split';
  const showBoard = effectiveMode === 'board' || effectiveMode === 'split';

  return (
    <div
      className={`absolute top-3 right-3 z-20 rounded-lg overflow-hidden bg-[#07100c] border border-white/25 shadow-2xl ${
        effectiveMode === 'split' ? 'w-72 sm:w-96' : 'w-48 sm:w-60'
      }`}
    >
      {/* Broadcast PiP Header + Mode Switch */}
      <div className="flex items-center justify-between gap-2 px-2 py-1 bg-[#07100c]/95 border-b border-white/10">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#f2f6f4] uppercase tracking-wider whitespace-nowrap">
          <Video className="w-3 h-3 text-[#d8f23a]" />
          <span>{effectiveMode === 'split' ? 'Dual Cam' : effectiveMode === 'board' ? 'Board Cam' : 'Oche Cam'}</span>
        </div>

        <div className="flex items-center gap-0.5">
          {(
            [
              ['oche', 'O'],
              ['board', 'B'],
              ['split', '2x'],
            ] as Array<[CameraViewMode, string]>
          ).map(([m, txt]) => (
            <button
              key={m}
              type="button"
              onClick={() => onModeChange(m)}
              title={`Switch to ${m} view`}
              className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase transition-colors ${
                config.mode === m ? 'bg-[#d8f23a] text-[#07100c]' : 'text-[#9ab6a7] hover:text-white'
              }`}
            >
              {txt}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onModeChange('off')}
            className="p-0.5 ml-0.5 text-[#a0b5aa] hover:text-white transition-colors"
            aria-label="Turn off camera monitor"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Camera Feeds */}
      <div className={`grid ${effectiveMode === 'split' ? 'grid-cols-2 divide-x divide-white/15' : 'grid-cols-1'}`}>
        {showOche && (
          <CameraFeedTile
            label="Oche"
            slot={config.oche}
            active={showOche}
            onStreamReady={handleOcheStream}
            onError={onError}
            compact={effectiveMode !== 'split'}
          />
        )}
        {showBoard && (
          <CameraFeedTile
            label="Board"
            slot={config.board}
            active={showBoard}
            onError={onError}
            compact={effectiveMode !== 'split'}
          />
        )}
      </div>

      {latestShot && (
        <div className="px-2 py-1 bg-[#07100c]/95 border-t border-white/10 flex items-center justify-between text-[10px] text-white">
          <span className="truncate font-medium">{latestShot.playerName}</span>
          <span className="font-display font-bold text-xs text-[#d8f23a] tabular-nums ml-2">
            {latestShot.score}
          </span>
        </div>
      )}
    </div>
  );
});

interface ShotVideoModalProps {
  shot: ShotRecord;
  onClose: () => void;
}

export function ShotVideoModal({ shot, onClose }: ShotVideoModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [slowMo, setSlowMo] = useState(false);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = slowMo ? 0.5 : 1;
  }, [slowMo]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const restart = () => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    void v.play();
    setPlaying(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Shot Video Replay"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-[#0e1c16] border border-white/15 overflow-hidden shadow-2xl animate-broadcast-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="min-w-0">
            <h3 className="font-display font-bold text-xl tracking-wide text-[#f2f6f4] leading-none">
              Shot Replay · {shot.playerName}
            </h3>
            <p className="text-xs text-[#9ab5a7] mt-1 tabular-nums">
              Set {shot.setNumber} · Game {shot.gameNumber} · Scored {shot.score}
              {shot.diff !== null ? ` (${shot.diff > 0 ? `+${shot.diff}` : shot.diff})` : ' (Serve)'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#a8bfb3] hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close replay"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative aspect-video bg-black">
          <video
            ref={videoRef}
            src={shot.videoUrl}
            autoPlay
            loop
            playsInline
            controls={false}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            className="w-full h-full object-cover scale-x-[-1]"
          />
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between px-3 py-2 rounded-lg bg-[#07100c]/85 border border-white/10">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label={playing ? 'Pause' : 'Play'}
              >
                {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={restart}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md bg-white/10 hover:bg-white/20 text-white transition-colors"
                aria-label="Restart clip"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-1 bg-white/5 p-0.5 rounded-md">
              <button
                type="button"
                onClick={() => setSlowMo(false)}
                className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                  !slowMo ? 'bg-[#d8f23a] text-[#07100c]' : 'text-[#b7cfc2] hover:text-white'
                }`}
              >
                1×
              </button>
              <button
                type="button"
                onClick={() => setSlowMo(true)}
                className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                  slowMo ? 'bg-[#d8f23a] text-[#07100c]' : 'text-[#b7cfc2] hover:text-white'
                }`}
              >
                0.5×
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
