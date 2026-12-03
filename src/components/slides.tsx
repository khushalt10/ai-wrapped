import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { SOURCE_COLOR, SOURCE_LABEL, type WrappedStats } from '../lib/types';
import { CountUp, EASE, Reveal, Words, fitSize, type Palette } from './anim';
import { Summary } from './Summary';
import { Compatibility, Embarrassing, LOVE, OOPS, ROGUE, Rogue } from './extraSlides';
import { toProfile, type Profile } from '../lib/compat';
import { MONTHS, compact, fmtHour } from '../lib/format';

export interface SlideCtx {
  replay: () => void;
  exit: () => void;
  years: number[];
  setYear: (y: number) => void;
  /** per-slide indexes the user hid from sharing */
  picks: Record<string, number[]>;
  setPicks: (key: string, off: number[]) => void;
  pause: () => void;
  friend: Profile | null;
}

export interface Slide {
  id: string;
  palette: Palette;
  duration: number; // ms; Infinity = stays until the user acts
  render: (ctx: SlideCtx) => ReactNode;
}

const P = {
  intro: { bg: '#0a0a12', blobs: ['#6d28d9', '#db2777', '#0891b2'], fg: '#ffffff', accent: '#f0abfc' },
  convs: { bg: '#1d0b3a', blobs: ['#f97316', '#ec4899', '#7c3aed'], fg: '#ffffff', accent: '#fdba74' },
  words: { bg: '#052e1c', blobs: ['#16a34a', '#a3e635', '#0d9488'], fg: '#ffffff', accent: '#d9f99d' },
  sources: { bg: '#0b1020', blobs: ['#1d4ed8', '#0f766e', '#c2410c'], fg: '#ffffff', accent: '#93c5fd' },
  topics: { bg: '#3b0418', blobs: ['#e11d48', '#f59e0b', '#9333ea'], fg: '#ffffff', accent: '#fecdd3' },
  hours: { bg: '#04131f', blobs: ['#0ea5e9', '#6366f1', '#0f766e'], fg: '#ffffff', accent: '#7dd3fc' },
  day: { bg: '#2a0a02', blobs: ['#ea580c', '#dc2626', '#facc15'], fg: '#ffffff', accent: '#fed7aa' },
  months: { bg: '#100c2e', blobs: ['#4f46e5', '#c026d3', '#2563eb'], fg: '#ffffff', accent: '#c4b5fd' },
  polite: { bg: '#fde68a', blobs: ['#fb7185', '#fbbf24', '#f9a8d4'], fg: '#1c1917', accent: '#9f1239' },
  longest: { bg: '#0c0a09', blobs: ['#92400e', '#be123c', '#1e3a8a'], fg: '#ffffff', accent: '#fcd34d' },
  age: { bg: '#042f2e', blobs: ['#14b8a6', '#facc15', '#22d3ee'], fg: '#ffffff', accent: '#fde047' },
  animal: { bg: '#1a0b2e', blobs: ['#16a34a', '#9333ea', '#f59e0b'], fg: '#ffffff', accent: '#bef264' },
  arche: { bg: '#050505', blobs: ['#a21caf', '#2563eb', '#e11d48'], fg: '#ffffff', accent: '#f5d0fe' },
  summary: { bg: '#0a0a12', blobs: ['#7c3aed', '#0891b2', '#db2777'], fg: '#ffffff', accent: '#f0abfc' },
} satisfies Record<string, Palette>;

/* ---------- layout primitives ---------- */
const Frame = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`relative flex h-full flex-col px-[7cqw] pb-[9cqw] pt-[20cqw] ${className}`}>{children}</div>
);
const Kicker = ({ children, delay = 0.1 }: { children: ReactNode; delay?: number }) => (
  <Reveal delay={delay}>
    <p className="text-[3.6cqw] font-semibold uppercase tracking-[0.28em] opacity-70">{children}</p>
  </Reveal>
);
const Lead = ({ text, delay = 0.2, className = '' }: { text: string; delay?: number; className?: string }) => (
  <h2 className={`font-display text-[9cqw] font-extrabold leading-[1.02] ${className}`}>
    <Words text={text} delay={delay} />
  </h2>
);
const Huge = ({ value, delay, suffix = '', color }: { value: number; delay: number; suffix?: string; color?: string }) => {
  const final = value.toLocaleString() + suffix;
  return (
    <motion.div
      className="font-display font-black leading-[0.88]"
      style={{ fontSize: `${fitSize(final, 34)}cqw`, color }}
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 140, damping: 16, delay }}
    >
      <CountUp value={value} delay={delay} />
      {suffix}
    </motion.div>
  );
};

