import { AnimatePresence, motion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { SOURCE_COLOR, type Source } from '../lib/types';
import { EASE } from './anim';

interface Guide {
  id: Source;
  name: string;
  link: { href: string; label: string };
  eta: string;
  steps: ReactNode[];
  drop: string;
  warn?: ReactNode;
  tip?: ReactNode;
}

const B = ({ children }: { children: ReactNode }) => <b className="font-semibold text-white">{children}</b>;

const GUIDES: Guide[] = [
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    link: { href: 'https://chatgpt.com/#settings/DataControls', label: 'Open ChatGPT data controls' },
    eta: 'Usually a few minutes, sometimes a few hours',
    steps: [
      <>
        Open ChatGPT, click your <B>profile picture</B> (bottom-left) → <B>Settings</B>.
      </>,
      <>
        Go to <B>Data controls</B>. Next to “Export data”, click <B>Export</B> → <B>Confirm export</B>.
      </>,
      <>
        Wait for the email from OpenAI and click <B>Download data export</B>.
      </>,
      <>
        Drop the downloaded .zip here. No need to unzip it. Newer exports split your chats into{' '}
        <B>conversations-000.json</B>, <B>conversations-001.json</B>… inside the zip. That’s normal, they’re all read.
      </>,
    ],
    drop: 'the long-named .zip (with conversations.json or conversations-000.json inside)',
    tip: <>The download link expires after 24 hours.</>,
  },
  {
    id: 'claude',
    name: 'Claude',
    link: { href: 'https://claude.ai/settings', label: 'Open Claude settings' },
    eta: 'Usually a few minutes',
    steps: [
      <>
        Open claude.ai, click your <B>name</B> (bottom-left) → <B>Settings</B> → <B>Privacy</B>.
      </>,
      <>
        Click <B>Export data</B>.
      </>,
      <>
        The email gives you a <B>download list</B>. Open the link labelled <B>conversations</B>.
      </>,
      <>
        Save <B>conversations-000.zip</B> (plus -001, -002… if there are more) and drop them all here together.
      </>,
    ],
    drop: 'conversations-000.zip',
    warn: (
      <>
        The <B>manifest-….json</B> file is only a list of links, not your chats. Each link works once and expires in 24
        hours, so let the download finish.
      </>
    ),
  },
  {
    id: 'gemini',
    name: 'Gemini',
    link: { href: 'https://takeout.google.com/', label: 'Open Google Takeout' },
    eta: 'A few minutes to a few hours',
    steps: [
      <>
        Go to Google Takeout and click <B>Deselect all</B> at the top.
      </>,
      <>
        Scroll down to <B>My Activity</B> (under “M”) and tick it.
      </>,
      <>
        Click <B>All activity data included</B> → <B>Deselect all</B> → tick only <B>Gemini Apps</B> → <B>OK</B>.
      </>,
      <>
        Click <B>Multiple formats</B> → change <i>Activity records</i> from HTML to <B>JSON</B> → <B>OK</B>.
      </>,
      <>
        Scroll down → <B>Next step</B> → <B>Create export</B>. Download the zip from the email and drop it here.
      </>,
    ],
    drop: 'takeout-….zip',
    warn: (
      <>
        <B>Don't</B> tick the products called <B>“Gemini”</B> or <B>“Gemini in Workspace”</B>. Those only contain Gems,
        settings and scheduled actions, not your chats. Your chats live in <B>My Activity → Gemini Apps</B>.
      </>
    ),
  },
];

export function ExportGuide() {
  const [tab, setTab] = useState<Source>('chatgpt');
  const g = GUIDES.find((x) => x.id === tab)!;

  return (
    <div className="mt-6 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.06] backdrop-blur-xl">
      <div role="tablist" className="flex gap-1 border-b border-white/10 p-2">
        {GUIDES.map((x) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={tab === x.id}
            onClick={() => setTab(x.id)}
            className="relative flex flex-1 items-center justify-center gap-2 rounded-2xl px-3 py-3 font-display text-base font-extrabold transition-colors sm:text-lg"
            style={{ color: tab === x.id ? '#fff' : 'rgba(255,255,255,0.55)' }}
          >
            {tab === x.id && (
              <motion.span
                layoutId="guide-tab"
                className="absolute inset-0 rounded-2xl bg-white/12"
                style={{ background: 'rgba(255,255,255,0.12)' }}
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              />
            )}
            <span className="relative size-2.5 rounded-full" style={{ background: SOURCE_COLOR[x.id] }} />
            <span className="relative">{x.name}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={g.id}
          role="tabpanel"
          className="grid gap-6 p-6 sm:grid-cols-[1fr_260px] sm:p-8"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.35, ease: EASE }}
        >
          <ol className="space-y-4">
            {g.steps.map((st, k) => (
              <motion.li
                key={k}
                className="flex gap-3.5 text-[15px] leading-relaxed text-white/75"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.05 + k * 0.06, ease: EASE }}
              >
                <span
                  className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold text-black"
                  style={{ background: SOURCE_COLOR[g.id] }}
                >
                  {k + 1}
                </span>
                <span>{st}</span>
              </motion.li>
            ))}
            {g.warn && (
              <li className="flex gap-3 rounded-2xl border border-amber-300/30 bg-amber-300/10 p-4 text-sm leading-relaxed text-amber-50/90">
                <span aria-hidden className="text-base">⚠️</span>
                <span>{g.warn}</span>
              </li>
            )}
          </ol>

          <div className="flex flex-col gap-3">
            <a
              href={g.link.href}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-black transition hover:scale-[1.02] active:scale-95"
            >
              {g.link.label}
              <svg viewBox="0 0 24 24" className="size-4 fill-current">
                <path d="M14 3v2h3.6l-9.8 9.8 1.4 1.4L19 6.4V10h2V3zM19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7h-2z" />
              </svg>
            </a>
            <div className="rounded-2xl bg-black/25 p-4 text-sm">
              <p className="text-xs font-semibold uppercase tracking-widest text-white/45">Drop this file</p>
              <p className="mt-1 break-all font-mono text-[13px] text-white">{g.drop}</p>
              <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-white/45">Arrives in</p>
              <p className="mt-1 text-white/80">{g.eta}</p>
              {g.tip && <p className="mt-3 text-white/60">{g.tip}</p>}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
