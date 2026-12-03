import { animate, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';

export const EASE = [0.22, 1, 0.36, 1] as const; // expo-out: fast start, soft landing

export interface Palette {
  bg: string;
  blobs: [string, string, string];
  fg: string;
  accent: string;
}

/** Full-bleed animated gradient. Colors morph when the palette changes. */
export function Backdrop({ palette, className = '' }: { palette: Palette; className?: string }) {
  const reduce = useReducedMotion();
  const blobs = [
    { size: '85%', x: ['-20%', '10%', '-20%'], y: ['-15%', '20%', '-15%'], left: '-10%', top: '-10%', dur: 14 },
    { size: '75%', x: ['15%', '-15%', '15%'], y: ['10%', '-15%', '10%'], left: '40%', top: '35%', dur: 17 },
    { size: '60%', x: ['0%', '25%', '0%'], y: ['25%', '-5%', '25%'], left: '-5%', top: '55%', dur: 12 },
  ];
  return (
    <motion.div
      className={`grain absolute inset-0 overflow-hidden ${className}`}
      animate={{ backgroundColor: palette.bg }}
      transition={{ duration: 0.9, ease: EASE }}
    >
      {blobs.map((b, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{ width: b.size, aspectRatio: '1', left: b.left, top: b.top, filter: 'blur(70px)', opacity: 0.85 }}
          animate={{
            backgroundColor: palette.blobs[i],
            ...(reduce ? {} : { x: b.x, y: b.y, scale: [1, 1.15, 1] }),
          }}
          transition={{
            backgroundColor: { duration: 0.9, ease: EASE },
            default: { duration: b.dur, repeat: Infinity, ease: 'easeInOut' },
          }}
        />
      ))}
    </motion.div>
  );
}

/** Fades + lifts + unblurs into place. */
export function Reveal({
  children,
  delay = 0,
  y = 28,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, filter: 'blur(10px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.9, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/** Each word slides up from behind a mask — the signature "story" headline move. */
export function Words({
  text,
  delay = 0,
  stagger = 0.06,
  className = '',
}: {
  text: string;
  delay?: number;
  stagger?: number;
  className?: string;
}) {
  return (
    <span className={className} aria-label={text}>
      {text.split(' ').map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-bottom" aria-hidden>
          <motion.span
            className="inline-block"
            initial={{ y: '110%', rotate: 6 }}
            animate={{ y: '0%', rotate: 0 }}
            transition={{ duration: 0.85, delay: delay + i * stagger, ease: EASE }}
          >
            {w}
            {' '}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/** Number that rolls up to its value. */
export function CountUp({
  value,
  delay = 0,
  duration = 1.8,
  format = (n: number) => Math.round(n).toLocaleString(),
}: {
  value: number;
  delay?: number;
  duration?: number;
  format?: (n: number) => string;
}) {
  const [n, setN] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return setN(value);
    const c = animate(0, value, { duration, delay, ease: EASE, onUpdate: setN });
    return () => c.stop();
  }, [value, delay, duration, reduce]);
  return <span className="tabular-nums">{format(n)}</span>;
}

/** Font size (in cqw) so a heavy display string fits the card width. */
export function fitSize(text: string, max = 30, width = 86, charEm = 0.64) {
  return Math.min(max, width / (Math.max(text.length, 1) * charEm));
}