/* ---------- slides ---------- */
function Intro({ s }: { s: WrappedStats }) {
  const year = String(s.year);
  return (
    <Frame className="justify-between">
      <Kicker>AI Wrapped</Kicker>
      <div className="font-display font-black leading-[0.8]" style={{ fontSize: `${fitSize(year, 40)}cqw` }}>
        {year.split('').map((d, i) => (
          <motion.span
            key={i}
            className="inline-block"
            initial={{ y: '70%', opacity: 0, rotate: i % 2 ? 14 : -14, scale: 0.5 }}
            animate={{ y: '0%', opacity: 1, rotate: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 170, damping: 13, delay: 0.35 + i * 0.12 }}
          >
            {d}
          </motion.span>
        ))}
      </div>
      <div>
        <Lead text="Your year of asking, wondering and overthinking." delay={1.05} />
        <Reveal delay={1.9} className="mt-[6cqw] flex flex-wrap gap-2">
          {s.sources.map((x) => (
            <span key={x.source} className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[3.4cqw] font-medium backdrop-blur">
              <span className="size-2 rounded-full" style={{ background: SOURCE_COLOR[x.source] }} />
              {SOURCE_LABEL[x.source]}
            </span>
          ))}
        </Reveal>
      </div>
    </Frame>
  );
}

function Conversations({ s }: { s: WrappedStats }) {
  const perDay = s.activeDays ? Math.round(s.userMessages / s.activeDays) : 0;
  return (
    <Frame className="justify-center gap-[5cqw]">
      <Lead text="This year you started" />
      <Huge value={s.conversations} delay={0.7} color={P.convs.accent} />
      <Lead text="conversations with AI." delay={1.1} />
      <Reveal delay={2.4} className="mt-[4cqw] max-w-[85%] text-[4.6cqw] leading-snug opacity-85">
        You sent <b>{s.userMessages.toLocaleString()}</b> messages across <b>{s.activeDays}</b> days — about{' '}
        <b>{perDay}</b> every day you showed up.
      </Reveal>
    </Frame>
  );
}

function WordsSlide({ s }: { s: WrappedStats }) {
  const novels = s.aiWords / 90_000;
  return (
    <Frame className="justify-center gap-[4cqw]">
      <Lead text="You typed" />
      <Huge value={s.userWords} delay={0.5} color={P.words.accent} />
      <Lead text="words to your AI." delay={0.9} />
      <motion.div
        className="mt-[8cqw] rounded-3xl bg-black/25 p-[6cqw] backdrop-blur-md"
        initial={{ opacity: 0, y: 60, rotate: -3 }}
        animate={{ opacity: 1, y: 0, rotate: -1.5 }}
        transition={{ duration: 1, delay: 2.2, ease: EASE }}
      >
        <p className="text-[4.2cqw] opacity-80">It wrote back</p>
        <p className="font-display text-[11cqw] font-black leading-none" style={{ color: P.words.accent }}>
          {compact(s.aiWords)} words
        </p>
        <p className="mt-2 text-[4.2cqw] opacity-80">
          {novels >= 1
            ? `That's ${novels >= 10 ? Math.round(novels) : novels.toFixed(1)} novels' worth of answers.`
            : `That's ${Math.max(1, Math.round(s.aiWords / 300))} pages of answers.`}
        </p>
      </motion.div>
    </Frame>
  );
}

