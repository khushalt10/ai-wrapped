import type { Conversation, Source, Topic, WrappedResult, WrappedStats } from './types';

const DAY = 86_400_000;

const TOPICS: { name: string; words: string[] }[] = [
  { name: 'Coding & Tech', words: ['crash', 'launch', 'install', 'not working', 'broken', 'fix', 'setup', 'laptop', 'windows', 'mac', 'driver', 'update', 'terminal', 'vscode', 'ide', 'server', 'app', 'website', 'typeerror', 'syntaxerror', 'undefined', 'null', 'exe', 'build', 'error', 'code', 'coding', 'bug', 'python', 'javascript', 'js', 'typescript', 'react', 'angular', 'vue', 'nextjs', 'function', 'api', 'sql', 'css', 'html', 'deploy', 'git', 'github', 'docker', 'regex', 'java', 'kotlin', 'swift', 'flutter', 'android', 'ios', 'debug', 'compile', 'npm', 'database', 'script', 'backend', 'frontend', 'node', 'django', 'flask', 'exception', 'stack trace', 'component', 'query', 'kubernetes', 'aws', 'firebase', 'rust', 'golang', 'linux', 'bash', 'json', 'algorithm', 'dsa', 'leetcode', 'array', 'variable', 'loop', 'program', 'software', 'chrome', 'browser', 'wifi', 'router', 'bluetooth', 'gpu', 'cpu', 'ssd', 'pc', 'prompt', 'llm', 'chatgpt', 'gemini', 'claude', 'ai'] },
  { name: 'Writing', words: ['write', 'essay', 'email', 'mail', 'rewrite', 'rephrase', 'reply', 'message', 'poem', 'story', 'blog', 'caption', 'letter', 'paragraph', 'grammar', 'proofread', 'draft', 'tone', 'summarize', 'summary', 'article', 'cover letter', 'bio', 'post', 'tweet', 'speech', 'wish', 'quote', 'formal'] },
  { name: 'Learning', words: ['explain', 'what is', 'what are', 'how does', 'why do', 'why does', 'why is', 'learn', 'understand', 'difference between', 'history', 'science', 'math', 'maths', 'physics', 'chemistry', 'biology', 'concept', 'theory', 'exam', 'study', 'course', 'chapter', 'mcq', 'notes', 'definition', 'example', 'formula', 'solve', 'calculate', 'fact', 'who is', 'who was', 'when did', 'how many'] },
  { name: 'Language', words: ['translate', 'translation', 'meaning', 'in hindi', 'in marathi', 'in english', 'in tamil', 'in telugu', 'synonym', 'antonym', 'pronounce', 'pronunciation', 'spelling', 'word for', 'hindi', 'marathi', 'sanskrit', 'urdu', 'german', 'french', 'spanish', 'japanese'] },
  { name: 'Career & Work', words: ['resume', 'cv', 'interview', 'job', 'salary', 'linkedin', 'manager', 'meeting', 'presentation', 'ppt', 'client', 'startup', 'business', 'marketing', 'pitch', 'product', 'strategy', 'promotion', 'hiring', 'hr', 'appraisal', 'offer letter', 'notice period', 'company', 'office', 'team', 'project', 'report', 'deadline', 'sales', 'customer', 'kpi', 'excel'] },
  { name: 'Health & Fitness', words: ['workout', 'diet', 'calorie', 'protein', 'sleep', 'symptom', 'health', 'gym', 'exercise', 'running', 'weight', 'meditation', 'stress', 'doctor', 'pain', 'skin', 'hair', 'fever', 'cough', 'headache', 'vitamin', 'yoga', 'medicine', 'tablet'] },
  { name: 'Food', words: ['recipe', 'cook', 'bake', 'dinner', 'lunch', 'breakfast', 'meal', 'ingredient', 'restaurant', 'eat', 'food', 'snack', 'tea', 'coffee', 'chapati', 'roti', 'rice', 'dal', 'paneer', 'chicken', 'egg', 'potato', 'vegetable', 'sabzi', 'curry', 'biryani', 'maggi', 'pizza', 'cake'] },
  { name: 'Travel', words: ['trip', 'travel', 'flight', 'train', 'itinerary', 'visit', 'hotel', 'visa', 'passport', 'vacation', 'holiday', 'beach', 'packing', 'tour', 'places to', 'goa', 'manali', 'ladakh', 'kerala', 'airport', 'booking'] },
  { name: 'Money', words: ['budget', 'invest', 'stock', 'share market', 'mutual fund', 'sip', 'tax', 'itr', 'loan', 'saving', 'crypto', 'finance', 'mortgage', 'rent', 'emi', 'bank', 'credit card', 'upi', 'price', 'cost', 'insurance', 'gst', 'income'] },
  { name: 'Shopping', words: ['buy', 'best phone', 'which phone', 'which laptop', 'review', 'worth it', 'amazon', 'flipkart', 'deal', 'discount', 'brand', 'headphone', 'earbuds', 'smartwatch', 'shoes', 'gift'] },
  { name: 'Entertainment', words: ['movie', 'film', 'series', 'netflix', 'anime', 'manga', 'episode', 'season', 'actor', 'actress', 'bollywood', 'hollywood', 'song', 'music', 'lyrics', 'cricket', 'ipl', 'football', 'match', 'player', 'game', 'gaming', 'chess', 'pubg', 'bgmi', 'minecraft', 'valorant', 'meme', 'joke', 'riddle', 'quiz'] },
  { name: 'Creative', words: ['design', 'logo', 'image', 'picture', 'photo', 'art', 'drawing', 'sketch', "ren'py", 'novel', 'character', 'brainstorm', 'name for', 'names for', 'ideas for', 'idea', 'video', 'youtube', 'instagram', 'reel', 'thumbnail', 'poster', 'banner', 'generate', 'cartoon'] },
  { name: 'Home & Everyday', words: ['clean', 'wash', 'laundry', 'stain', 'plant', 'garden', 'pet', 'dog', 'cat', 'furniture', 'room', 'house', 'home', 'repair', 'fridge', 'electricity', 'bill', 'weather', 'time zone', 'convert', 'distance', 'how to make', 'tips', 'hack', 'diy'] },
  { name: 'Life & Feelings', words: ['relationship', 'friend', 'girlfriend', 'boyfriend', 'feel', 'feeling', 'advice', 'should i', 'family', 'anxious', 'anxiety', 'motivation', 'life', 'lonely', 'breakup', 'parents', 'wedding', 'marriage', 'birthday', 'love', 'crush', 'confidence', 'habit', 'productive', 'procrastinate', 'bored', 'sad', 'happy', 'angry'] },
];

