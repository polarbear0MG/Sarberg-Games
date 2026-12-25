import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Clock, Crosshair, Disc3, Trophy } from 'lucide-react';
import checkoutImg from '../assets/images/menu_checkout_x01_1798230000353.jpg';
import tennisImg from '../assets/images/menu_darts_tennis_1798230003338.jpg';
import cricketImg from '../assets/images/menu_killer_cricket_1798230001587.jpg';
import moreImg from '../assets/images/menu_more_games_1798230002377.jpg';
import { broadcastAudio } from '../game/audio';

export type GameId = 'checkout' | 'tennis' | 'cricket';

interface MainMenuProps {
  onSelectGame: (game: GameId) => void;
  onOpenDevices: () => void;
  adConnected: boolean;
}

interface WheelGameItem {
  id: GameId | 'clock' | 'shanghai' | 'bobs27';
  index: string;
  title: string;
  wheelTag: string;
  subtitle: string;
  meta: string;
  image: string;
  imageAlt: string;
  cta: string;
  accent: string;
  accentGlow: string;
  playable: boolean;
  icon: typeof Crosshair;
}

const WHEEL_GAMES: WheelGameItem[] = [
  {
    id: 'checkout',
    index: '01',
    title: 'Check Out',
    wheelTag: '301 · 501 · 701 · 1001',
    subtitle:
      'Race to zero across classic X01 legs with live checkout routes, bust detection, Double Out, and Double In & Out rules.',
    meta: '1 to 4 Players · Live Checkout Guide · First-9 & 3-Dart Avg',
    image: checkoutImg,
    imageAlt: 'Three tungsten darts grouped tightly in the double 20 and treble 20 zone',
    cta: 'Play Check Out',
    accent: '#d8f23a',
    accentGlow: 'rgba(216, 242, 58, 0.32)',
    playable: true,
    icon: Crosshair,
  },
  {
    id: 'tennis',
    index: '02',
    title: 'Darts Tennis',
    wheelTag: 'Singles · Doubles · Live Court',
    subtitle:
      'Championship tennis scoring on an animated night-session court with bouncing rallies, winners, match stats, and shot replays.',
    meta: 'Singles or Doubles · Best of 1, 3, or 5 Sets · Replay Tape',
    image: tennisImg,
    imageAlt: 'Night-session blue tennis hard court with a lime ball over the net',
    cta: 'Play Darts Tennis',
    accent: '#60a5fa',
    accentGlow: 'rgba(96, 165, 250, 0.32)',
    playable: true,
    icon: Trophy,
  },
  {
    id: 'cricket',
    index: '03',
    title: 'Killer (Cricket)',
    wheelTag: 'Standard · Cut-Throat',
    subtitle:
      'Open and close 20 through 15 plus the Bull with classic chalk marks while racking up points—or piling them onto rivals in Cut-Throat.',
    meta: '2 to 4 Players · Diddle Starter Draw · Live MPR Stats',
    image: cricketImg,
    imageAlt: 'Black steel-tip darts grouped tightly in the bullseye and cricket targets',
    cta: 'Play Killer',
    accent: '#f5b935',
    accentGlow: 'rgba(245, 185, 53, 0.32)',
    playable: true,
    icon: Disc3,
  },
  {
    id: 'clock',
    index: '04',
    title: 'Around the Clock',
    wheelTag: 'Coming Soon',
    subtitle:
      'Hit every number in order from 1 to 20 and finish on the Bull. Planned for the next dartboard arcade update.',
    meta: 'In Development · Practice & Head-to-Head',
    image: moreImg,
    imageAlt: 'Sets of brass and tungsten darts arranged on a dark slate pub table',
    cta: 'Coming Soon',
    accent: '#94a3b8',
    accentGlow: 'rgba(148, 163, 184, 0.22)',
    playable: false,
    icon: Clock,
  },
  {
    id: 'shanghai',
    index: '05',
    title: 'Shanghai',
    wheelTag: 'Coming Soon',
    subtitle:
      'Seven fast rounds targeting 1 through 7. Land a single, double, and treble of the same number in one visit for an instant win.',
    meta: 'In Development · 7-Round Party Mode',
    image: moreImg,
    imageAlt: 'Sets of brass and tungsten darts arranged on a dark slate pub table',
    cta: 'Coming Soon',
    accent: '#94a3b8',
    accentGlow: 'rgba(148, 163, 184, 0.22)',
    playable: false,
    icon: Clock,
  },
  {
    id: 'bobs27',
    index: "06",
    title: "Bob's 27",
    wheelTag: 'Coming Soon',
    subtitle:
      'Classic doubles finisher drill starting at 27 points. Hit every double from D1 to D20 and Bull without dropping below zero.',
    meta: 'In Development · Doubles Accuracy Drill',
    image: moreImg,
    imageAlt: 'Sets of brass and tungsten darts arranged on a dark slate pub table',
    cta: 'Coming Soon',
    accent: '#94a3b8',
    accentGlow: 'rgba(148, 163, 184, 0.22)',
    playable: false,
    icon: Clock,
  },
];