function Sources({ s }: { s: WrappedStats }) {
  if (s.sources.length === 1) {
    const only = s.sources[0].source;
    return (
      <Frame className="justify-center gap-[6cqw]">
        <Lead text="Loyal to just one." />
        <motion.div
          className="font-display font-black leading-none"
          style={{ fontSize: `${fitSize(SOURCE_LABEL[only], 26)}cqw`, color: SOURCE_COLOR[only] }}
          initial={{ opacity: 0, scale: 0.6, filter: 'blur(20px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 1.1, delay: 0.8, ease: EASE }}
        >
          {SOURCE_LABEL[only]}
        </motion.div>
        <Reveal delay={1.8} className="text-[4.6cqw] opacity-85">
          every single one of your {s.conversations.toLocaleString()} chats.
          {s.models[0] && (
            <>
              {' '}Favourite model: <b>{s.models[0].name}</b>.
            </>
          )}
        </Reveal>
      </Frame>
    );
  }
  return (
    <Frame className="justify-center gap-[8cqw]">
      <Lead text="Your AI lineup." />
      <div className="flex flex-col gap-[6cqw]">
        {s.sources.map((x, i) => (
          <div key={x.source}>
            <Reveal delay={0.7 + i * 0.25} y={16} className="mb-2 flex items-end justify-between">
              <span className="font-display text-[7cqw] font-extrabold">{SOURCE_LABEL[x.source]}</span>
              <span className="font-display text-[7cqw] font-black" style={{ color: SOURCE_COLOR[x.source] }}>
                <CountUp value={x.share * 100} delay={0.8 + i * 0.25} duration={1.4} />%
              </span>
            </Reveal>
            <div className="h-[3.2cqw] overflow-hidden rounded-full bg-white/10">
              <motion.div
                className="h-full rounded-full"
                style={{ background: SOURCE_COLOR[x.source], transformOrigin: 'left' }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: x.share }}
                transition={{ duration: 1.4, delay: 0.8 + i * 0.25, ease: EASE }}
              />
            </div>
            <Reveal delay={1.2 + i * 0.25} y={8} className="mt-1.5 text-[3.4cqw] opacity-60">
              {x.conversations.toLocaleString()} chats · {x.messages.toLocaleString()} messages
            </Reveal>
          </div>
        ))}
      </div>
      {s.models[0] && (
        <Reveal delay={2.2} className="text-[4.2cqw] opacity-80">
          Most-used model: <b>{s.models[0].name}</b>
        </Reveal>
      )}
    </Frame>
  );
}

function Topics({ s }: { s: WrappedStats }) {
  const loop = [...s.keywords, ...s.keywords];
  return (
    <Frame className="gap-[7cqw]">
      <Lead text="What you couldn't stop talking about." />
      <ol className="flex flex-col gap-[3.5cqw]">
        {s.topics.map((t, i) => (
          <motion.li
            key={t.name}
            className="flex items-center gap-[4cqw]"
            initial={{ opacity: 0, x: 80 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 1 + i * 0.18, ease: EASE }}
          >
            <span
              className="font-display w-[11cqw] font-black leading-none"
              style={{ fontSize: i === 0 ? '13cqw' : '9cqw', color: i === 0 ? P.topics.accent : undefined, opacity: i === 0 ? 1 : 0.55 }}
            >
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display truncate font-extrabold leading-tight" style={{ fontSize: i === 0 ? '8cqw' : '6cqw' }}>
                {t.name}
              </p>
              <p className="text-[3.4cqw] opacity-65">
                {Math.round(t.share * 100)}% · {t.count.toLocaleString()} chats
              </p>
            </div>
          </motion.li>
        ))}
      </ol>
      {s.keywords.length > 3 && (
        <Reveal delay={2.4} className="mt-auto -mx-[7cqw] overflow-hidden">
          <motion.div
            className="flex w-max gap-3 whitespace-nowrap"
            animate={{ x: ['0%', '-50%'] }}
            transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
          >
            {loop.map((k, i) => (
              <span key={i} className="rounded-full border border-white/25 px-4 py-1.5 text-[3.6cqw] font-medium">
                {k}
              </span>
            ))}
          </motion.div>
        </Reveal>
      )}
    </Frame>
  );
}

function Hours({ s }: { s: WrappedStats }) {
  const max = Math.max(...s.hours, 1);
  const night = Math.round(s.nightOwlShare * 100);
  return (
    <Frame className="gap-[4cqw]">
      <Lead text="You're most curious at" />
      <motion.div
        className="font-display font-black leading-[0.9]"
        style={{ fontSize: '26cqw', color: P.hours.accent }}
        initial={{ opacity: 0, y: 40, filter: 'blur(16px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 1, delay: 0.8, ease: EASE }}
      >
        {fmtHour(s.peakHour)}
      </motion.div>
      <div className="mt-auto">
        <div className="flex h-[38cqw] items-end gap-[0.8cqw]">
          {s.hours.map((v, h) => (
            <motion.div
              key={h}
              className="flex-1 rounded-t-[1cqw]"
              style={{
                height: `${Math.max(4, (v / max) * 100)}%`,
                transformOrigin: 'bottom',
                background: h === s.peakHour ? P.hours.accent : 'rgba(255,255,255,0.28)',
              }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.9, delay: 1.3 + h * 0.035, ease: EASE }}
            />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[3cqw] opacity-60">
          <span>12a</span>
          <span>6a</span>
          <span>12p</span>
          <span>6p</span>
          <span>11p</span>
        </div>
        <Reveal delay={2.6} className="mt-[6cqw] text-[4.6cqw] leading-snug opacity-90">
          {night >= 8 ? (
            <>
              <b>{night}%</b> of your messages were sent between midnight and 5 AM. Go to sleep.
            </>
          ) : (
            <>A daytime thinker — only {night}% of your chats happened after midnight.</>
          )}
        </Reveal>
      </div>
    </Frame>
  );
}

function BusiestDay({ s }: { s: WrappedStats }) {
  const d = new Date(s.busiestDay.date);
  const month = d.toLocaleDateString('en', { month: 'long', timeZone: 'UTC' });
  const day = d.getUTCDate();
  return (
    <Frame className="gap-[3cqw]">
      <Lead text="Your biggest day was" />
      <div className="mt-[4cqw]">
        <Reveal delay={0.8} className="font-display text-[13cqw] font-extrabold leading-none" y={30}>
          {month}
        </Reveal>
        <motion.div
          className="font-display font-black leading-[0.85]"
          style={{ fontSize: '52cqw', color: P.day.accent }}
          initial={{ opacity: 0, scale: 1.6, filter: 'blur(24px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 1.1, delay: 1.1, ease: EASE }}
        >
          {day}
        </motion.div>
      </div>
      <Reveal delay={2} className="text-[5cqw] leading-snug">
        <b>{s.busiestDay.messages}</b> messages in a single day.{' '}
        {s.busiestDay.messages >= 25 ? 'Everything okay?' : s.busiestDay.messages >= 8 ? 'Something was on your mind.' : 'Your most curious day.'}
      </Reveal>
      <div className="mt-auto grid grid-cols-2 gap-3">
        {[
          { k: 'Longest streak', v: `${s.longestStreak} days` },
          { k: 'Days with AI', v: `${s.activeDays}` },
        ].map((x, i) => (
          <motion.div
            key={x.k}
            className="rounded-2xl bg-black/25 p-[4cqw] backdrop-blur-md"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 2.7 + i * 0.15, ease: EASE }}
          >
            <p className="text-[3.3cqw] opacity-70">{x.k}</p>
            <p className="font-display text-[8cqw] font-black leading-tight">{x.v}</p>
          </motion.div>
        ))}
      </div>
    </Frame>
  );
}

function Months({ s }: { s: WrappedStats }) {
  const max = Math.max(...s.months, 1);
  return (
    <Frame className="gap-[4cqw]">
      <Lead text="You peaked in" />
      <motion.div
        className="font-display font-black leading-none"
        style={{ fontSize: `${fitSize(MONTHS[s.topMonth], 24)}cqw`, color: P.months.accent }}
        initial={{ opacity: 0, x: -40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 1, delay: 0.7, ease: EASE }}
      >
        {MONTHS[s.topMonth]}
      </motion.div>
      <Reveal delay={1.2} className="text-[4.4cqw] opacity-80">
        {s.months[s.topMonth].toLocaleString()} messages that month.
      </Reveal>
      <div className="mt-auto flex h-[60cqw] items-end gap-[1.6cqw]">
        {s.months.map((v, m) => (
          <div key={m} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
            <motion.div
              className="w-full rounded-[1.6cqw]"
              style={{
                height: `${Math.max(3, (v / max) * 100)}%`,
                transformOrigin: 'bottom',
                background: m === s.topMonth ? P.months.accent : 'rgba(255,255,255,0.22)',
              }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ type: 'spring', stiffness: 90, damping: 15, delay: 1.4 + m * 0.07 }}
            />
            <span className="text-[3cqw] font-semibold opacity-60">{MONTHS[m][0]}</span>
          </div>
        ))}
      </div>
    </Frame>
  );
}

function Polite({ s }: { s: WrappedStats }) {
  const total = s.please + s.thanks;
  return (
    <Frame className="justify-center gap-[4cqw]">
      <Lead text="You said “please”" />
      <Huge value={s.please} delay={0.6} color={P.polite.accent} />
      <Lead text={`times, and “thank you” ${s.thanks.toLocaleString()} more.`} delay={1.1} />
      <motion.p
        className="mt-[8cqw] max-w-[90%] rounded-3xl bg-white/45 p-[5cqw] text-[4.8cqw] font-medium leading-snug backdrop-blur"
        initial={{ opacity: 0, scale: 0.85, rotate: 4 }}
        animate={{ opacity: 1, scale: 1, rotate: 1.5 }}
        transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 2.4 }}
      >
        {total >= 20
          ? 'When the machines take over, they’ll remember you kindly.'
          : total > 0
            ? 'Polite… occasionally. The machines are taking notes.'
            : 'Not once. The machines have noted this.'}
      </motion.p>
    </Frame>
  );
}

function Longest({ s }: { s: WrappedStats }) {
  const c = s.longestConversation!;
  return (
    <Frame className="justify-center gap-[6cqw]">
      <Kicker>Your longest conversation</Kicker>
      <div className="relative">
        <motion.span
          className="font-display absolute -left-[2cqw] -top-[16cqw] text-[40cqw] font-black leading-none"
          style={{ color: P.longest.accent }}
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 0.25, scale: 1 }}
          transition={{ duration: 1, delay: 0.3, ease: EASE }}
        >
          “
        </motion.span>
        <h2 className="font-display relative text-[10cqw] font-extrabold leading-[1.02]">
          <Words text={c.title} delay={0.6} stagger={0.08} />
        </h2>
      </div>
      <Reveal delay={1.8} className="text-[4.8cqw] opacity-85">
        <b style={{ color: P.longest.accent }}>{c.messages.toLocaleString()}</b> messages deep on {SOURCE_LABEL[c.source]}.
        You really didn’t let that one go.
      </Reveal>
    </Frame>
  );
}

