import { motion } from 'motion/react';
import { useRef, useState, type ReactNode } from 'react';
import { compact, fmtHour } from '../lib/format';
import { track } from '@vercel/analytics';
import { download, nodeToFile, shareFile } from '../lib/share';
import { SOURCE_COLOR, SOURCE_LABEL, type WrappedStats } from '../lib/types';
import { EASE } from './anim';
import type { SlideCtx } from './slides';

const stop = { onPointerDown: (e: React.PointerEvent) => e.stopPropagation(), onPointerUp: (e: React.PointerEvent) => e.stopPropagation() };

export function Summary({ s, ctx }: { s: WrappedStats; ctx: SlideCtx }) {
  const card = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);

  const render = () => nodeToFile(card.current!, `ai-wrapped-${s.year}.png`);

  const run = (fn: (f: File) => Promise<unknown> | void) => async () => {
    setBusy(true);
    try {
      await fn(await render());
    } finally {
      setBusy(false);
    }
  };
  const save = run((f) => {
    track('summary_saved');
    download(f);
  });
  const share = run(async (f) => track('summary_shared', { result: await shareFile(f, `My ${s.year} AI Wrapped`) }));

  const item = (i: number) => ({
    initial: { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.7, delay: 0.5 + i * 0.08, ease: EASE },
  });

  return (
    <div className="flex h-full flex-col gap-[4cqw] px-[5cqw] pb-[5cqw] pt-[14cqw]">
      <motion.div
        ref={card}
        className="relative min-h-0 flex-1 overflow-hidden rounded-[6cqw] p-[6cqw] text-white"
        style={{
          background:
            'radial-gradient(120% 80% at 0% 0%, #7c3aed 0%, transparent 55%), radial-gradient(90% 70% at 100% 30%, #db2777 0%, transparent 60%), radial-gradient(100% 80% at 50% 110%, #0891b2 0%, transparent 60%), #0d0a1a',
        }}
        initial={{ opacity: 0, y: 80, scale: 0.92, rotate: -2 }}
        animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 90, damping: 16 }}
      >
        <div className="flex h-full flex-col">
          <motion.p {...item(0)} className="text-[3cqw] font-semibold uppercase tracking-[0.3em] opacity-75">
            AI Wrapped {s.year}
          </motion.p>
          <motion.h2 {...item(1)} className="font-display mt-[2cqw] text-[9.5cqw] font-black leading-[0.95]">
            {s.archetype.name}
          </motion.h2>
          <motion.p {...item(1.5)} className="mt-[2cqw] text-[3.6cqw] font-semibold opacity-85">
            {s.spiritAnimal.emoji} {s.spiritAnimal.name} · Prompt age {s.promptAge.age}
          </motion.p>

          <div className="mt-[6cqw] grid grid-cols-2 gap-[4cqw]">
            <motion.div {...item(2)}>
              <Label>Top topics</Label>
              <ol className="mt-1.5 space-y-[1cqw]">
                {s.topics.slice(0, 5).map((t, i) => (
                  <li key={t.name} className="truncate text-[3.8cqw] font-semibold">
                    <span className="mr-1.5 opacity-50">{i + 1}</span>
                    {t.name}
                  </li>
                ))}
              </ol>
            </motion.div>
            <motion.div {...item(3)}>
              <Label>Top AI</Label>
              <ol className="mt-1.5 space-y-[1cqw]">
                {s.sources.map((x) => (
                  <li key={x.source} className="flex items-center gap-2 text-[3.8cqw] font-semibold">
                    <span className="size-[2.2cqw] shrink-0 rounded-full" style={{ background: SOURCE_COLOR[x.source] }} />
                    {SOURCE_LABEL[x.source]}
                    <span className="opacity-50">{Math.round(x.share * 100)}%</span>
                  </li>
                ))}
              </ol>
            </motion.div>
          </div>

          <div className="mt-auto grid grid-cols-2 gap-x-[4cqw] gap-y-[4cqw] pt-[5cqw]">
            {[
              ['Conversations', s.conversations.toLocaleString()],
              ['Words typed', compact(s.userWords)],
              ['Peak hour', fmtHour(s.peakHour)],
              ['Longest streak', `${s.longestStreak} days`],
            ].map(([k, v], i) => (
              <motion.div key={k} {...item(4 + i)}>
                <Label>{k}</Label>
                <p className="font-display text-[8cqw] font-black leading-tight">{v}</p>
              </motion.div>
            ))}
          </div>
          <motion.p {...item(9)} className="mt-[5cqw] text-[2.8cqw] font-medium opacity-60">
            myaiwrapped.vercel.app · made with ♥ by khushalt10
          </motion.p>
        </div>
      </motion.div>

      <motion.div
        {...stop}
        className="flex flex-col gap-2"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 1.3, ease: EASE }}
      >
        <div className="flex gap-2">
          <Btn primary onClick={share} disabled={busy}>
            {busy ? 'Rendering…' : 'Share'}
          </Btn>
          <Btn onClick={save} disabled={busy}>
            Save image
          </Btn>
        </div>
        <div className="flex items-center justify-center gap-4 text-[3.4cqw] font-medium opacity-80">
          <button className="hover:underline" onClick={ctx.replay}>
            Replay
          </button>
          {ctx.years
            .filter((y) => y !== s.year)
            .slice(0, 3)
            .map((y) => (
              <button key={y} className="hover:underline" onClick={() => ctx.setYear(y)}>
                See {y}
              </button>
            ))}
          <button className="hover:underline" onClick={ctx.exit}>
            Start over
          </button>
        </div>
      </motion.div>
    </div>
  );
}

const Label = ({ children }: { children: ReactNode }) => (
  <p className="text-[2.9cqw] font-semibold uppercase tracking-[0.18em] opacity-60">{children}</p>
);

function Btn({ children, primary, ...rest }: { children: ReactNode; primary?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      whileHover={{ scale: 1.02 }}
      className={`flex-1 rounded-full py-[3.4cqw] text-[4cqw] font-bold transition-colors disabled:opacity-60 ${
        primary ? 'bg-white text-black' : 'bg-white/15 text-white backdrop-blur hover:bg-white/25'
      }`}
      {...(rest as any)}
    >
      {children}
    </motion.button>
  );
}
