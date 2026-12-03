import type { Conversation, Source } from './types';

// Deterministic fake history so the experience can be previewed without an export.
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const POOL: [number, string[]][] = [
  [30, ['Fix React useEffect infinite loop', 'Python script to rename files', 'Debug SQL join returning duplicates', 'Explain this TypeScript error', 'Docker compose for postgres', 'Regex to validate email', 'Git rebase vs merge', 'Optimize slow API endpoint', 'CSS grid layout help', 'Node fetch error ECONNRESET']],
  [14, ['Rewrite email to my manager', 'Proofread cover letter', 'Write a caption for Instagram', 'Make this paragraph sound better', 'Blog post outline about productivity']],
  [14, ['Explain quantum entanglement simply', 'Why does the sky look blue', 'Difference between stocks and bonds', 'History of the Roman empire', 'How does a transformer model work']],
  [10, ['Resume bullet points for PM role', 'Interview prep: system design', 'Salary negotiation script', 'LinkedIn headline ideas', 'Startup pitch deck structure']],
  [8, ['Weekly workout plan', 'High protein vegetarian diet', 'Why can’t I sleep', 'Gym split for beginners']],
  [6, ['Recipe with eggs and rice', 'Biryani recipe for 4', 'Healthy dinner ideas']],
  [5, ['Goa trip itinerary 4 days', 'Japan travel tips', 'Packing list for Manali']],
  [6, ['Should I text her back', 'Advice on fight with friend', 'Gift ideas for mom', 'Feeling unmotivated lately']],
  [7, ['Name ideas for my app', 'Logo design brainstorm', 'Song lyrics about rain', 'Game idea brainstorm']],
];

const FILLER = 'so basically the thing is that i tried this already and it did not work can you check what is going on here and suggest something better'.split(' ');

export function demoConversations(year = new Date().getFullYear()): Conversation[] {
  const r = rng(2026);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const totalW = POOL.reduce((s, [w]) => s + w, 0);
  const sources: [Source, number][] = [
    ['chatgpt', 0.5],
    ['claude', 0.35],
    ['gemini', 0.15],
  ];
  const hourW = [3, 2, 1.5, 1, 0.5, 0.2, 0.3, 0.8, 1.5, 3, 4, 4.5, 4, 3, 3, 3.2, 3.5, 3, 2.5, 3, 4, 5, 5.5, 4.5];
  const hourTotal = hourW.reduce((a, b) => a + b, 0);
  const lastDay = year === new Date().getFullYear() ? new Date() : new Date(year, 11, 31);
  const start = new Date(year, 0, 1).getTime();
  const span = lastDay.getTime() - start;

  const out: Conversation[] = [];
  for (let i = 0; i < 460; i++) {
    let x = r() * totalW;
    const titles = POOL.find(([w]) => (x -= w) < 0)![1];
    const title = pick(titles);
    let sx = r();
    const source = sources.find(([, w]) => (sx -= w) < 0)?.[0] ?? 'chatgpt';
    // usage ramps up over the year
    const t0 = start + Math.sqrt(r()) * span;
    const d = new Date(t0);
    let hx = r() * hourTotal;
    d.setHours(hourW.findIndex((w) => (hx -= w) < 0), Math.floor(r() * 60));
    let t = d.getTime();
    const turns = 1 + Math.floor(r() * r() * 18);
    const messages: Conversation['messages'] = [];
    for (let k = 0; k < turns; k++) {
      const words = Array.from({ length: 6 + Math.floor(r() * 40) }, () => pick(FILLER));
      let text = (k === 0 ? title.toLowerCase() + ' ' : '') + words.join(' ');
      if (r() < 0.25) text = 'please ' + text;
      if (k > 0 && r() < 0.3) text = 'thanks! ' + text;
      if (r() < 0.4) text += '?';
      messages.push({ role: 'user', text, time: t });
      t += 20_000;
      messages.push({ role: 'assistant', text: 'lorem '.repeat(120 + Math.floor(r() * 420)), time: t, model: source === 'chatgpt' ? pick(['gpt-4o', 'gpt-4o', 'o3', 'gpt-5']) : undefined });
      t += 60_000 + r() * 240_000;
    }
    out.push({ id: `demo-${i}`, title, source, created: messages[0].time, messages });
  }
  // a few humbling beginner questions (one asked repeatedly)
  const oops = ['how to center a div?', 'how to center a div', 'how do i center a div vertically?', 'how to exit vim', 'is a tomato a fruit?', 'how long to boil an egg?', 'how to center a div?'];
  oops.forEach((text, k) => {
    const t = new Date(year, 1 + k, 3 + k * 3, k % 2 ? 2 : 23, 13).getTime();
    out.push({ id: `demo-oops-${k}`, title: text, source: 'chatgpt', created: t, messages: [{ role: 'user', text, time: t }, { role: 'assistant', text: 'lorem '.repeat(150), time: t + 20_000 }] });
  });

  // a Gemini that suddenly goes Marathi and calls you "bhau"
  const rogueTurns: [string, string][] = [
    ['suggest a name for my chess app', 'Namaskar bhau! Here are some ideas: Checkmate Club, Pawn Stars, Knight Shift.'],
    ['give me a regex for emails', 'Ho bhau, नक्की! हा regex वापरा, हे सोपे आहे आणि काम करेल. काय अजून मदत हवी आहे?'],
    ['why are you talking in marathi?', 'Sorry bhau! मी आता English मध्ये बोलतो. आपण पुढे काय करायचे?'],
    ['speak in english please', 'Of course bhau! From now on, English only.'],
    ['stop calling me bhau', 'Understood, bhau. I mean... understood!'],
    ['explain react hooks', 'Sure bhau, hooks let you use state in function components.'],
    ['stop calling me bhau', 'Got it! No more nicknames.'],
  ];
  const rStart = new Date(year, 8, 21, 22, 40).getTime();
  out.push({
    id: 'demo-rogue',
    title: 'Chess app ideas',
    source: 'gemini',
    created: rStart,
    messages: rogueTurns.flatMap(([u, a], k) => [
      { role: 'user' as const, text: u, time: rStart + k * 120_000 },
      { role: 'assistant' as const, text: a, time: rStart + k * 120_000 + 15_000 },
    ]),
  });

  // a marathon day
  const marathon = new Date(year, 2, 14, 19).getTime();
  out.push({
    id: 'demo-marathon',
    title: 'Why is my production build failing',
    source: 'claude',
    created: marathon,
    messages: Array.from({ length: 120 }, (_, k) => ({
      role: k % 2 ? ('assistant' as const) : ('user' as const),
      text: k % 2 ? 'lorem '.repeat(200) : 'still failing, here is the error please help',
      time: marathon + k * 90_000,
    })),
  });
  return out;
}