/** Slot-machine digit: spins through 0–9 a few times, then lands. */
function SlotDigit({ d, delay }: { d: number; delay: number }) {
  const rows = 30;
  const target = 20 + d;
  return (
    <span className="relative inline-block h-[1em] overflow-hidden align-top leading-none">
      <motion.span
        className="flex flex-col"
        initial={{ y: '0%' }}
        animate={{ y: `-${(target / rows) * 100}%` }}
        transition={{ duration: 2.2, delay, ease: [0.16, 1, 0.3, 1] }}
      >
        {Array.from({ length: rows }, (_, k) => (
          <span key={k} className="block h-[1em]">
            {k % 10}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

function PromptAge({ s }: { s: WrappedStats }) {
  const { age, reasons, verdict } = s.promptAge;
  return (
    <Frame className="gap-[4cqw]">
      <Lead text="Based on how you type, your prompt age is" />
      <div className="font-display mt-[2cqw] flex items-end font-black leading-none" style={{ color: P.age.accent }}>
        <span className="text-[44cqw] tracking-[-0.06em]">
          {String(age)
            .split('')
            .map((d, i) => (
              <SlotDigit key={i} d={+d} delay={0.9 + i * 0.25} />
            ))}
        </span>
        <Reveal delay={3} y={10} className="mb-[4cqw] ml-[2cqw] text-[6cqw] font-extrabold text-white">
          years old
        </Reveal>
      </div>
      <Reveal delay={3.2} className="text-[4.8cqw] font-medium leading-snug opacity-90">
        {verdict}
      </Reveal>
      <div className="mt-auto flex flex-wrap gap-[2.4cqw]">
        {reasons.map((r, i) => (
          <motion.span
            key={r}
            className="rounded-full bg-white/15 px-[4cqw] py-[2.2cqw] text-[3.8cqw] font-semibold backdrop-blur-md"
            initial={{ opacity: 0, scale: 0.4, rotate: i % 2 ? 8 : -8 }}
            animate={{ opacity: 1, scale: 1, rotate: i % 2 ? 1.5 : -1.5 }}
            transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 3.7 + i * 0.2 }}
          >
            {r}
          </motion.span>
        ))}
      </div>
    </Frame>
  );
}

function SpiritAnimal({ s }: { s: WrappedStats }) {
  const a = s.spiritAnimal;
  const particles = Array.from({ length: 9 }, (_, i) => ({
    left: `${(i * 37) % 100}%`,
    size: 6 + ((i * 13) % 7),
    dur: 6 + (i % 4),
    delay: 1.6 + i * 0.35,
  }));
  return (
    <Frame className="items-center justify-center text-center">
      {particles.map((p, i) => (
        <motion.span
          key={i}
          className="pointer-events-none absolute bottom-0"
          style={{ left: p.left, fontSize: `${p.size}cqw` }}
          initial={{ y: '20%', opacity: 0 }}
          animate={{ y: '-110vh', opacity: [0, 0.35, 0.35, 0], rotate: i % 2 ? 40 : -40 }}
          transition={{ duration: p.dur, delay: p.delay, repeat: Infinity, ease: 'linear' }}
        >
          {a.emoji}
        </motion.span>
      ))}
      <Reveal delay={0.2} className="text-[5cqw] font-medium opacity-85">
        Your chat spirit animal is…
      </Reveal>
      <motion.div
        className="my-[6cqw] text-[42cqw] leading-none"
        initial={{ y: '-120%', scale: 0.4, rotate: -30 }}
        animate={{ y: '0%', scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 160, damping: 9, delay: 1.1 }}
      >
        <motion.span
          className="inline-block"
          animate={{ rotate: [0, -6, 6, 0], y: [0, -8, 0] }}
          transition={{ duration: 2.4, delay: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          {a.emoji}
        </motion.span>
      </motion.div>
      <h2 className="font-display text-[12cqw] font-black leading-[0.95]" style={{ color: P.animal.accent }}>
        <Words text={`The ${a.name}`} delay={2} />
      </h2>
      <Reveal delay={2.8} className="mt-[5cqw] max-w-[88%] text-[4.8cqw] leading-snug opacity-90">
        {a.why}
      </Reveal>
    </Frame>
  );
}

function Archetype({ s }: { s: WrappedStats }) {
  return (
    <Frame className="items-center justify-center text-center">
      <Reveal delay={0.2} className="text-[5cqw] font-medium opacity-80">
        After all that, your AI personality is…
      </Reveal>
      <div className="relative my-[12cqw] grid place-items-center">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="absolute size-[40cqw] rounded-full border-2"
            style={{ borderColor: P.arche.accent }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0, 2.6], opacity: [0.9, 0] }}
            transition={{ duration: 1.8, delay: 2 + i * 0.25, ease: 'easeOut' }}
          />
        ))}
        <motion.h2
          className="font-display relative font-black leading-[0.95]"
          style={{ fontSize: '14cqw', textShadow: `0 0 60px ${P.arche.accent}` }}
          initial={{ opacity: 0, scale: 0.3, filter: 'blur(30px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          transition={{ type: 'spring', stiffness: 110, damping: 12, delay: 2 }}
        >
          {s.archetype.name}
        </motion.h2>
      </div>
      <Reveal delay={3.2} className="max-w-[88%] text-[5cqw] leading-snug opacity-90">
        {s.archetype.tagline}
      </Reveal>
    </Frame>
  );
}

export function buildSlides(s: WrappedStats, friend: Profile | null = null): Slide[] {
  const slides: (Slide | false)[] = [
    { id: 'intro', palette: P.intro, duration: 5200, render: () => <Intro s={s} /> },
    { id: 'convs', palette: P.convs, duration: 6500, render: () => <Conversations s={s} /> },
    { id: 'words', palette: P.words, duration: 7000, render: () => <WordsSlide s={s} /> },
    { id: 'sources', palette: P.sources, duration: 6500, render: () => <Sources s={s} /> },
    { id: 'topics', palette: P.topics, duration: 7500, render: () => <Topics s={s} /> },
    { id: 'hours', palette: P.hours, duration: 7000, render: () => <Hours s={s} /> },
    { id: 'day', palette: P.day, duration: 7000, render: () => <BusiestDay s={s} /> },
    { id: 'months', palette: P.months, duration: 6500, render: () => <Months s={s} /> },
    { id: 'polite', palette: P.polite, duration: 6500, render: () => <Polite s={s} /> },
    { id: 'age', palette: P.age, duration: 8000, render: () => <PromptAge s={s} /> },
    s.embarrassing.length > 0 && { id: 'oops', palette: OOPS, duration: 10000, render: (ctx) => <Embarrassing s={s} ctx={ctx} /> },
    (!!s.rogue.nickname || !!s.rogue.languageSwitch || s.rogue.corrections.length > 0) && {
      id: 'rogue',
      palette: ROGUE,
      duration: 10000,
      render: (ctx) => <Rogue s={s} ctx={ctx} />,
    },
    !!s.longestConversation && { id: 'longest', palette: P.longest, duration: 6500, render: () => <Longest s={s} /> },
    { id: 'animal', palette: P.animal, duration: 7500, render: () => <SpiritAnimal s={s} /> },
    { id: 'arche', palette: P.arche, duration: 8000, render: () => <Archetype s={s} /> },
    !!friend && { id: 'compat', palette: LOVE, duration: 9500, render: () => <Compatibility me={toProfile(s, 'You')} them={friend} /> },
    { id: 'summary', palette: P.summary, duration: Infinity, render: (ctx) => <Summary s={s} ctx={ctx} /> },
  ];
  return slides.filter(Boolean) as Slide[];
}
