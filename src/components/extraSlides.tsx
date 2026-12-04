import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { compare, type Profile } from '../lib/compat';
import type { WrappedStats } from '../lib/types';
import { CountUp, EASE, Reveal, Words, type Palette } from './anim';
import type { SlideCtx } from './slides';

export const OOPS: Palette = { bg: '#3b0436', blobs: ['#f472b6', '#a855f7', '#fb7185'], fg: '#ffffff', accent: '#fbcfe8' };
export const ROGUE: Palette = { bg: '#03140f', blobs: ['#059669', '#0891b2', '#65a30d'], fg: '#ffffff', accent: '#6ee7b7' };
export const LOVE: Palette = { bg: '#2e0518', blobs: ['#ec4899', '#f43f5e', '#8b5cf6'], fg: '#ffffff', accent: '#fda4af' };

const stopNav = {
  onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
  onPointerUp: (e: React.PointerEvent) => e.stopPropagation(),
};

function Typewriter({ text, delay, speed = 38 }: { text: string; delay: number; speed?: number }) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? text.length : 0);
  useEffect(() => {
    if (reduce) return;
    setN(0);
    let iv: number | undefined;
    const t = window.setTimeout(() => {
      iv = window.setInterval(() => setN((v) => (v >= text.length ? (window.clearInterval(iv), v) : v + 1)), speed);
    }, delay * 1000);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(iv);
    };
  }, [text, delay, speed, reduce]);
  return (
    <>
      {text.slice(0, n)}
      {n < text.length && <span className="ml-0.5 inline-block h-[1em] w-[0.08em] translate-y-[0.12em] animate-pulse bg-current" />}
    </>
  );
}

/* ---------------- Your most embarrassing questions (pick which to share) ---------------- */
function fmtWhen(t: number) {
  const d = new Date(t);
  return `${d.toLocaleDateString('en', { month: 'short', day: 'numeric' })}, ${d.toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })}`;
}

/** Keep only as many questions as fit on the slide: a one-line bubble costs 1, each wrapped line ~0.4 more. */
function fitQuestions<T extends { text: string }>(all: T[]): T[] {
  const out: T[] = [];
  let used = 0;
  for (const q of all.slice(0, 5)) {
    const lines = Math.ceil(q.text.length / (out.length === 0 ? 24 : 30));
    const cost = 1 + 0.4 * (lines - 1);
    if (out.length > 0 && used + cost > 4.6) break;
    out.push(q);
    used += cost;
  }
  return out;
}