const VISIBLE_RANGE = 3;
const ARC_RADIUS_X = 96;
const ITEM_STEP_Y = 104;
const ANGLE_STEP_DEG = 13;

function getWrappedOffset(index: number, center: number, total: number): number {
  let diff = index - center;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export function MainMenu({ onSelectGame, onOpenDevices, adConnected }: MainMenuProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [failedImgs, setFailedImgs] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState('');
  const toastTimerRef = useRef<number | null>(null);
  const wheelLockRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);

  const active = WHEEL_GAMES[selectedIndex];
  const ActiveIcon = active.icon;

  const showToast = useCallback((text: string) => {
    setToast(text);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast('');
      toastTimerRef.current = null;
    }, 1800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const step = useCallback((delta: number) => {
    broadcastAudio.unlock();
    broadcastAudio.tap();
    setSelectedIndex((prev) => (prev + delta + WHEEL_GAMES.length) % WHEEL_GAMES.length);
  }, []);

  const launch = useCallback(
    (item: WheelGameItem) => {
      if (!item.playable) {
        showToast(`${item.title} is coming soon`);
        return;
      }
      broadcastAudio.unlock();
      broadcastAudio.tap();
      onSelectGame(item.id as GameId);
    },
    [onSelectGame, showToast]
  );

  // Keyboard navigation (arcade buttons / arrows / W-S / Enter)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') {
        e.preventDefault();
        step(1);
      } else if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        e.preventDefault();
        step(-1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        launch(WHEEL_GAMES[selectedIndex]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [step, launch, selectedIndex]);

  // Smooth mouse-wheel spin with short throttle so trackpads don't skip too fast
  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (Math.abs(e.deltaY) < 12) return;
      const now = performance.now();
      if (now - wheelLockRef.current < 130) return;
      wheelLockRef.current = now;
      step(e.deltaY > 0 ? 1 : -1);
    },
    [step]
  );

  // Touch vertical swipe support on touchscreen cabinets & tablets
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    const diff = touchStartYRef.current - endY;
    touchStartYRef.current = null;
    if (Math.abs(diff) > 36) {
      step(diff > 0 ? 1 : -1);
    }
  };

  return (
    <div
      className="relative w-full h-full min-h-[calc(100vh-3.5rem)] overflow-hidden bg-[#07100c] select-none"
      onWheel={handleWheel}
    >
      {/* Crossfading full-bleed backdrop artwork */}
      <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
        {WHEEL_GAMES.map((game, idx) => {
          const isShown = idx === selectedIndex && !failedImgs[game.id];
          return (
            <img
              key={game.id}
              src={game.image}
              alt=""
              referrerPolicy="no-referrer"
              className={`absolute inset-0 w-full h-full object-cover transition-all duration-500 ease-out motion-reduce:transition-none ${
                isShown ? 'opacity-50 scale-100' : 'opacity-0 scale-105'
              }`}
            />
          );
        })}
        {/* Atmospheric cinema scrims for razor-sharp foreground legibility */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#07100c]/96 via-[#07100c]/74 to-[#07100c]/58" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07100c] via-transparent to-[#07100c]/65" />
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background: `radial-gradient(circle at 82% 50%, ${active.accentGlow} 0%, transparent 48%)`,
          }}
        />
      </div>

      {/* Main Split Stage: Left Preview Card + Right Curved Wheel */}
      <div className="relative z-10 h-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-6 lg:py-8 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_440px] xl:grid-cols-[minmax(0,1fr)_490px] gap-6 lg:gap-10 items-center">
        {/* Left Spotlight Preview Stage */}
        <section className="flex flex-col justify-center min-w-0">
          <div className="mb-3.5">
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-[0.08em] text-[#f2f6f4] leading-none">
              SARBERG GAMES
            </h2>
          </div>

          <div className="w-full max-w-[460px] rounded-2xl overflow-hidden bg-[#0a1611]/82 backdrop-blur-md border border-white/12 shadow-[0_28px_72px_rgba(0,0,0,0.65)]">
            {/* Compact Hero Preview Frame */}
            <div className="relative aspect-[16/9] max-h-[215px] w-full overflow-hidden bg-[#060d0a]">
              {!failedImgs[active.id] ? (
                <img
                  key={active.id}
                  src={active.image}
                  alt={active.imageAlt}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedImgs((prev) => ({ ...prev, [active.id]: true }))}
                  className="w-full h-full object-cover animate-broadcast-in motion-reduce:animate-none"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0e261c] to-[#08130f] text-[#9ab6a7]">
                  <ActiveIcon className="w-14 h-14 mb-2 opacity-70" />
                  <span className="font-display text-2xl font-bold text-white">{active.title}</span>
                </div>
              )}

              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a1611] via-[#0a1611]/18 to-transparent"
                aria-hidden="true"
              />

              {/* Subtle bottom accent hairline matching active game */}
              <div
                className="absolute bottom-0 left-0 right-0 h-[2px] transition-colors duration-300"
                style={{ backgroundColor: active.accent }}
                aria-hidden="true"
              />
            </div>

            {/* Preview Copy & Action */}
            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <p
                  className="text-xs font-semibold uppercase tracking-[0.18em] transition-colors duration-300"
                  style={{ color: active.accent }}
                >
                  Game {active.index} · {active.playable ? 'Ready to Play' : 'Upcoming'}
                </p>
                <span className="text-xs font-mono-num text-[#8fa99b]">
                  {selectedIndex + 1} / {WHEEL_GAMES.length}
                </span>
              </div>

              <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white leading-[1.02] tracking-tight mt-1.5 [text-wrap:balance]">
                {active.title}
              </h1>

              <p className="text-sm sm:text-[15px] text-[#c4d6cc] leading-relaxed mt-2.5">
                {active.subtitle}
              </p>

              <p className="text-xs text-[#89a697] mt-3">{active.meta}</p>

              <div className="flex flex-wrap items-center gap-3 mt-5 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => launch(active)}
                  disabled={!active.playable}
                  className={`h-12 px-6 rounded-lg font-display font-extrabold text-xl tracking-wide inline-flex items-center gap-2 whitespace-nowrap transition-all active:scale-[0.98] ${
                    active.playable
                      ? 'text-[#07100c] hover:brightness-105 shadow-lg'
                      : 'bg-white/10 text-[#8fa99b] cursor-not-allowed'
                  }`}
                  style={active.playable ? { backgroundColor: active.accent } : undefined}
                >
                  <span>{active.cta}</span>
                  {active.playable && <ArrowRight className="w-5 h-5" />}
                </button>

                <button
                  type="button"
                  onClick={onOpenDevices}
                  className="h-12 px-4 rounded-lg bg-white/6 hover:bg-white/12 border border-white/12 text-xs font-semibold text-[#dce8e2] whitespace-nowrap transition-colors"
                >
                  {adConnected ? 'Board Connected' : 'Board & Cameras'}
                </button>
              </div>

              <p className="text-[11px] text-[#7c9889] mt-3.5 hidden lg:block">
                Use ↑ / ↓ arrows, mouse wheel, or tap a game on the wheel. Press Enter to launch.
              </p>
            </div>
          </div>
        </section>

        {/* Right Curved Arcade Spinning Wheel (Desktop / Landscape Tablet) */}
        <nav
          aria-label="Game Selector Wheel"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative hidden lg:flex items-center justify-end h-[620px] xl:h-[660px] w-full"
        >
          {/* Subtle decorative circular arc track */}
          <div
            className="pointer-events-none absolute right-[-220px] top-1/2 -translate-y-1/2 w-[620px] h-[620px] rounded-full border border-white/[0.08]"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute right-[-196px] top-1/2 -translate-y-1/2 w-[572px] h-[572px] rounded-full border border-white/[0.04]"
            aria-hidden="true"
          />

          {/* Up / Down quick spin buttons for touchscreen ease */}
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous game"
            className="absolute top-2 right-6 z-[130] w-10 h-10 rounded-full bg-[#0a1611]/85 hover:bg-[#163024] border border-white/14 text-[#dce8e2] flex items-center justify-center backdrop-blur-sm transition-colors"
          >
            <ChevronUp className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next game"
            className="absolute bottom-2 right-6 z-[130] w-10 h-10 rounded-full bg-[#0a1611]/85 hover:bg-[#163024] border border-white/14 text-[#dce8e2] flex items-center justify-center backdrop-blur-sm transition-colors"
          >
            <ChevronDown className="w-5 h-5" />
          </button>

          {/* Curved Wheel Items */}
          <div className="relative w-full h-full">
            {WHEEL_GAMES.map((game, idx) => {
              const offset = getWrappedOffset(idx, selectedIndex, WHEEL_GAMES.length);
              const absOffset = Math.abs(offset);
              const isVisible = absOffset <= VISIBLE_RANGE;
              const isSelected = offset === 0;

              const angleRad = (offset * ANGLE_STEP_DEG * Math.PI) / 180;
              const x = (Math.cos(angleRad) - 1) * ARC_RADIUS_X * 1.45 - (isSelected ? 16 : 0);
              const y = offset * ITEM_STEP_Y;
              const scale = Math.max(0.66, 1.05 - absOffset * 0.125);
              const rotateDeg = offset * 6.5;
              const opacity = !isVisible ? 0 : Math.max(0.24, 1 - absOffset * 0.25);

              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => {
                    if (isSelected) {
                      launch(game);
                    } else {
                      broadcastAudio.unlock();
                      broadcastAudio.tap();
                      setSelectedIndex(idx);
                    }
                  }}
                  style={{
                    transform: `translate3d(${x}px, calc(-50% + ${y}px), 0) rotate(${rotateDeg}deg) scale(${scale})`,
                    opacity,
                    zIndex: 100 - absOffset,
                    pointerEvents: isVisible ? 'auto' : 'none',
                    transformOrigin: 'center right',
                    borderColor: isSelected ? game.accent : 'rgba(255,255,255,0.14)',
                    boxShadow: isSelected
                      ? `0 0 32px ${game.accentGlow}, 0 18px 40px rgba(0,0,0,0.72)`
                      : '0 10px 26px rgba(0,0,0,0.58)',
                  }}
                  className={`absolute top-1/2 right-2 w-[356px] xl:w-[392px] h-[88px] rounded-xl overflow-hidden border bg-[#0b1812]/90 backdrop-blur-md flex items-center text-left transition-[transform,opacity,border-color,box-shadow] duration-200 ease-out motion-reduce:transition-none ${
                    isSelected ? 'border-2' : 'hover:border-white/30'
                  }`}
                >
                  {/* Thumbnail backdrop strip */}
                  <div className="relative w-28 h-full shrink-0 overflow-hidden bg-[#060d0a]">
                    <img
                      src={game.image}
                      alt=""
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${
                        game.playable ? '' : 'grayscale-[45%] brightness-75'
                      }`}
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#0b1812]"
                      aria-hidden="true"
                    />
                  </div>

                  {/* Title & quiet metadata */}
                  <div className="flex-1 min-w-0 px-3.5 py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="text-[11px] font-mono-num font-bold"
                          style={{ color: isSelected ? game.accent : '#89a697' }}
                        >
                          {game.index}
                        </span>
                        <span
                          className={`font-display font-extrabold text-2xl leading-none tracking-tight truncate ${
                            isSelected ? 'text-white' : 'text-[#dce8e2]'
                          }`}
                        >
                          {game.title}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#9ab6a7] truncate mt-1">
                        {game.wheelTag}
                      </div>
                    </div>

                    {isSelected && game.playable && (
                      <ArrowRight
                        className="w-5 h-5 shrink-0"
                        style={{ color: game.accent }}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Mobile / Narrow Tablet Compact Selector Strip */}
        <nav aria-label="Game Selector" className="lg:hidden -mx-4 px-4 pb-4 overflow-x-auto">
          <div className="flex items-stretch gap-2.5 w-max">
            {WHEEL_GAMES.map((game, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => {
                    if (isSelected) launch(game);
                    else {
                      broadcastAudio.unlock();
                      broadcastAudio.tap();
                      setSelectedIndex(idx);
                    }
                  }}
                  style={isSelected ? { borderColor: game.accent } : undefined}
                  className={`w-[164px] shrink-0 rounded-xl overflow-hidden border bg-[#0b1812]/92 text-left transition-colors ${
                    isSelected ? 'border-2' : 'border-white/12'
                  }`}
                >
                  <div className="relative h-20 overflow-hidden bg-[#060d0a]">
                    <img
                      src={game.image}
                      alt=""
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${game.playable ? '' : 'grayscale-[45%] brightness-75'}`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b1812] to-transparent" />
                  </div>
                  <div className="p-2.5 pt-1.5">
                    <div className="font-display font-extrabold text-lg text-white leading-tight truncate">
                      {game.title}
                    </div>
                    <div className="text-[10px] text-[#9ab6a7] truncate mt-0.5">
                      {game.wheelTag}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Subtle launch toast for upcoming modes */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-lg bg-[#0c1a14]/95 border border-[#f5b935]/60 text-sm font-medium text-white shadow-2xl animate-broadcast-in"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
