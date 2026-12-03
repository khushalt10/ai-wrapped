import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { track } from '@vercel/analytics';
import { music } from '../lib/music';
import { nodeToFile, shareFile } from '../lib/share';
import type { Profile } from '../lib/compat';
import type { WrappedStats } from '../lib/types';
import { Backdrop, EASE } from './anim';
import { buildSlides } from './slides';

interface Props {
  stats: WrappedStats;
  years: number[];
  onYear: (y: number) => void;
  onExit: () => void;
  friend: Profile | null;
}

export function Story({ stats, years, onYear, onExit, friend }: Props) {
  const slides = useMemo(() => buildSlides(stats, friend), [stats, friend]);
  const [picks, setPicksState] = useState<Record<string, number[]>>({});
  const [i, setI] = useState(0);
  const [run, setRun] = useState(0); // bumps to restart the current slide
  const [held, setHeld] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const paused = held || userPaused;
  const slide = slides[Math.min(i, slides.length - 1)];
  const last = slides.length - 1;

  useEffect(() => {
    setI(0);
    setRun((r) => r + 1);
    setPicksState({});
  }, [stats]);

  // soundtrack
  const audio = useSyncExternalStore(
    (cb) => music.subscribe(cb),
    () => `${music.muted ? 1 : 0}${music.blocked ? 1 : 0}`,
  );
  const muted = audio[0] === '1';
  const blocked = audio[1] === '1';
  useEffect(() => {
    music.start();
    return () => music.stop();
  }, []);
  useEffect(() => {
    music.section(slide.id);
    if (slide.duration === Infinity) track('story_completed');
  }, [slide.id, run]);
  useEffect(() => {
    music.muffle(paused);
  }, [paused]);

  const next = useCallback(() => setI((v) => Math.min(v + 1, last)), [last]);
  const prev = useCallback(() => {
    setI((v) => {
      if (v === 0) setRun((r) => r + 1);
      return Math.max(v - 1, 0);
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      music.unlock();
      if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === ' ') {
        e.preventDefault();
        setUserPaused((p) => !p);
      } else if (e.key === 'Escape') onExit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, onExit]);

  // Tap left/right to navigate, press and hold anywhere to pause.
  const holdTimer = useRef<number | undefined>(undefined);
  const wasHeld = useRef(false);
  const onDown = (e: React.PointerEvent) => {
    music.unlock();
    if (e.button !== 0) return;
    wasHeld.current = false;
    holdTimer.current = window.setTimeout(() => {
      wasHeld.current = true;
      setHeld(true);
    }, 220);
  };
  const onUp = (e: React.PointerEvent) => {
    window.clearTimeout(holdTimer.current);
    if (wasHeld.current) {
      wasHeld.current = false;
      setHeld(false);
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    if (e.clientX - r.left < r.width * 0.3) prev();
    else next();
  };
  const onCancel = () => {
    window.clearTimeout(holdTimer.current);
    wasHeld.current = false;
    setHeld(false);
  };

  const ctx = {
    replay: () => {
      setI(0);
      setRun((r) => r + 1);
    },
    exit: onExit,
    years,
    setYear: onYear,
    picks,
    setPicks: (key: string, off: number[]) => setPicksState((p) => ({ ...p, [key]: off })),
    pause: () => setUserPaused(true),
    friend,
  };

  const frame = useRef<HTMLDivElement>(null);
  const [sharing, setSharing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const shareSlide = async () => {
    if (!frame.current || sharing) return;
    setSharing(true);
    setUserPaused(true);
    try {
      const file = await nodeToFile(frame.current, `ai-wrapped-${stats.year}-${slide.id}.png`, 2.5);
      const r = await shareFile(file, `My ${stats.year} AI Wrapped`);
      track('slide_shared', { slide: slide.id, result: r });
      if (r === 'downloaded') setToast('Saved to your downloads');
    } catch {
      setToast('Couldn’t create the image');
    } finally {
      setSharing(false);
      setUserPaused(false);
      setTimeout(() => setToast(null), 2200);
    }
  };

  const stopNav = { onPointerDown: (e: React.PointerEvent) => e.stopPropagation(), onPointerUp: (e: React.PointerEvent) => e.stopPropagation() };

  return (
    <div className="fixed inset-0 flex items-center justify-center overflow-hidden bg-black">
      {/* ambient glow behind the phone frame on desktop */}
      <Backdrop palette={slide.palette} className="scale-125 opacity-60 blur-3xl" />

      <motion.div
        ref={frame}
        className="@container relative h-[100dvh] w-full touch-none select-none overflow-hidden sm:aspect-[9/16] sm:h-[min(94dvh,900px)] sm:w-auto sm:rounded-[32px] sm:shadow-[0_40px_120px_-20px_rgba(0,0,0,0.8)] sm:ring-1 sm:ring-white/10"
        initial={{ opacity: 0, scale: 0.94, y: 30 }}
        animate={{ color: slide.palette.fg, opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={onCancel}
        onPointerLeave={onCancel}
        onContextMenu={(e) => e.preventDefault()}
      >
        <Backdrop palette={slide.palette} />

        <AnimatePresence initial={false}>
          <motion.div
            key={`${slide.id}-${run}`}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.08, filter: 'blur(12px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.92, filter: 'blur(12px)' }}
            transition={{ duration: 0.55, ease: EASE }}
          >
            {slide.render(ctx)}
          </motion.div>
        </AnimatePresence>

        {/* progress + controls */}
        <div data-noshare className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/25 to-transparent px-3 pb-6 pt-3">
          <div className="flex gap-1">
            {slides.map((s, k) => (
              <div key={s.id} className="relative h-[3px] flex-1 overflow-hidden rounded-full">
                <div className="absolute inset-0 bg-current opacity-30" />
                {(k < i || (k === i && s.duration === Infinity)) && <div className="absolute inset-0 bg-current" />}
                {k === i && s.duration !== Infinity && (
                  <div
                    key={run}
                    className="bar-fill absolute inset-0 bg-current"
                    style={{ animationDuration: `${s.duration}ms`, animationPlayState: paused ? 'paused' : 'running' }}
                    onAnimationEnd={next}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="font-display text-sm font-extrabold tracking-tight opacity-90">AI Wrapped</span>
            <div className="pointer-events-auto flex gap-1" {...stopNav}>
              <IconBtn label="Share this slide" onClick={shareSlide}>
                {sharing ? (
                  <path d="M12 4a8 8 0 1 0 8 8h-2a6 6 0 1 1-6-6z">
                    <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="0.8s" repeatCount="indefinite" />
                  </path>
                ) : (
                  <path d="M18 22q-1.3 0-2.1-.9T15 19q0-.2.1-.7l-7-4.1q-.4.4-1 .6T6 15q-1.3 0-2.1-.9T3 12t.9-2.1T6 9q.6 0 1.1.2t1 .6l7-4.1-.1-.3V5q0-1.3.9-2.1T18 2t2.1.9T21 5t-.9 2.1T18 8q-.6 0-1.1-.2t-1-.6l-7 4.1.1.7-.1.7 7 4.1q.4-.4 1-.6T18 16q1.3 0 2.1.9T21 19t-.9 2.1T18 22" />
                )}
              </IconBtn>
              <IconBtn label={muted ? 'Unmute music' : 'Mute music'} onClick={() => music.setMuted(!muted)}>
                {muted ? (
                  <path d="M16.5 12A4.5 4.5 0 0 0 14 8v2.2l2.5 2.5zM19 12q0 1.4-.6 2.6l1.5 1.5Q21 14.2 21 12q0-3.4-2-6.1T14 3.2v2.1q2.2.7 3.6 2.6T19 12M4.3 3 3 4.3 7.7 9H3v6h4l5 5v-6.7l4.3 4.3q-1 .8-2.3 1.2v2.1q2.1-.5 3.7-1.8l2 2 1.3-1.3zM12 4 9.9 6.1 12 8.2z" />
                ) : (
                  <path d="M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8q1.1-.5 1.8-1.6t.7-2.4M14 3.2v2.1q2.2.7 3.6 2.6T19 12t-1.4 4.1-3.6 2.6v2.1q3-.7 5-3.1t2-5.7-2-5.7-5-3.1" />
                )}
              </IconBtn>
              <IconBtn label={userPaused ? 'Play' : 'Pause'} onClick={() => setUserPaused((p) => !p)}>
                {userPaused ? <path d="M8 5v14l11-7z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}
              </IconBtn>
              <IconBtn label="Close" onClick={onExit}>
                <path d="M6.4 5 5 6.4 10.6 12 5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6z" />
              </IconBtn>
            </div>
          </div>
        </div>

        {slide.duration !== Infinity && (
          <div className="pointer-events-none absolute inset-x-0 bottom-[2.2cqw] z-10 text-center text-[2.6cqw] font-semibold uppercase tracking-[0.3em] opacity-40">
            AI Wrapped {stats.year}
          </div>
        )}

        <AnimatePresence>
          {blocked && !muted && (
            <motion.div
              data-noshare
              className="pointer-events-none absolute inset-x-0 top-[17cqw] z-30 mx-auto flex w-max items-center gap-2 rounded-full bg-black/55 px-4 py-2 text-sm font-semibold text-white backdrop-blur"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <motion.span animate={{ scale: [1, 1.25, 1] }} transition={{ duration: 1.2, repeat: Infinity }}>
                🔊
              </motion.span>
              Tap for sound
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {toast && (
            <motion.div
              data-noshare
              className="absolute inset-x-0 bottom-[12cqw] z-30 mx-auto w-max rounded-full bg-black/70 px-4 py-2 text-sm font-medium text-white backdrop-blur"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {held && (
            <motion.div
              data-noshare
              className="pointer-events-none absolute inset-0 z-10 bg-black/20"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

function IconBtn({ children, label, onClick }: { children: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button aria-label={label} onClick={onClick} className="grid size-9 place-items-center rounded-full transition hover:bg-white/15">
      <svg viewBox="0 0 24 24" className="size-5 fill-current">
        {children}
      </svg>
    </button>
  );
}