export const RANDOM_TOPIC = 'Random Stuff';

const TOPIC_RE = TOPICS.map((t) => ({
  name: t.name,
  // match common endings too: cook → cooking/cooked, calorie → calories
  re: new RegExp(`\\b(${t.words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(s|es|ed|ing|ion)?\\b`, 'g'),
}));

const ARCHETYPES: Record<string, { noun: string; tagline: string }> = {
  'Coding & Tech': { noun: 'Debugger', tagline: 'You and your AI spent the year hunting bugs and shipping fixes.' },
  Writing: { noun: 'Wordsmith', tagline: 'Every sentence you sent got a second draft. And a third.' },
  Learning: { noun: 'Eternal Student', tagline: 'You asked “why” more than a five-year-old. Respect.' },
  'Career & Work': { noun: 'Hustler', tagline: 'Resumes, pitches, emails — AI was your unpaid intern.' },
  'Health & Fitness': { noun: 'Optimizer', tagline: 'Macros, sleep, reps. You treated your body like a project.' },
  Food: { noun: 'Home Chef', tagline: '“What can I make with eggs and rice?” — you, constantly.' },
  Travel: { noun: 'Wanderer', tagline: 'Your AI planned more trips than a travel agent.' },
  Money: { noun: 'Strategist', tagline: 'Spreadsheets, budgets, compounding. Future you says thanks.' },
  Creative: { noun: 'Dreamer', tagline: 'Ideas on ideas on ideas. Some of them were even good.' },
  'Life & Feelings': { noun: 'Deep Thinker', tagline: 'You came for answers and stayed for the therapy.' },
  Language: { noun: 'Polyglot', tagline: 'Translate this, what does that mean — words were your playground.' },
  Shopping: { noun: 'Deal Hunter', tagline: '“Best phone under 20k?” Asked like it was a personality trait.' },
  Entertainment: { noun: 'Binge Buddy', tagline: 'Movies, matches, memes. Your AI was your watch-party friend.' },
  'Home & Everyday': { noun: 'Life Hacker', tagline: 'Stains, plants, bills. You outsourced adulting and it worked.' },
  [RANDOM_TOPIC]: { noun: 'Curious Mind', tagline: 'No pattern, no plan — just pure, chaotic curiosity.' },
};

