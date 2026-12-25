import { useState } from 'react';
import {
  Camera,
  CameraOff,
  Delete,
  Maximize2,
  Minimize2,
  RotateCcw,
  Target,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AutodartsConnectionStatus } from '../game/autodarts';
import { QUICK_SCORES, createDartHit, isValidThreeDartScore, previewOutcome } from '../game/darts';
import { currentReceiver, teamOf } from '../game/engine';
import type { DartHit, MatchState, ShotRecord } from '../game/types';
import { DartboardTrace } from './DartboardTrace';

interface KeypadConsoleProps {
  S: MatchState;
  names: string[];
  doubles: boolean;
  busy: boolean;
  canUndo: boolean;
  muted: boolean;
  camEnabled: boolean;
  isFullscreen: boolean;
  inputStr: string;
  onInputStrChange: (val: string) => void;
  latestShot: ShotRecord | null;
  errorText: string;
  adStatus: AutodartsConnectionStatus;
  adBoardStatus: string;
  liveDarts: DartHit[];
  onSubmitLiveVisit: () => void;
  onClearLiveVisit: () => void;
  onSubmitScore: (score: number, source: 'manual' | 'builder', darts?: DartHit[]) => void;
  onSimulate: () => void;
  onUndo: () => void;
  onToggleMute: () => void;
  onToggleCam: () => void;
  onToggleFullscreen: () => void;
  onNewMatch: () => void;
}

type ConsoleTab = 'keypad' | 'board' | 'trace';

