import { forwardRef } from 'react';
import { compact, fmtHour } from '../lib/format';
import { SOURCE_COLOR, SOURCE_LABEL, type WrappedStats } from '../lib/types';

/** Square 1080×1080 card for LinkedIn / Medium feeds. Static (no animation) so it renders cleanly to PNG. */
export const PostCard = forwardRef<HTMLDivElement, { s: WrappedStats }>(function PostCard({ s }, ref) {
  const stats: [string, string][] = [
    ['Conversations', s.conversations.toLocaleString()],
    ['Words typed', compact(s.userWords)],
    ['Peak hour', fmtHour(s.peakHour)],
    ['Longest streak', `${s.longestStreak} days`],
  ];
  return (
    <div
      ref={ref}
      style={{
        width: 1080,
        height: 1080,
        padding: 84,
        boxSizing: 'border-box',
        color: '#fff',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'Inter, sans-serif',
        background:
          'radial-gradient(70% 60% at 0% 0%, #7c3aed 0%, transparent 60%), radial-gradient(60% 55% at 100% 25%, #db2777 0%, transparent 60%), radial-gradient(80% 60% at 40% 110%, #0891b2 0%, transparent 60%), #0d0a1a',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 26, fontWeight: 600, letterSpacing: '0.3em', opacity: 0.8 }}>MY {s.year} AI WRAPPED</span>
        <span style={{ display: 'flex', gap: 10 }}>
          {s.sources.map((x) => (
            <span
              key={x.source}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', borderRadius: 999, background: 'rgba(255,255,255,0.12)', fontSize: 20, fontWeight: 600 }}
            >
              <span style={{ width: 12, height: 12, borderRadius: 99, background: SOURCE_COLOR[x.source] }} />
              {SOURCE_LABEL[x.source]}
            </span>
          ))}
        </span>
      </div>

      <div className="font-display" style={{ fontSize: 104, fontWeight: 900, lineHeight: 0.95, marginTop: 56 }}>
        {s.archetype.name}
      </div>
      <div style={{ fontSize: 30, fontWeight: 500, opacity: 0.85, marginTop: 20, maxWidth: 820, lineHeight: 1.35 }}>{s.archetype.tagline}</div>

      <div style={{ display: 'flex', gap: 20, marginTop: 40 }}>
        <Pill>
          {s.spiritAnimal.emoji} {s.spiritAnimal.name}
        </Pill>
        <Pill>Prompt age {s.promptAge.age}</Pill>
      </div>

      <div style={{ display: 'flex', gap: 48, marginTop: 'auto' }}>
        <div style={{ flex: 0.8 }}>
          <Label>Top topics</Label>
          {s.topics.slice(0, 4).map((t, i) => (
            <div key={t.name} style={{ fontSize: 32, fontWeight: 600, marginTop: 12 }}>
              <span style={{ opacity: 0.5, marginRight: 14 }}>{i + 1}</span>
              {t.name}
            </div>
          ))}
        </div>
        <div style={{ flex: 1.2, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '28px 30px', alignContent: 'start' }}>
          {stats.map(([k, v]) => (
            <div key={k}>
              <Label>{k}</Label>
              <div className="font-display" style={{ fontSize: 52, fontWeight: 900, lineHeight: 1.1, marginTop: 6 }}>
                {v}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          marginTop: 56,
          paddingTop: 30,
          borderTop: '1px solid rgba(255,255,255,0.2)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 24,
        }}
      >
        <span style={{ fontWeight: 600 }}>
          Get yours → <span style={{ color: '#f0abfc' }}>myaiwrapped.vercel.app</span>
        </span>
        <span style={{ opacity: 0.6 }}>made with ♥ by khushalt10</span>
      </div>
    </div>
  );
});

const Label = ({ children }: { children: React.ReactNode }) => (
  <div style={{ fontSize: 19, fontWeight: 600, letterSpacing: '0.1em', whiteSpace: 'nowrap', textTransform: 'uppercase', opacity: 0.6 }}>{children}</div>
);
const Pill = ({ children }: { children: React.ReactNode }) => (
  <span style={{ padding: '12px 24px', borderRadius: 999, background: 'rgba(255,255,255,0.14)', fontSize: 28, fontWeight: 600 }}>{children}</span>
);