const STOP = new Set(
  'the a an and or but if then so to of in on at for with from by is are was were be been being it its this that these those i me my you your we our they them he she his her what which who whom how why when where can could would should will shall do does did done have has had not no yes just like make get give some any more most very also than too into about over out up down only own same such both each few other all there here as please thanks thank help need want using use know tell write create using able way new one two good best untitled chat conversation'.split(
    ' ',
  ),
);

const wordCount = (s: string) => {
  let n = 0;
  let inWord = false;
  for (let i = 0; i < s.length; i++) {
    const ws = s.charCodeAt(i) <= 32;
    if (!ws && !inWord) n++;
    inWord = !ws;
  }
  return n;
};

const dayKey = (t: number) => {
  const d = new Date(t);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
};

export function computeStats(all: Conversation[], year: number): WrappedStats | null {
  const convs = all
    .map((c) => ({ ...c, messages: c.messages.filter((m) => new Date(m.time).getFullYear() === year) }))
    .filter((c) => c.messages.some((m) => m.role === 'user'));
  if (!convs.length) return null;

  const hours = new Array(24).fill(0);
  const months = new Array(12).fill(0);
  const perDay = new Map<number, number>();
  const perSource = new Map<Source, { conversations: number; messages: number }>();
  const models = new Map<string, number>();
  const topicCounts = new Map<string, number>();
  const kw = new Map<string, number>();

  let userMessages = 0,
    aiMessages = 0,
    userWords = 0,
    aiWords = 0,
    please = 0,
    thanks = 0,
    sorry = 0,
    questions = 0,
    night = 0,
    lowercase = 0,
    slang = 0,
    emoji = 0,
    formal = 0,
    exclaim = 0;
  const beginner = new Map<string, { text: string; time: number; count: number; score: number }>();
  const rogue = newRogue();
  let longest: Conversation | null = null;
  let first: Conversation | null = null;

  for (const c of convs) {
    const s = perSource.get(c.source) ?? { conversations: 0, messages: 0 };
    s.conversations++;
    if (!longest || c.messages.length > longest.messages.length) longest = c;
    const firstUserTime = c.messages.find((m) => m.role === 'user')!.time;
    if (!first || firstUserTime < first.messages.find((m) => m.role === 'user')!.time) first = c;

    let topicText = c.title.toLowerCase() + ' ';
    let seenUser = 0;

    for (const m of c.messages) {
      if (m.role === 'assistant') {
        scanAssistant(rogue, m.text);
        aiMessages++;
        aiWords += wordCount(m.text);
        if (m.model) models.set(m.model, (models.get(m.model) ?? 0) + 1);
        continue;
      }
      userMessages++;
      s.messages++;
      const text = m.text;
      const lower = text.toLowerCase();
      userWords += wordCount(text);
      const d = new Date(m.time);
      const h = d.getHours();
      hours[h]++;
      if (h < 5) night++;
      months[d.getMonth()]++;
      const k = dayKey(m.time);
      perDay.set(k, (perDay.get(k) ?? 0) + 1);
      please += (lower.match(/\bpl(ease|s|z)\b/g) ?? []).length;
      thanks += (lower.match(/\b(thanks|thank you|thx|ty)\b/g) ?? []).length;
      sorry += (lower.match(/\bsorry\b/g) ?? []).length;
      const trimmed = text.trim();
      if (trimmed.endsWith('?')) questions++;
      if (/^[a-z]/.test(trimmed) && !/[A-Z]/.test(trimmed.slice(0, 80))) lowercase++;
      slang += (lower.match(/\b(lol|lmao|bro|bruh|idk|tbh|ngl|fr|u|ur|pls|plz|omg|wtf|rn|imo|btw|ya|yo)\b/g) ?? []).length;
      emoji += (text.match(/\p{Extended_Pictographic}/gu) ?? []).length;
      formal += (lower.match(/\b(kindly|regards|dear|hello|could you|would you|i would like|thank you)\b/g) ?? []).length;
      if (trimmed.includes('!')) exclaim++;
      if (seenUser < 2) topicText += lower.slice(0, 600) + ' ';
      collectBeginner(beginner, trimmed, m.time);
      scanUser(rogue, trimmed, m.time);
      seenUser++;
    }
    perSource.set(c.source, s);

    // topic classification
    let best = RANDOM_TOPIC;
    let bestScore = 0;
    for (const t of TOPIC_RE) {
      const score = (topicText.match(t.re) ?? []).length;
      if (score > bestScore) {
        best = t.name;
        bestScore = score;
      }
    }
    topicCounts.set(best, (topicCounts.get(best) ?? 0) + 1);

    for (const w of c.title.toLowerCase().match(/[a-z][a-z+#'-]{3,}/g) ?? []) {
      if (!STOP.has(w)) kw.set(w, (kw.get(w) ?? 0) + 1);
    }
  }

  // streaks
  const days = [...perDay.keys()].sort((a, b) => a - b);
  let longestStreak = days.length ? 1 : 0;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    run = days[i] === days[i - 1] + 1 ? run + 1 : 1;
    longestStreak = Math.max(longestStreak, run);
  }
  let busiestDay = { date: 0, messages: 0 };
  for (const [k, v] of perDay) if (v > busiestDay.messages) busiestDay = { date: k * DAY, messages: v };

  const topics: Topic[] = [...topicCounts.entries()]
    .map(([name, count]) => ({ name, count, share: count / convs.length }))
    .sort((a, b) => Number(a.name === RANDOM_TOPIC) - Number(b.name === RANDOM_TOPIC) || b.count - a.count);

  const nightOwlShare = userMessages ? night / userMessages : 0;
  const topTopic = topics.find((t) => t.name !== RANDOM_TOPIC && t.share > 0.08)?.name ?? topics[0].name;
  const a = ARCHETYPES[topTopic] ?? ARCHETYPES[RANDOM_TOPIC];
  const archetype = {
    name: nightOwlShare > 0.2 ? `The Midnight ${a.noun}` : `The ${a.noun}`,
    tagline: a.tagline,
  };

  const avgPromptWords = userMessages ? Math.round(userWords / userMessages) : 0;
  const promptAge = computePromptAge({
    msgs: Math.max(userMessages, 1),
    polite: please + thanks,
    formal,
    lowercase,
    slang,
    emoji,
    nightOwlShare,
    avgPromptWords,
  });
  const questionShare = userMessages ? questions / userMessages : 0;
  const spiritAnimal = pickAnimal({
    nightOwlShare,
    politeRate: (please + thanks) / Math.max(userMessages, 1),
    avgPromptWords,
    longestStreak,
    questionShare,
    exclaimShare: exclaim / Math.max(userMessages, 1),
    bingeDay: busiestDay.messages,
    topTopic,
  });

  const totalConvs = convs.length;
  return {
    year,
    sources: [...perSource.entries()]
      .map(([source, v]) => ({ source, ...v, share: v.conversations / totalConvs }))
      .sort((x, y) => y.conversations - x.conversations),
    conversations: totalConvs,
    userMessages,
    aiMessages,
    userWords,
    aiWords,
    activeDays: perDay.size,
    longestStreak,
    busiestDay,
    hours,
    peakHour: hours.indexOf(Math.max(...hours)),
    nightOwlShare,
    months,
    topMonth: months.indexOf(Math.max(...months)),
    please,
    thanks,
    sorry,
    questions,
    avgPromptWords,
    promptAge,
    spiritAnimal,
    embarrassing: rankBeginner(beginner),
    rogue: summariseRogue(rogue),
    topics: topics.slice(0, 5),
    keywords: [...kw.entries()].sort((x, y) => y[1] - x[1]).slice(0, 12).map(([w]) => w),
    longestConversation: longest
      ? { title: longest.title, messages: longest.messages.length, source: longest.source }
      : null,
    firstConversation: first ? { title: first.title, date: first.created, source: first.source } : null,
    models: [...models.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((x, y) => y.count - x.count)
      .slice(0, 3),
    archetype,
  };
}

export function computeAll(convs: Conversation[], detected: Source[] = [], warnings: string[] = []): WrappedResult {
  const yearSet = new Set<number>();
  for (const c of convs) for (const m of c.messages) if (m.role === 'user') yearSet.add(new Date(m.time).getFullYear());
  const years = [...yearSet].filter((y) => y > 2000).sort((a, b) => b - a);
  const statsByYear: Record<number, WrappedStats> = {};
  for (const y of years) {
    const s = computeStats(convs, y);
    if (s) statsByYear[y] = s;
  }
  return { years: years.filter((y) => statsByYear[y]), statsByYear, detected, warnings };
}

/* ---------------- embarrassing beginner questions ---------------- */
// [pattern, how "beginner" it sounds]
const BEGINNER: [RegExp, number][] = [
  [/\bcent(er|re) (a |the |my )?(div|text|image|button)\b/, 10],
  [/\b(exit|quit|close|get out of) (vim|vi|nano)\b/, 10],
  [/\bdifference between (git and github|java and javascript|html and css|ram and storage|wifi and internet)\b/, 9],
  [/\bhow (do i|to|do you|long to) (boil|cook|make|microwave) (an? )?(egg|eggs|rice|pasta|toast|tea|coffee|maggi|noodles)\b/, 8],
  [/\bhow (do i|to|do you) (take a )?screenshot\b/, 8],
  [/\bwhat (day|time|year|month) is it\b/, 8],
  [/\bis (a )?(tomato|cucumber|banana|peanut|avocado|pizza) a\b/, 8],
  [/\bhow (do i|to|do you) (tie a tie|tie my shoe|spell|pronounce)\b/, 7],
  [/\bhello world\b/, 6],
  [/\bhow (do i|to) (undo|revert|delete) (a |my |the |last )?(git )?commit\b/, 6],
  [/\bhow (do i|to) (print|declare|comment|reverse a string|make a variable|write a for loop|write a loop)\b/, 6],
  [/\bhow (do i|to) (log ?out|sign ?out|reset my password|turn off|restart)\b/, 6],
  [/\bhow (to|do i) (add|merge|sum) (two )?(cells|columns|rows) in (excel|sheets|google sheets)\b/, 6],
  [/\bwhat(?:'s| is| are) (an? |the )?(api|variable|function|loop|array|json|html|css|git|github|python|server|database|cloud|algorithm|llm|ai|bug|cookie|cache|url|ip address|vpn)s?\b\??$/, 6],
  [/\bhow (do i|to) (copy|paste|zip|unzip|install|download|open|save)\b/, 4],
  [/\bcan (i|you|dogs|cats) (eat|drink)\b/, 5],
  [/\bwhat does (?!(it|this|that|these|those)\b)\w+( \w+)? mean\b/, 4],
  [/\bwhy (is|does|won'?t|isn'?t) my (code|wifi|laptop|phone|computer|printer|app) /, 4],
  [/\bhow (many|much) \w+( \w+)? (in an?|are there in)\b/, 3],
];
// never surface anything personal on a shareable slide
const SENSITIVE =
  /\b(sex|porn|nude|naked|drug|weed|suicid|depress|anxi|therap|pregnan|std|rash|penis|vagina|boob|period|breakup|divorce|girlfriend|boyfriend|crush|wife|husband|salary|debt|loan|password|ssn|address|kill|die|hate|cancer|pain|doctor|symptom|pill|medicine|bank|credit card|lawyer|court|police|ex)\b/;
const DEICTIC = /\b(this|that|these|those|it|above|below|attached|here|same)\b/;
const QSTOP =new Set('how do i to a an the you can what is are please pls plz my me in on of for it and or with does'.split(' '));

function collectBeginner(
  map: Map<string, { text: string; time: number; count: number; score: number }>,
  text: string,
  time: number,
) {
  if (text.length < 8 || text.length > 140 || text.includes('\n') || text.includes('```')) return;
  const lower = text.toLowerCase();
  if (SENSITIVE.test(lower) || /\S+@\S+\.\S+|https?:\/\/|\d{6,}/.test(lower)) return;
  const words = lower.split(/\s+/).length;
  if (words > 22) return;
  let score = 0;
  for (const [re, w] of BEGINNER) if (re.test(lower)) score = Math.max(score, w);
  // "is this correct", "how is this", "what does it mean": follow-ups about an image or pasted text.
  // Without that context they're just vague, not funny, so skip them unless a beginner pattern matched.
  if (score === 0 && DEICTIC.test(lower)) return;
  if (/^(how|what|why|is|can|does|do|where|when|which)\b/.test(lower)) score += 1;
  if (lower.endsWith('?')) score += 1;
  if (words <= 10) score += 1;
  const key = [...new Set(lower.replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w && !QSTOP.has(w)))]
    .sort()
    .join(' ');
  if (!key) return;
  const prev = map.get(key);
  if (prev) {
    prev.count++;
    if (text.length < prev.text.length) prev.text = text;
  } else map.set(key, { text, time, count: 1, score });
}

function rankBeginner(map: Map<string, { text: string; time: number; count: number; score: number }>) {
  return [...map.values()]
    .map((q) => ({ ...q, score: q.score + Math.min(8, (q.count - 1) * 2) }))
    .filter((q, _, all) => q.score >= (all.some((x) => x.score >= 6) ? 6 : 2))
    .sort((a, b) => b.score - a.score || b.count - a.count)
    .slice(0, 5)
    .map(({ text, time, count }) => ({ text, time, count }));
}

/* ---------------- fun bits ---------------- */
interface AgeSignals {
  msgs: number;
  polite: number;
  formal: number;
  lowercase: number;
  slang: number;
  emoji: number;
  nightOwlShare: number;
  avgPromptWords: number;
}

/** A tongue-in-cheek "age" from typing style: politeness & long formal prompts age you, slang/lowercase/3am de-age you. */
function computePromptAge(x: AgeSignals) {
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const f: { key: string; delta: number; up: string; down?: string }[] = [
    { key: 'polite', delta: clamp((x.polite / x.msgs) * 45, 0, 18), up: 'Says please like a grandparent' },
    { key: 'formal', delta: clamp((x.formal / x.msgs) * 50, 0, 14), up: 'Opens chats with “Hello, could you kindly…”' },
    {
      key: 'length',
      delta: clamp((x.avgPromptWords - 22) * 0.35, -8, 12),
      up: 'Writes prompts like handwritten letters',
      down: 'Prompts shorter than a text message',
    },
    { key: 'lower', delta: -clamp((x.lowercase / x.msgs) * 12, 0, 12), up: '', down: 'types everything in lowercase' },
    { key: 'slang', delta: -clamp((x.slang / x.msgs) * 40, 0, 15), up: '', down: 'Fluent in “bro”, “ngl” and “idk”' },
    { key: 'emoji', delta: -clamp((x.emoji / x.msgs) * 25, 0, 8), up: '', down: 'Emoji in your prompts 💀' },
    { key: 'night', delta: -clamp(x.nightOwlShare * 30, 0, 10), up: '', down: 'Awake at 3 AM like a teenager' },
  ];
  const age = Math.round(clamp(29 + f.reduce((s, v) => s + v.delta, 0), 13, 88));
  const reasons = f
    .filter((v) => Math.abs(v.delta) >= 1.5)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 3)
    .map((v) => (v.delta > 0 ? v.up : v.down!));
  const verdict =
    age >= 60
      ? 'Your AI imagines you in reading glasses, typing with one finger.'
      : age >= 42
        ? 'Responsible. Punctual. Probably owns a label maker.'
        : age >= 25
          ? 'Fully functioning adult energy. Mostly.'
          : age >= 18
            ? 'Chaotic college-student energy.'
            : 'Your AI thinks you should be doing homework.';
  return { age, reasons: reasons.length ? reasons : ['Perfectly average typing. Suspicious.'], verdict };
}

const ANIMALS = {
  owl: { emoji: '🦉', name: 'Night Owl', why: 'Wise-ish, nocturnal, and asking big questions while everyone else sleeps.' },
  retriever: { emoji: '🐕', name: 'Golden Retriever', why: 'Friendly, grateful and thanks the AI after every single answer. Good human.' },
  cat: { emoji: '🐈', name: 'Cat', why: 'Short commands, zero small talk, no thank-yous. The AI works for you.' },
  octopus: { emoji: '🐙', name: 'Octopus', why: 'Long, many-armed prompts juggling eight problems at once.' },
  ant: { emoji: '🐜', name: 'Ant', why: 'Shows up every day, carries ten times its weight in questions.' },
  monkey: { emoji: '🐒', name: 'Curious Monkey', why: 'Why? But why? But WHY? Endlessly, gloriously curious.' },
  raccoon: { emoji: '🦝', name: 'Raccoon', why: 'Digs through broken code at odd hours and somehow makes it work.' },
  squirrel: { emoji: '🐿️', name: 'Squirrel', why: 'Hyper-focused binges, then gone. Then back with 60 messages in a day.' },
  dolphin: { emoji: '🐬', name: 'Dolphin', why: 'Playful, clever, and drifts between every topic under the sea.' },
} as const;

function pickAnimal(x: {
  nightOwlShare: number;
  politeRate: number;
  avgPromptWords: number;
  longestStreak: number;
  questionShare: number;
  exclaimShare: number;
  bingeDay: number;
  topTopic: string;
}) {
  const scores: [keyof typeof ANIMALS, number][] = [
    ['raccoon', x.topTopic === 'Coding & Tech' && x.nightOwlShare > 0.12 ? 3 : 0],
    ['owl', x.nightOwlShare * 10],
    ['retriever', x.politeRate * 8 + x.exclaimShare * 2],
    ['cat', x.avgPromptWords < 10 && x.politeRate < 0.05 ? 2.6 : 0],
    ['octopus', x.avgPromptWords > 55 ? 2.2 + (x.avgPromptWords - 55) / 40 : 0],
    ['ant', x.longestStreak >= 10 ? 1.5 + x.longestStreak / 15 : 0],
    ['monkey', x.questionShare * 5],
    ['squirrel', x.bingeDay >= 40 ? 2.4 : 0],
    ['dolphin', 1.2],
  ];
  const [key] = scores.sort((a, b) => b[1] - a[1])[0];
  return ANIMALS[key];
}

/* ---------------- when your AI went rogue ---------------- */
interface RogueAcc {
  lastUserScript: string | null;
  nick: Map<string, number>;
  switches: Map<string, number>;
  corrections: Map<string, { text: string; time: number; count: number; score: number }>;
  correctionCount: number;
}
const newRogue = (): RogueAcc => ({ lastUserScript: null, nick: new Map(), switches: new Map(), corrections: new Map(), correctionCount: 0 });

const SCRIPTS: [string, RegExp][] = [
  ['Devanagari', /[\u0900-\u097F]/g],
  ['Bengali', /[\u0980-\u09FF]/g],
  ['Gujarati', /[\u0A80-\u0AFF]/g],
  ['Punjabi', /[\u0A00-\u0A7F]/g],
  ['Tamil', /[\u0B80-\u0BFF]/g],
  ['Telugu', /[\u0C00-\u0C7F]/g],
  ['Kannada', /[\u0C80-\u0CFF]/g],
  ['Malayalam', /[\u0D00-\u0D7F]/g],
  ['Arabic', /[\u0600-\u06FF]/g],
  ['Cyrillic', /[\u0400-\u04FF]/g],
  ['Japanese', /[\u3040-\u30FF]/g],
  ['Chinese', /[\u4E00-\u9FFF]/g],
  ['Korean', /[\uAC00-\uD7AF]/g],
];
/** dominant non-Latin script if it makes up a real chunk of the letters, else null */
function scriptOf(text: string): string | null {
  const sample = text.slice(0, 1500);
  const letters = (sample.match(/\p{L}/gu) ?? []).length;
  if (letters < 8) return null;
  let best: string | null = null;
  let bestN = 0;
  for (const [name, re] of SCRIPTS) {
    const n = (sample.match(re) ?? []).length;
    if (n > bestN) {
      best = name;
      bestN = n;
    }
  }
  return bestN / letters > 0.3 ? best : null;
}
function languageName(script: string, text: string) {
  if (script !== 'Devanagari') return script === 'Cyrillic' ? 'Russian' : script;
  const mr = (text.match(/(आहे|आणि|काय|नाही|मी|तुम्ही|भाऊ|करा|आपण|हे)/g) ?? []).length;
  const hi = (text.match(/(है|और|क्या|नहीं|मैं|आप|भाई|करें|हम|यह)/g) ?? []).length;
  return mr > hi ? 'Marathi' : 'Hindi';
}

// distinctive nicknames count anywhere; generic ones ("bro", "mate") only when used as an address
const NICK_ANY = /(?<![\p{L}])(bhau|bhai|bhava|yaar|dada|भाऊ|भाई|दादा)(?![\p{L}])/giu;
const NICK_ADDR = /(?:^|[.!?,\n]\s*|\b(?:hey|hi|hello|ok|okay|sure|yes|sorry|thanks|course|got it|alright)\s*,?\s+)(bro|buddy|boss|dude|champ|mate)(?=[\s,.!?]|$)/gi;
const NICK_NORM: Record<string, string> = { 'भाऊ': 'bhau', 'भाई': 'bhai', 'दादा': 'dada' };

// Hindi / Marathi typed in English letters ("haan bhai, ye dekho" / "ho bhau, he bagha")
const HINGLISH = /\b(hai|hain|nahi|nahin|kya|kyun|kaise|karo|karna|karein|haan|accha|acha|theek|thik|aap|tum|mera|meri|tera|yeh|woh|matlab|samjho|dekho|bilkul|zaroor|chalo|abhi|bahut|lekin|toh|mein|kijiye|batao|samajh)\b/g;
const MARATHI_ROM = /\b(ahe|aahe|ahes|kay|bagha|mhanje|kara|karto|kartoy|tumhi|tula|mala|ani|hoy|kasa|kashi|zala|jhala|kuthe|kiti|chhan|aapan|aata|sangto|sanga|nakki)\b/g;

function romanLang(text: string): string | null {
  const sample = text.slice(0, 1500).toLowerCase();
  const words = sample.split(/\s+/).length;
  if (words < 4) return null;
  const hi = sample.match(HINGLISH) ?? [];
  const mr = sample.match(MARATHI_ROM) ?? [];
  const best = mr.length > hi.length ? mr : hi;
  if (best.length < 3 || new Set(best).size < 3 || best.length / words < 0.1) return null;
  return best === mr ? 'Marathi' : 'Hinglish';
}

/** language label for a message: a non-Latin script, or romanized Hindi/Marathi, else null (≈ English) */
function langOf(text: string): string | null {
  const script = scriptOf(text);
  return script ? languageName(script, text) : romanLang(text);
}

function scanAssistant(r: RogueAcc, text: string) {
  const head = text.slice(0, 600);
  const all = text.slice(0, 6000);
  for (const m of [...all.matchAll(NICK_ANY), ...head.matchAll(NICK_ADDR)]) {
    const w = m[1].toLowerCase();
    const key = NICK_NORM[w] ?? w;
    r.nick.set(key, (r.nick.get(key) ?? 0) + 1);
  }
  const lang = langOf(text);
  // only a "switch" if the user wasn't writing in that language themselves
  if (lang && r.lastUserScript !== lang && !(lang === 'Hinglish' && r.lastUserScript === 'Hindi')) {
    r.switches.set(lang, (r.switches.get(lang) ?? 0) + 1);
  }
}

// user pushing back on the AI; weird-behaviour complaints score highest
const CORRECTIONS: [RegExp, number][] = [
  [/\b(stop|quit) (calling me|saying|using|talking|speaking|replying|responding|writing|answering|apologi[sz]ing|adding|with the)\b/, 10],
  [/\bwhy (are|r|do|did) (you|u) (talking|speaking|replying|calling|keep|write|writing|answer|answering|switch)/, 10],
  [/\b(speak|talk|reply|respond|answer|write|explain)( to me)? (in|only in) (english|hindi|marathi|plain english)\b/, 9],
  [/\b(don'?t|do not|never|pls don'?t|please don'?t) (call me|use emojis?|speak|talk|reply|respond|apologi[sz]e|say that|repeat)\b/, 9],
  [/\b(band kar|mat bol|bas kar|bolna band)\b/, 9],
  [/\b(i never (asked|said)|i didn'?t (ask|say)|that'?s not what i (asked|said|meant|wanted))\b/, 7],
  [/\byou (already|just) (said|told|gave|wrote) (that|this|me)\b/, 6],
  [/\byou('re| are) (wrong|hallucinating|making (that|this|things) up|not listening)\b/, 6],
  [/\byou (keep|kept) /, 6],
  [/^(no+|nope|wrong)[,.! ]+(that'?s|it'?s|this is|you'?re) (wrong|not|incorrect)/, 4],
  [/\bthat'?s (wrong|incorrect|not right|not correct)\b/, 3],
];

function scanUser(r: RogueAcc, text: string, time: number) {
  r.lastUserScript = langOf(text);
  if (text.length > 200) return;
  const lower = text.toLowerCase();
  let score = 0;
  for (const [re, w] of CORRECTIONS) if (re.test(lower)) score = Math.max(score, w);
  if (!score) return;
  r.correctionCount++;
  if (text.includes('\n') || SENSITIVE.test(lower) || /\S+@\S+\.\S+|https?:\/\/|\d{6,}/.test(lower)) return;
  const key = lower.replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim();
  const prev = r.corrections.get(key);
  if (prev) prev.count++;
  else r.corrections.set(key, { text, time, count: 1, score });
}

function summariseRogue(r: RogueAcc) {
  const topNick = [...r.nick.entries()].sort((a, b) => b[1] - a[1])[0];
  const topLang = [...r.switches.entries()].sort((a, b) => b[1] - a[1])[0];
  return {
    nickname: topNick && topNick[1] >= 3 ? { word: topNick[0], count: topNick[1] } : null,
    languageSwitch: topLang && topLang[1] >= 2 ? { lang: topLang[0], count: topLang[1] } : null,
    corrections: [...r.corrections.values()]
      .sort((a, b) => b.score - a.score || b.count - a.count)
      .slice(0, 4)
      .map(({ text, time, count }) => ({ text, time, count })),
    correctionCount: r.correctionCount,
  };
}
