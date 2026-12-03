import { RANDOM_TOPIC } from './stats';
import type { Source, WrappedStats } from './types';

/**
 * A friend-compare profile. Only aggregate numbers and labels — never chat text — and it travels in the
 * URL *hash*, which browsers never send to the server.
 */
export interface Profile {
  v: 1;
  name: string;
  year: number;
  arch: string;
  emoji: string;
  animal: string;
  age: number;
  peak: number;
  hours: string; // 24 digits 0–9: relative activity per hour
  topics: string[];
  polite: number; // please+thanks per message, 0–1
  convs: number;
  src: Source[];
}

const SOURCES: Source[] = ['chatgpt', 'claude', 'gemini'];
const clip = (s: unknown, n: number) => (typeof s === 'string' ? s.slice(0, n) : '');
const num = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);

export function toProfile(s: WrappedStats, name: string): Profile {
  const max = Math.max(...s.hours, 1);
  return {
    v: 1,
    name: clip(name.trim() || 'Your friend', 24),
    year: s.year,
    arch: s.archetype.name,
    emoji: s.spiritAnimal.emoji,
    animal: s.spiritAnimal.name,
    age: s.promptAge.age,
    peak: s.peakHour,
    hours: s.hours.map((h) => Math.round((h / max) * 9)).join(''),
    topics: s.topics.filter((t) => t.name !== RANDOM_TOPIC).slice(0, 3).map((t) => t.name),
    polite: Math.round(Math.min(1, (s.please + s.thanks) / Math.max(1, s.userMessages)) * 100) / 100,
    convs: s.conversations,
    src: s.sources.map((x) => x.source),
  };
}

const b64url = {
  enc: (str: string) =>
    btoa(String.fromCharCode(...new TextEncoder().encode(str)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, ''),
  dec: (str: string) => {
    const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  },
};

export const encodeProfile = (p: Profile) => b64url.enc(JSON.stringify(p));

/** Parse + sanitise an untrusted profile from a link. */
export function decodeProfile(str: string): Profile | null {
  try {
    const o = JSON.parse(b64url.dec(str));
    if (!o || o.v !== 1) return null;
    const hours = clip(o.hours, 24);
    return {
      v: 1,
      name: clip(o.name, 24) || 'Your friend',
      year: num(o.year, 2000, 2100),
      arch: clip(o.arch, 40),
      emoji: clip(o.emoji, 4),
      animal: clip(o.animal, 24),
      age: Math.round(num(o.age, 13, 88)),
      peak: Math.round(num(o.peak, 0, 23)),
      hours: /^\d{24}$/.test(hours) ? hours : '0'.repeat(24),
      topics: Array.isArray(o.topics) ? o.topics.slice(0, 3).map((t: unknown) => clip(t, 30)).filter(Boolean) : [],
      polite: num(o.polite, 0, 1),
      convs: Math.round(num(o.convs, 0, 1e6)),
      src: Array.isArray(o.src) ? o.src.filter((x: unknown): x is Source => SOURCES.includes(x as Source)) : [],
    };
  } catch {
    return null;
  }
}

export const inviteUrl = (p: Profile) => `${location.origin}/#c=${encodeProfile(p)}`;

export function readInviteFromHash(): Profile | null {
  const m = location.hash.match(/[#&]c=([\w-]+)/);
  return m ? decodeProfile(m[1]) : null;
}

/* ---------------- the comparison ---------------- */
export interface Compat {
  score: number;
  parts: { label: string; value: number }[];
  verdict: string;
  highlights: string[];
}

const fmtH = (h: number) => (h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`);

export function compare(me: Profile, them: Profile): Compat {
  // topics: weighted overlap of top 3
  const w = [1, 0.7, 0.5];
  let topicHit = 0;
  me.topics.forEach((t, i) => {
    const j = them.topics.indexOf(t);
    if (j >= 0) topicHit += w[i] * (w[j] ?? 0.5);
  });
  const topicSim = Math.min(1, topicHit / 1.4 + (me.topics[0] && me.topics[0] === them.topics[0] ? 0.3 : 0));

  // schedule: cosine similarity of hourly activity
  const a = [...me.hours].map(Number);
  const b = [...them.hours].map(Number);
  const dot = a.reduce((s, v, i) => s + v * b[i], 0);
  const norm = Math.sqrt(a.reduce((s, v) => s + v * v, 0) * b.reduce((s, v) => s + v * v, 0)) || 1;
  const hourSim = dot / norm;

  const ageSim = Math.max(0, 1 - Math.abs(me.age - them.age) / 40);
  const politeSim = Math.max(0, 1 - Math.abs(me.polite - them.polite) * 4);

  const raw = 0.35 * topicSim + 0.3 * hourSim + 0.2 * ageSim + 0.15 * politeSim;
  // stretch into a fun range: nobody wants a 9% match
  const score = Math.round(Math.min(99, Math.max(23, 30 + raw * 72)));

  const verdict =
    score >= 88
      ? 'AI soulmates. Same questions, same hours, same chaos.'
      : score >= 74
        ? 'Great prompt partners. You’d share a chat window.'
        : score >= 58
          ? 'Opposites that debug each other.'
          : score >= 42
            ? 'Different wavelengths, same Wi-Fi.'
            : 'You two would fight over the same chat window.';

  const highlights: string[] = [];
  const shared = me.topics.filter((t) => them.topics.includes(t));
  if (shared.length) highlights.push(`Both obsessed with ${shared[0]}`);
  else if (me.topics[0] && them.topics[0]) highlights.push(`${me.topics[0]} vs ${them.topics[0]}`);
  if (Math.abs(me.peak - them.peak) <= 1) highlights.push(`Both peak around ${fmtH(me.peak)}`);
  else highlights.push(`You peak at ${fmtH(me.peak)}, ${them.name} at ${fmtH(them.peak)}`);
  const ratio = them.polite > 0 && me.polite > 0 ? them.polite / me.polite : 0;
  if (ratio >= 2) highlights.push(`${them.name} says please ${Math.round(ratio)}× more than you`);
  else if (ratio > 0 && ratio <= 0.5) highlights.push(`You say please ${Math.round(1 / ratio)}× more than ${them.name}`);
  else highlights.push(`Prompt ages ${me.age} and ${them.age}`);

  return {
    score,
    parts: [
      { label: 'Topics', value: topicSim },
      { label: 'Schedule', value: hourSim },
      { label: 'Prompt age', value: ageSim },
      { label: 'Manners', value: politeSim },
    ],
    verdict,
    highlights,
  };
}