export function KeypadConsole({
  S,
  names,
  doubles,
  busy,
  canUndo,
  muted,
  camEnabled,
  isFullscreen,
  inputStr,
  onInputStrChange,
  latestShot,
  errorText,
  adStatus,
  adBoardStatus,
  liveDarts,
  onSubmitLiveVisit,
  onClearLiveVisit,
  onSubmitScore,
  onSimulate,
  onUndo,
  onToggleMute,
  onToggleCam,
  onToggleFullscreen,
  onNewMatch,
}: KeypadConsoleProps) {
  const [tab, setTab] = useState<ConsoleTab>('keypad');
  const [pickedDarts, setPickedDarts] = useState<DartHit[]>([]);

  const activeIdx = S.turn ?? 0;
  const activeTeam = teamOf(activeIdx);
  const activeName = names[activeIdx] || `Player ${activeIdx + 1}`;
  const isServe = S.target === null;
  const oppIdx = isServe ? currentReceiver(S, doubles) : (doubles ? S.last[1 - activeTeam] ^ 2 : 1 - activeTeam);
  const oppName = names[oppIdx] || `Player ${oppIdx + 1}`;

  const parsedScore = inputStr !== '' ? Number(inputStr) : null;
  const validManual = parsedScore !== null && isValidThreeDartScore(parsedScore);
  const preview = validManual && parsedScore !== null ? previewOutcome(parsedScore, S.target) : null;

  const pickedTotal = pickedDarts.reduce((sum, d) => sum + d.value, 0);
  const pickedPreview = pickedDarts.length > 0 ? previewOutcome(pickedTotal, S.target) : null;

  const appendDigit = (digit: string) => {
    if (busy || S.over) return;
    const next = inputStr === '0' ? digit : `${inputStr}${digit}`;
    if (next.length <= 3 && Number(next) <= 180) {
      onInputStrChange(next);
    }
  };

  const handleBackspace = () => {
    if (busy || S.over) return;
    onInputStrChange(inputStr.slice(0, -1));
  };

  const handleClear = () => {
    if (busy || S.over) return;
    onInputStrChange('');
  };

  const handleSubmitManual = () => {
    if (busy || S.over || !validManual || parsedScore === null) return;
    onSubmitScore(parsedScore, 'manual');
  };

  const handlePickDart = (hit: DartHit) => {
    if (busy || S.over || pickedDarts.length >= 3) return;
    setPickedDarts((prev) => [...prev, hit]);
  };

  const handleSubmitPicked = () => {
    if (busy || S.over || pickedDarts.length === 0) return;
    const dartsToSend = [...pickedDarts];
    setPickedDarts([]);
    onSubmitScore(pickedTotal, 'builder', dartsToSend);
  };

  return (
    <aside
      aria-label="Scoring Control Console"
      className="flex flex-col rounded-xl bg-[#0d1c16] border border-white/10 overflow-hidden h-full"
    >
      {/* Active Turn Broadcast Header */}
      <div className="px-4 py-3 bg-[#091510] border-b border-white/10">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-2.5 h-2.5 rounded-[2px] shrink-0"
              style={{ backgroundColor: activeTeam === 0 ? '#f8faf9' : '#f6a21c' }}
              aria-hidden="true"
            />
            <span className="font-display font-bold text-xl tracking-wide text-[#f2f6f4] truncate">
              {S.over ? 'Match Complete' : activeName}
            </span>
          </div>
          {!S.over && (
            <span className="font-display font-bold text-xs tracking-wider uppercase text-[#d8f23a] whitespace-nowrap">
              {isServe ? 'To Serve' : 'To Return'}
            </span>
          )}
        </div>
        <p className="text-xs text-[#9cb6a8] mt-1 truncate">
          {S.over
            ? `${names[S.winnerTeam ?? 0]} wins the match`
            : isServe
              ? `Serving to ${oppName} · Sets target`
              : `Facing target ${S.target} from ${oppName}`}
        </p>
      </div>

      {/* Live Autodarts Visit Buffer (only visible when connected or darts buffered) */}
      {!S.over && (adStatus === 'connected' || liveDarts.length > 0) && (
        <div className="px-3 py-2 bg-[#0a2318] border-b border-[#1d5e43] space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-[#d8f23a] uppercase tracking-wider whitespace-nowrap">
              Autodarts · {adBoardStatus || 'Ready'}
            </span>
            <span className="font-display font-bold text-base text-[#f2f6f4] tabular-nums">
              {liveDarts.reduce((sum, d) => sum + d.value, 0)}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {[0, 1, 2].map((idx) => {
              const hit = liveDarts[idx];
              return (
                <div
                  key={idx}
                  className={`h-8 rounded flex items-center justify-center font-mono-num text-xs font-bold border ${
                    hit
                      ? 'bg-[#061710] border-[#d8f23a]/50 text-[#f2f6f4]'
                      : 'bg-[#06120d] border-white/10 text-white/25'
                  }`}
                >
                  {hit ? hit.label : `D${idx + 1}`}
                </div>
              );
            })}
          </div>
          {liveDarts.length > 0 && (
            <div className="flex items-center gap-1.5 pt-0.5">
              <button
                type="button"
                disabled={busy}
                onClick={onSubmitLiveVisit}
                className="flex-1 min-h-[30px] rounded bg-[#d8f23a] text-[#07100c] font-display font-bold text-xs uppercase tracking-wide hover:brightness-105 disabled:opacity-40"
              >
                Submit Visit
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onClearLiveVisit}
                className="px-2.5 min-h-[30px] rounded bg-white/10 hover:bg-white/18 text-[11px] font-medium text-[#dce8e2]"
              >
                Clear
              </button>
            </div>
          )}
        </div>
      )}

      {/* Console Mode Tabs */}
      <div className="grid grid-cols-3 gap-1 p-1.5 bg-[#08130e] border-b border-white/10">
        {(
          [
            ['keypad', 'Keypad'],
            ['board', 'Dartboard'],
            ['trace', 'Shot Trace'],
          ] as Array<[ConsoleTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-[36px] rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === id
                ? 'bg-[#173628] text-[#d8f23a]'
                : 'text-[#9ab6a7] hover:text-white hover:bg-white/5'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Main Tab Body */}
      <div className="flex-1 flex flex-col p-3 gap-2.5 min-h-0 overflow-y-auto">
        {S.over ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-6 px-2 gap-4">
            <div>
              <div className="font-display font-bold text-sm uppercase tracking-widest text-[#f5b935]">
                Game, Set & Match
              </div>
              <div className="font-display font-extrabold text-3xl text-[#d8f23a] mt-1">
                {doubles
                  ? `${names[S.winnerTeam ?? 0]} & ${names[(S.winnerTeam ?? 0) + 2]}`
                  : names[S.winnerTeam ?? 0]}
              </div>
              <div className="text-sm text-[#b7cfc2] mt-2 font-mono-num">
                {S.done.map((g) => `${g[0]}-${g[1]}`).join('  ·  ')}
              </div>
            </div>
            <button
              type="button"
              onClick={onNewMatch}
              className="w-full min-h-[50px] rounded-lg bg-[#d8f23a] text-[#07100c] font-display font-extrabold text-lg tracking-wide uppercase hover:brightness-105 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              New Match
            </button>
          </div>
        ) : tab === 'keypad' ? (
          <>
            {/* Score Readout + Live Outcome Preview */}
            <div className="rounded-lg bg-[#07120d] border border-white/10 px-3 py-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display font-extrabold text-4xl leading-none tabular-nums text-[#f2f6f4]">
                  {inputStr === '' ? (
                    <span className="text-white/20">0–180</span>
                  ) : (
                    inputStr
                  )}
                </span>
                {preview ? (
                  <span
                    className={`font-display font-bold text-base tracking-wide uppercase whitespace-nowrap ${
                      preview.kind === 'win'
                        ? 'text-[#d8f23a]'
                        : preview.kind === 'lose'
                          ? 'text-[#f87171]'
                          : preview.kind === 'rally'
                            ? 'text-[#fbbf24]'
                            : 'text-[#d8f23a]'
                    }`}
                  >
                    {preview.label}
                  </span>
                ) : inputStr !== '' ? (
                  <span className="text-xs font-semibold text-[#f87171] whitespace-nowrap">
                    Invalid score
                  </span>
                ) : (
                  <span className="text-xs text-[#7fa08f] whitespace-nowrap">
                    Enter 3-dart total
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#8db2a0] mt-1 min-h-[16px] tabular-nums">
                {errorText ? (
                  <span className="text-[#f87171]">{errorText}</span>
                ) : preview ? (
                  preview.detail
                ) : (
                  'Tap keypad, preset score, or type on keyboard'
                )}
              </div>
            </div>

            {/* Quick Common Darts Scores */}
            <div className="grid grid-cols-5 gap-1">
              {QUICK_SCORES.map((val) => (
                <button
                  key={val}
                  type="button"
                  disabled={busy}
                  onClick={() => onInputStrChange(String(val))}
                  className={`min-h-[34px] rounded-md font-display font-bold text-sm tabular-nums transition-colors ${
                    inputStr === String(val)
                      ? 'bg-[#d8f23a] text-[#07100c]'
                      : 'bg-[#14271f] text-[#dce8e2] hover:bg-[#1e3a2e]'
                  } disabled:opacity-40`}
                >
                  {val}
                </button>
              ))}
            </div>

            {/* Tactile 3x4 Tablet Numpad */}
            <div className="grid grid-cols-3 gap-1.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={busy}
                  onClick={() => appendDigit(d)}
                  className="min-h-[48px] rounded-lg bg-[#12261e] hover:bg-[#1b382c] active:scale-[0.98] text-[#f2f6f4] font-display font-bold text-2xl tabular-nums transition-all disabled:opacity-40"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                disabled={busy || inputStr === ''}
                onClick={handleClear}
                className="min-h-[48px] rounded-lg bg-[#12261e] hover:bg-[#1b382c] active:scale-[0.98] text-[#9ec0af] font-semibold text-xs uppercase tracking-wider transition-all disabled:opacity-40"
              >
                Clear
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => appendDigit('0')}
                className="min-h-[48px] rounded-lg bg-[#12261e] hover:bg-[#1b382c] active:scale-[0.98] text-[#f2f6f4] font-display font-bold text-2xl tabular-nums transition-all disabled:opacity-40"
              >
                0
              </button>
              <button
                type="button"
                disabled={busy || inputStr === ''}
                onClick={handleBackspace}
                aria-label="Backspace"
                className="min-h-[48px] rounded-lg bg-[#12261e] hover:bg-[#1b382c] active:scale-[0.98] text-[#9ec0af] flex items-center justify-center transition-all disabled:opacity-40"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>

            {/* Submit & Simulate Primary Actions */}
            <div className="flex flex-col gap-2 mt-auto pt-1">
              <button
                type="button"
                disabled={busy || !validManual}
                onClick={handleSubmitManual}
                className={`w-full min-h-[50px] rounded-lg font-display font-extrabold text-xl tracking-wide uppercase transition-all active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed ${
                  validManual
                    ? 'bg-[#d8f23a] text-[#07100c] hover:brightness-105'
                    : 'bg-[#1a3329] text-[#a0b9ac]'
                }`}
              >
                Submit Score{validManual && parsedScore !== null ? ` (${parsedScore})` : ''}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onSimulate}
                className="w-full min-h-[44px] rounded-lg bg-white/8 hover:bg-white/14 border border-white/12 text-[#f2f6f4] font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-40"
              >
                <Target className="w-4 h-4 text-[#d8f23a]" />
                Simulate 3 Darts
              </button>
            </div>
          </>
        ) : tab === 'board' ? (
          <div className="flex-1 flex flex-col justify-between gap-2">
            <div className="rounded-lg bg-[#07120d] border border-white/10 px-3 py-2 flex items-center justify-between">
              <div>
                <div className="text-[11px] text-[#8db2a0]">
                  Tap up to 3 segments ({pickedDarts.length}/3)
                </div>
                <div className="font-display font-extrabold text-2xl text-[#f2f6f4] tabular-nums leading-tight">
                  Total {pickedTotal}
                </div>
              </div>
              {pickedPreview && (
                <div className="font-display font-bold text-sm uppercase text-[#d8f23a]">
                  {pickedPreview.label}
                </div>
              )}
            </div>

            <DartboardTrace
              darts={pickedDarts}
              interactive
              compact
              onSelectDart={handlePickDart}
            />

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                disabled={busy || pickedDarts.length >= 3}
                onClick={() => handlePickDart(createDartHit(0, 'miss', true))}
                className="min-h-[38px] rounded-md bg-[#12261e] hover:bg-[#1b382c] text-xs font-semibold text-[#f87171] disabled:opacity-40"
              >
                Miss (0)
              </button>
              <button
                type="button"
                disabled={busy || pickedDarts.length === 0}
                onClick={() => setPickedDarts((p) => p.slice(0, -1))}
                className="min-h-[38px] rounded-md bg-[#12261e] hover:bg-[#1b382c] text-xs font-semibold text-[#dce8e2] disabled:opacity-40"
              >
                Remove
              </button>
              <button
                type="button"
                disabled={busy || pickedDarts.length === 0}
                onClick={() => setPickedDarts([])}
                className="min-h-[38px] rounded-md bg-[#12261e] hover:bg-[#1b382c] text-xs font-semibold text-[#9ec0af] disabled:opacity-40"
              >
                Clear
              </button>
            </div>

            <button
              type="button"
              disabled={busy || pickedDarts.length === 0}
              onClick={handleSubmitPicked}
              className="w-full min-h-[48px] rounded-lg bg-[#d8f23a] text-[#07100c] font-display font-extrabold text-lg uppercase tracking-wide disabled:opacity-40 hover:brightness-105 transition-all"
            >
              Submit {pickedTotal}
            </button>
          </div>
        ) : (
          <div className="flex-1 flex flex-col justify-between gap-3">
            {latestShot ? (
              <>
                <div className="rounded-lg bg-[#07120d] border border-white/10 px-3 py-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display font-bold text-lg text-[#f2f6f4] truncate">
                      {latestShot.playerName}
                    </span>
                    <span className="font-display font-extrabold text-2xl text-[#d8f23a] tabular-nums">
                      {latestShot.score}
                    </span>
                  </div>
                  <div className="text-xs text-[#9ab6a7] mt-0.5 tabular-nums">
                    {latestShot.outcome === 'serve'
                      ? 'Opening serve'
                      : `${latestShot.outcome.toUpperCase()} · vs ${latestShot.targetBefore} (${latestShot.diff !== null && latestShot.diff > 0 ? '+' : ''}${latestShot.diff})`}
                  </div>
                </div>

                {latestShot.darts && latestShot.darts.length > 0 ? (
                  <DartboardTrace
                    darts={latestShot.darts}
                    compact
                    highlightColor={latestShot.team === 0 ? '#d8f23a' : '#f6a21c'}
                  />
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center rounded-lg bg-[#07120d] border border-white/8 p-4 text-center">
                    <Target className="w-8 h-8 text-[#5f8272] mb-2" />
                    <p className="text-sm font-medium text-[#d6e4dd]">
                      Manual score entry ({latestShot.score})
                    </p>
                    <p className="text-xs text-[#88a898] mt-1">
                      Use the Dartboard tab or Simulate 3 Darts to see exact pin grouping.
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                <Target className="w-8 h-8 text-[#5f8272] mb-2" />
                <p className="text-sm text-[#9ab6a7]">
                  Throw or enter the first score to inspect the shot trace.
                </p>
              </div>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={onSimulate}
              className="w-full min-h-[44px] rounded-lg bg-[#d8f23a] text-[#07100c] font-display font-extrabold text-base uppercase tracking-wide flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <Target className="w-4 h-4" />
              Simulate 3 Darts
            </button>
          </div>
        )}
      </div>

      {/* Bottom Tablet Utility Row */}
      <div className="grid grid-cols-4 gap-1 p-2 bg-[#08130e] border-t border-white/10">
        <button
          type="button"
          disabled={busy || !canUndo}
          onClick={onUndo}
          className="min-h-[42px] rounded-md bg-white/5 hover:bg-white/12 text-[#dce8e2] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium disabled:opacity-35 transition-colors"
          title="Undo last throw (U)"
        >
          <Undo2 className="w-4 h-4" />
          <span>Undo</span>
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          className={`min-h-[42px] rounded-md flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
            muted ? 'bg-[#7f1d1d]/30 text-[#fca5a5]' : 'bg-white/5 hover:bg-white/12 text-[#dce8e2]'
          }`}
          title="Toggle sound (M)"
          aria-pressed={!muted}
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          <span>{muted ? 'Muted' : 'Audio'}</span>
        </button>
        <button
          type="button"
          onClick={onToggleCam}
          className={`min-h-[42px] rounded-md flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
            camEnabled
              ? 'bg-[#d8f23a]/15 text-[#d8f23a]'
              : 'bg-white/5 hover:bg-white/12 text-[#dce8e2]'
          }`}
          title="Toggle tablet camera shot recorder"
          aria-pressed={camEnabled}
        >
          {camEnabled ? <Camera className="w-4 h-4" /> : <CameraOff className="w-4 h-4" />}
          <span>Cam</span>
        </button>
        <button
          type="button"
          onClick={onToggleFullscreen}
          className="min-h-[42px] rounded-md bg-white/5 hover:bg-white/12 text-[#dce8e2] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors"
          title="Toggle fullscreen tablet kiosk mode"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          <span>Full</span>
        </button>
      </div>
    </aside>
  );
}
