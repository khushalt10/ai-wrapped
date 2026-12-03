export type Source = 'chatgpt' | 'claude' | 'gemini';

export const SOURCE_LABEL: Record<Source, string> = {
  chatgpt: 'ChatGPT',
  claude: 'Claude',
  gemini: 'Gemini',
};

export const SOURCE_COLOR: Record<Source, string> = {
  chatgpt: '#34d399',
  claude: '#fb923c',
  gemini: '#60a5fa',
};

export interface Message {
  role: 'user' | 'assistant';
  text: string;
  time: number; // epoch ms
  model?: string;
}

export interface Conversation {
  id: string;
  title: string;
  source: Source;
  created: number; // epoch ms
  messages: Message[];
}

export interface Topic {
  name: string;
  count: number;
  share: number;
}

export interface WrappedStats {
  year: number;
  sources: { source: Source; conversations: number; messages: number; share: number }[];
  conversations: number;
  userMessages: number;
  aiMessages: number;
  userWords: number;
  aiWords: number;
  activeDays: number;
  longestStreak: number;
  busiestDay: { date: number; messages: number };
  hours: number[];
  peakHour: number;
  nightOwlShare: number;
  months: number[];
  topMonth: number;
  please: number;
  thanks: number;
  sorry: number;
  questions: number;
  avgPromptWords: number;
  topics: Topic[];
  keywords: string[];
  longestConversation: { title: string; messages: number; source: Source } | null;
  firstConversation: { title: string; date: number; source: Source } | null;
  models: { name: string; count: number }[];
  archetype: { name: string; tagline: string };
  promptAge: { age: number; reasons: string[]; verdict: string };
  spiritAnimal: { emoji: string; name: string; why: string };
}

export interface WrappedResult {
  years: number[];
  statsByYear: Record<number, WrappedStats>;
  detected: Source[];
  warnings: string[];
}
