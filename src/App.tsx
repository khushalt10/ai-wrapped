import { track } from '@vercel/analytics';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import { readInviteFromHash, type Profile } from './lib/compat';
import { Landing } from './components/Landing';
import { Story } from './components/Story';
import { demoConversations } from './lib/demo';
import { computeAll } from './lib/stats';
import type { WrappedResult } from './lib/types';

type View = { k: 'landing' } | { k: 'story'; result: WrappedResult; year: number };

export default function App() {
  const [view, setView] = useState<View>({ k: 'landing' });
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [friend, setFriend] = useState<Profile | null>(() => readInviteFromHash());

  useEffect(() => {
    const onHash = () => setFriend(readInviteFromHash());
    window.addEventListener('hashchange', onHash);
    if (friend) track('invite_opened');
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const show = (result: WrappedResult) => {
    if (!result.years.length) {
      setError(result.warnings.join(' ') || 'No conversations found in those files.');
      return;
    }
    setView({ k: 'story', result, year: result.years[0] });
  };

  const onFiles = useCallback((files: File[]) => {
    setError(null);
    setLoading('Opening your files…');
    const worker = new Worker(new URL('./lib/worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => {
      const m = e.data;
      if (m.type === 'progress') setLoading(m.msg);
      else {
        worker.terminate();
        setLoading(null);
        if (m.type === 'done') {
          const r = m.result as WrappedResult;
          // anonymous, aggregate-only: which AIs and a rough size bucket, never content
          const n = r.years.length ? r.statsByYear[r.years[0]].conversations : 0;
          track('wrapped_created', {
            sources: r.detected.sort().join('+') || 'none',
            size: n === 0 ? '0' : n < 50 ? '<50' : n < 500 ? '50-499' : '500+',
          });
          show(r);
        }
        else setError(`Couldn't read that file: ${m.error}`);
      }
    };
    worker.postMessage(files);
  }, []);

  const onDemo = () => {
    track('demo_started');
    show(computeAll(demoConversations(), ['chatgpt', 'claude', 'gemini']));
  };

  return (
    <AnimatePresence mode="wait">
      {view.k === 'landing' ? (
        <motion.div key="landing" exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.4 }}>
          <Landing onFiles={onFiles} onDemo={onDemo} loading={loading} error={error} friend={friend} />
        </motion.div>
      ) : (
        <motion.div key="story" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
          <Story
            key={view.year}
            stats={view.result.statsByYear[view.year]}
            years={view.result.years}
            onYear={(year) => setView({ ...view, year })}
            onExit={() => setView({ k: 'landing' })}
            friend={friend}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