export function Embarrassing({ s, ctx }: { s: WrappedStats; ctx: SlideCtx }) {
  const list = fitQuestions(s.embarrassing);
  const off = new Set(ctx.picks.oops ?? []);
  const allOff = list.every((_, k) => off.has(k));
  const toggle = (k: number) => {
    ctx.pause();
    const next = new Set(off);
    if (next.has(k)) next.delete(k);
    else next.add(k);
    ctx.setPicks('oops', [...next]);
  };
  const top = list[0];

  return (
    <div className="relative flex h-full flex-col px-[6cqw] pb-[9cqw] pt-[19cqw]">
      <Reveal delay={0.1}>
        <p className="text-[3.4cqw] font-semibold uppercase tracking-[0.28em] opacity-70">We need to talk about these</p>
      </Reveal>
      <h2 className="font-display mt-[2.5cqw] text-[8.4cqw] font-extrabold leading-[1.02]">
        <Words text={list.length > 1 ? 'Your most embarrassing questions:' : 'Your most embarrassing question:'} delay={0.3} />
      </h2>

      <div className="mt-[5cqw] flex flex-1 flex-col items-end justify-center gap-[3cqw]">
        {allOff ? (
          <motion.div
            className="m-auto text-center"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15 }}
          >
            <div className="text-[26cqw] leading-none">🤫</div>
            <p className="font-display mt-[3cqw] text-[7.5cqw] font-black">Your secrets are safe.</p>
            <p className="mt-1 text-[3.8cqw] opacity-80">Tap one to bring it back.</p>
          </motion.div>
        ) : null}
        {list.map((q, k) => {
          const hidden = off.has(k);
          if (allOff) return null;
          return (
            <motion.button
              key={q.text}
              {...stopNav}
              {...(hidden ? { 'data-noshare': '' } : {})}
              onClick={() => toggle(k)}
              className="group relative max-w-[94%] text-right"
              initial={{ opacity: 0, scale: 0.6, y: 24 }}
              animate={{ opacity: hidden ? 0.35 : 1, scale: hidden ? 0.94 : 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 240, damping: 18, delay: hidden ? 0 : 1.2 + k * 0.45 }}
              aria-pressed={!hidden}
              aria-label={hidden ? `Show “${q.text}” in shared image` : `Hide “${q.text}” from shared image`}
            >
              {k === 0 && !hidden && (
                <motion.span
                  className="absolute -left-[2cqw] -top-[3.2cqw] z-10 rotate-[-8deg] rounded-full px-[2.6cqw] py-[0.8cqw] text-[2.9cqw] font-bold text-neutral-900"
                  style={{ background: OOPS.accent }}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 12, delay: 1.6 }}
                >
                  🏆 most embarrassing
                </motion.span>
              )}
              <span
                className={`block rounded-[5cqw] rounded-br-[1.5cqw] bg-white px-[4.5cqw] py-[3cqw] font-semibold leading-snug text-neutral-900 shadow-xl transition ${
                  k === 0 ? 'text-[5.4cqw]' : 'text-[4.4cqw]'
                } ${hidden ? 'line-through decoration-2' : ''}`}
              >
                {k === 0 && !hidden ? <Typewriter text={q.text} delay={1.4} speed={30} /> : q.text}
              </span>
              <span className="mt-[1cqw] block text-[2.9cqw] opacity-70">
                {hidden ? 'Hidden from sharing · tap to show' : fmtWhen(q.time)}
                {!hidden && q.count > 1 && (
                  <b className="ml-1" style={{ color: OOPS.accent }}>
                    · asked {q.count}× 💀
                  </b>
                )}
              </span>
            </motion.button>
          );
        })}
      </div>

      {!allOff && (
        <Reveal delay={1.6 + list.length * 0.45} className="mt-[4cqw] flex items-center gap-[3cqw]">
          <span className="text-[10cqw] leading-none">🙈</span>
          <p className="text-[4.2cqw] font-medium leading-snug">
            {top.count > 2 ? 'Asking again won’t change the answer. Probably.' : 'We won’t tell anyone. (You might, though.)'}
          </p>
        </Reveal>
      )}
      <p data-noshare className="mt-[3cqw] text-center text-[3.1cqw] opacity-70">
        Tap a question to hide it from the share image
      </p>
    </div>
  );
}

