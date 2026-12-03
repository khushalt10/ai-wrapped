import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState } from 'react';
import { Backdrop, Reveal, Words, type Palette } from './anim';
import { ExportGuide } from './ExportGuide';
import type { Profile } from '../lib/compat';

const HERO: Palette = { bg: '#07070c', blobs: ['#4c1d95', '#9d174d', '#155e75'], fg: '#fff', accent: '#f0abfc' };

interface Props {
  onFiles: (files: File[]) => void;
  onDemo: () => void;
  loading: string | null;
  error: string | null;
  friend: Profile | null;
}

export function Landing({ onFiles, onDemo, loading, error, friend }: Props) {
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className="relative min-h-[100dvh] overflow-x-hidden">
      <div className="fixed inset-0">
        <Backdrop palette={HERO} />
      </div>

      <main className="relative mx-auto flex max-w-5xl flex-col px-5 pb-20 pt-8 sm:px-8">
        <Reveal className="flex items-center justify-between">
          <span className="font-display text-lg font-black">AI Wrapped</span>
          <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur">
            <LockIcon /> 100% in your browser
          </span>
        </Reveal>

        <section className="mt-16 sm:mt-24">
          <h1 className="font-display text-[clamp(3rem,11vw,8.5rem)] font-black leading-[0.88]">
            <Words text="Your year" delay={0.15} />
            <br />
            <Words text="with AI," delay={0.35} />
            <br />
            <span className="bg-gradient-to-r from-fuchsia-300 via-pink-300 to-cyan-300 bg-clip-text text-transparent">
              <Words text="wrapped." delay={0.55} />
            </span>
          </h1>
          <Reveal delay={0.9} className="mt-6 max-w-xl text-lg text-white/75 sm:text-xl">
            Drop your ChatGPT, Claude or Gemini export and get a story of everything you asked this year — topics, late
            nights, marathon chats and your AI personality.
          </Reveal>
        </section>

        {friend && (
          <motion.div
            className="mt-10 flex items-center gap-4 rounded-3xl border border-pink-300/30 bg-pink-500/15 p-5 backdrop-blur-xl sm:p-6"
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 160, damping: 18, delay: 0.9 }}
          >
            <motion.span
              className="text-5xl"
              animate={{ rotate: [0, -10, 10, 0] }}
              transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 1.5 }}
            >
              {friend.emoji || '💞'}
            </motion.span>
            <div>
              <p className="font-display text-xl font-extrabold sm:text-2xl">
                {friend.name} wants to compare AI Wraps with you 💞
              </p>
              <p className="mt-1 text-white/75">
                They're <b>{friend.arch || 'a mystery'}</b>. Add your own export below (or try the demo) to see how compatible you are.
              </p>
            </div>
          </motion.div>
        )}

        <Reveal delay={1.1} className="mt-10">
          <motion.div
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              if (e.dataTransfer.files.length) onFiles([...e.dataTransfer.files]);
            }}
            onClick={() => !loading && input.current?.click()}
            animate={{
              scale: drag ? 1.02 : 1,
              borderColor: drag ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.25)',
              backgroundColor: drag ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.06)',
            }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="relative cursor-pointer overflow-hidden rounded-3xl border-2 border-dashed p-8 backdrop-blur-xl sm:p-12"
          >
            <input
              ref={input}
              type="file"
              accept=".zip,.json"
              multiple
              hidden
              onChange={(e) => e.target.files?.length && onFiles([...e.target.files])}
            />
            <AnimatePresence mode="wait">
              {loading ? (
                <motion.div
                  key="loading"
                  className="flex flex-col items-center gap-5 py-4 text-center"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <Orbit />
                  <motion.p key={loading} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-lg font-medium">
                    {loading}
                  </motion.p>
                </motion.div>
              ) : (
                <motion.div
                  key="idle"
                  className="flex flex-col items-center gap-3 text-center"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <motion.div
                    className="grid size-16 place-items-center rounded-2xl bg-white text-black"
                    animate={{ y: drag ? -6 : [0, -6, 0] }}
                    transition={drag ? { duration: 0.2 } : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <svg viewBox="0 0 24 24" className="size-7 fill-current">
                      <path d="M11 16V7.8l-2.6 2.6L7 9l5-5 5 5-1.4 1.4L13 7.8V16zm-5 4q-.8 0-1.4-.6T4 18v-3h2v3h12v-3h2v3q0 .8-.6 1.4T18 20z" />
                    </svg>
                  </motion.div>
                  <p className="font-display text-2xl font-extrabold sm:text-3xl">Drop your export .zip here</p>
                  <p className="text-white/65">or click to browse · add several at once to combine AIs</p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          <AnimatePresence>
            {error && (
              <motion.p
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 rounded-xl bg-rose-500/20 px-4 py-3 text-sm text-rose-100"
              >
                {error}
              </motion.p>
            )}
          </AnimatePresence>

          <div className="mt-5 flex flex-wrap items-center gap-4">
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={onDemo}
              disabled={!!loading}
              className="rounded-full bg-white px-6 py-3 font-bold text-black shadow-lg shadow-fuchsia-500/20"
            >
              ▶ Try the demo
            </motion.button>
            <span className="text-sm text-white/60">No export yet? See it with sample data.</span>
          </div>
        </Reveal>

        <section className="mt-20">
          <Reveal delay={1.3}>
            <h2 className="font-display text-3xl font-black sm:text-4xl">Get your export</h2>
            <p className="mt-2 text-white/60">Pick your AI and follow the steps. Exports arrive by email, usually within minutes.</p>
          </Reveal>
          <Reveal delay={1.45}>
            <ExportGuide />
          </Reveal>
          <Reveal delay={1.8} className="mt-8 flex items-start gap-3 text-sm text-white/55">
            <LockIcon />
            <p>
              Your chats are opened and analysed entirely on your device. They're never uploaded or stored. Close the tab and
              they're gone. We only count anonymous page visits (no cookies) to see how many people use the site.
            </p>
          </Reveal>
        </section>

        <Reveal delay={2} className="mt-20 flex flex-col items-center gap-1 border-t border-white/10 pt-8 text-center text-sm text-white/50">
          <p>
            Made with{' '}
            <motion.span
              className="inline-block text-rose-400"
              animate={{ scale: [1, 1.3, 1, 1.2, 1] }}
              transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 0.6 }}
            >
              ♥
            </motion.span>{' '}
            by <span className="font-semibold text-white/80">khushalt10</span>
          </p>
          <p className="text-xs text-white/35">© {new Date().getFullYear()} AI Wrapped · Not affiliated with OpenAI, Anthropic or Google.</p>
        </Reveal>
      </main>
    </div>
  );
}

function Orbit() {
  return (
    <div className="relative size-16">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="absolute inset-0 rounded-full border-2 border-transparent"
          style={{ borderTopColor: ['#f0abfc', '#67e8f9', '#fda4af'][i], scale: 1 - i * 0.22 }}
          animate={{ rotate: 360 }}
          transition={{ duration: 1 + i * 0.4, repeat: Infinity, ease: 'linear' }}
        />
      ))}
    </div>
  );
}

const LockIcon = () => (
  <svg viewBox="0 0 24 24" className="size-3.5 shrink-0 fill-current">
    <path d="M6 22q-.8 0-1.4-.6T4 20V10q0-.8.6-1.4T6 8h1V6q0-2.1 1.5-3.5T12 1t3.5 1.5T17 6v2h1q.8 0 1.4.6T20 10v10q0 .8-.6 1.4T18 22zm3-14h6V6q0-1.3-.9-2.1T12 3t-2.1.9T9 6z" />
  </svg>
);