/* ---------------- When your AI went rogue ---------------- */
export function Rogue({ s, ctx }: { s: WrappedStats; ctx: SlideCtx }) {
  const r = s.rogue;
  const off = new Set(ctx.picks.rogue ?? []);
  const toggle = (k: number) => {
    ctx.pause();
    const next = new Set(off);
    if (next.has(k)) next.delete(k);
    else next.add(k);
    ctx.setPicks('rogue', [...next]);
  };
  const facts = [
    r.nickname && { label: 'It started calling you', big: `“${r.nickname.word}”`, small: `${r.nickname.count} times` },
    r.languageSwitch && { label: 'Then randomly switched to', big: r.languageSwitch.lang, small: `${r.languageSwitch.count} times, unprompted` },
  ].filter(Boolean) as { label: string; big: string; small: string }[];
  const t0 = 1 + facts.length * 0.6;

  return (
    <div className="relative flex h-full flex-col px-[6cqw] pb-[9cqw] pt-[19cqw]">
      <Reveal delay={0.1}>
        <p className="text-[3.4cqw] font-semibold uppercase tracking-[0.28em] opacity-70">Plot twist</p>
      </Reveal>
      <motion.h2
        className="font-display mt-[2.5cqw] text-[10cqw] font-black leading-[0.98]"
        initial={{ opacity: 0 }}
        animate={{
          opacity: [0, 1, 1, 1, 1],
          x: [0, -4, 3, -2, 0],
          textShadow: ['0 0 0 transparent', '3px 0 #f43f5e, -3px 0 #22d3ee', '-2px 0 #f43f5e, 2px 0 #22d3ee', '1px 0 #f43f5e, -1px 0 #22d3ee', '0 0 0 transparent'],
        }}
        transition={{ duration: 0.7, delay: 0.35, times: [0, 0.25, 0.5, 0.75, 1] }}
      >
        {facts.length ? 'Your AI went rogue. 🤖' : 'You had to put your AI in its place.'}
      </motion.h2>

      <div className="mt-[5cqw] flex flex-col gap-[3cqw]">
        {facts.map((f, k) => (
          <motion.div
            key={f.label}
            className="rounded-[5cqw] bg-black/30 p-[4.5cqw] backdrop-blur-md"
            initial={{ opacity: 0, x: k % 2 ? 60 : -60, rotate: k % 2 ? 2 : -2 }}
            animate={{ opacity: 1, x: 0, rotate: k % 2 ? 1 : -1 }}
            transition={{ type: 'spring', stiffness: 140, damping: 15, delay: 1 + k * 0.6 }}
          >
            <p className="text-[3.6cqw] opacity-75">{f.label}</p>
            <p className="font-display text-[11cqw] font-black leading-none" style={{ color: ROGUE.accent }}>
              {f.big}
            </p>
            <p className="mt-1 text-[3.6cqw] font-semibold">{f.small}</p>
          </motion.div>
        ))}
      </div>

      {r.corrections.length > 0 && (
        <>
          <Reveal delay={t0 + 0.2} className="mt-[5cqw] text-[4.4cqw] font-semibold">
            {facts.length ? 'So you had to say:' : 'Actual things you typed:'}
          </Reveal>
          <div className="mt-[2.5cqw] flex flex-col items-end gap-[2.2cqw]">
            {r.corrections.map((q, k) => {
              const hidden = off.has(k);
              return (
                <motion.button
                  key={q.text}
                  {...stopNav}
                  {...(hidden ? { 'data-noshare': '' } : {})}
                  onClick={() => toggle(k)}
                  className="max-w-[92%] text-right"
                  initial={{ opacity: 0, scale: 0.6, y: 20 }}
                  animate={{ opacity: hidden ? 0.35 : 1, scale: hidden ? 0.94 : 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 240, damping: 18, delay: hidden ? 0 : t0 + 0.5 + k * 0.35 }}
                  aria-pressed={!hidden}
                  aria-label={hidden ? `Show “${q.text}” in shared image` : `Hide “${q.text}” from shared image`}
                >
                  <span
                    className={`block rounded-[4.5cqw] rounded-br-[1.4cqw] bg-white px-[4cqw] py-[2.5cqw] text-[4.4cqw] font-semibold leading-snug text-neutral-900 ${
                      hidden ? 'line-through decoration-2' : ''
                    }`}
                  >
                    {q.text}
                    {q.count > 1 && !hidden && <span className="ml-1.5 text-[3.4cqw] text-rose-600">×{q.count}</span>}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </>
      )}

      <div className="mt-auto pt-[4cqw]">
        {r.correctionCount > 0 && (
          <Reveal delay={t0 + 0.8 + r.corrections.length * 0.35} className="text-[4.4cqw] leading-snug">
            You corrected your AI <b style={{ color: ROGUE.accent }}>{r.correctionCount}</b>{' '}
            {r.correctionCount === 1 ? 'time' : 'times'} this year. It's learning. Slowly.
          </Reveal>
        )}
        {r.corrections.length > 0 && (
          <p data-noshare className="mt-[2.5cqw] text-center text-[3.1cqw] opacity-70">
            Tap a message to hide it from the share image
          </p>
        )}
      </div>
    </div>
  );
}

/* ---------------- AI compatibility ---------------- */
export function Compatibility({ me, them }: { me: Profile; them: Profile }) {
  const c = compare(me, them);
  const R = 42;
  const C = 2 * Math.PI * R;
  return (
    <div className="relative flex h-full flex-col items-center px-[7cqw] pb-[9cqw] pt-[19cqw] text-center">
      <Reveal delay={0.1}>
        <p className="text-[3.6cqw] font-semibold uppercase tracking-[0.28em] opacity-70">AI compatibility</p>
      </Reveal>

      <div className="mt-[4cqw] flex items-center justify-center gap-[3cqw]">
        <motion.div
          className="flex flex-col items-center"
          initial={{ x: -120, opacity: 0, rotate: -20 }}
          animate={{ x: 0, opacity: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 120, damping: 12, delay: 0.4 }}
        >
          <span className="text-[16cqw] leading-none">{me.emoji}</span>
          <span className="mt-1 text-[3.6cqw] font-semibold opacity-85">You</span>
        </motion.div>
        <motion.span
          className="text-[10cqw]"
          initial={{ scale: 0 }}
          animate={{ scale: [0, 1.5, 1] }}
          transition={{ duration: 0.6, delay: 1 }}
        >
          💞
        </motion.span>
        <motion.div
          className="flex flex-col items-center"
          initial={{ x: 120, opacity: 0, rotate: 20 }}
          animate={{ x: 0, opacity: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 120, damping: 12, delay: 0.4 }}
        >
          <span className="text-[16cqw] leading-none">{them.emoji || '🙂'}</span>
          <span className="mt-1 max-w-[30cqw] truncate text-[3.6cqw] font-semibold opacity-85">{them.name}</span>
        </motion.div>
      </div>

      <div className="relative mt-[4cqw] grid size-[48cqw] place-items-center">
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
          <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="7" />
          <motion.circle
            cx="50"
            cy="50"
            r={R}
            fill="none"
            stroke={LOVE.accent}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={C}
            initial={{ strokeDashoffset: C }}
            animate={{ strokeDashoffset: C * (1 - c.score / 100) }}
            transition={{ duration: 2, delay: 1.4, ease: EASE }}
          />
        </svg>
        <div className="font-display text-[12.5cqw] font-black leading-none">
          <CountUp value={c.score} delay={1.4} duration={2} />%
        </div>
      </div>

      <Reveal delay={3.2} className="font-display mt-[4cqw] text-[6.2cqw] font-extrabold leading-tight">
        {c.verdict}
      </Reveal>

      <div className="mt-[5cqw] grid w-full grid-cols-2 gap-x-[5cqw] gap-y-[3cqw] text-left">
        {c.parts.map((p, k) => (
          <div key={p.label}>
            <div className="flex justify-between text-[3.3cqw] font-semibold">
              <span className="opacity-75">{p.label}</span>
              <span>{Math.round(p.value * 100)}%</span>
            </div>
            <div className="mt-1 h-[1.6cqw] overflow-hidden rounded-full bg-white/15">
              <motion.div
                className="h-full rounded-full bg-white"
                style={{ transformOrigin: 'left' }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: Math.max(0.03, p.value) }}
                transition={{ duration: 1.1, delay: 3.6 + k * 0.12, ease: EASE }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-auto flex flex-wrap justify-center gap-[2cqw] pt-[4cqw]">
        {c.highlights.map((h, k) => (
          <motion.span
            key={h}
            className="rounded-full bg-black/25 px-[3.5cqw] py-[1.8cqw] text-[3.3cqw] font-semibold backdrop-blur"
            initial={{ opacity: 0, y: 16, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 16, delay: 4.4 + k * 0.15 }}
          >
            {h}
          </motion.span>
        ))}
      </div>
    </div>
  );
}
