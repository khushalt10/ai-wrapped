import JSZip from 'jszip';
import { canStreamZip, listZip, readZipText, ZipIncompleteError } from '../zip';
import type { Conversation, Message, Source } from '../types';

/* ---------------- ChatGPT ---------------- */
function parseChatGPT(data: any[]): Conversation[] {
  const out: Conversation[] = [];
  for (const c of data) {
    if (!c || typeof c !== 'object' || !c.mapping) continue;
    const created = (c.create_time ?? 0) * 1000;
    const messages: Message[] = [];
    for (const node of Object.values<any>(c.mapping)) {
      const m = node?.message;
      if (!m) continue;
      const role = m.author?.role;
      if (role !== 'user' && role !== 'assistant') continue;
      const content = m.content ?? {};
      let text = '';
      if (Array.isArray(content.parts)) {
        text = content.parts.filter((p: unknown) => typeof p === 'string').join('\n');
      } else if (typeof content.text === 'string') {
        text = content.text;
      }
      if (!text.trim()) continue;
      messages.push({
        role,
        text,
        time: m.create_time ? m.create_time * 1000 : created,
        model: m.metadata?.model_slug,
      });
    }
    if (!messages.length) continue;
    messages.sort((a, b) => a.time - b.time);
    out.push({
      id: c.id ?? c.conversation_id ?? String(created),
      title: c.title || 'Untitled chat',
      source: 'chatgpt',
      created: created || messages[0].time,
      messages,
    });
  }
  return out;
}

/* ---------------- Claude ---------------- */
function parseClaude(data: any[]): Conversation[] {
  const out: Conversation[] = [];
  for (const c of data) {
    if (!c || !Array.isArray(c.chat_messages)) continue;
    const messages: Message[] = [];
    for (const m of c.chat_messages) {
      let text: string = typeof m.text === 'string' ? m.text : '';
      if (!text && Array.isArray(m.content)) {
        text = m.content
          .filter((p: any) => p?.type === 'text' && typeof p.text === 'string')
          .map((p: any) => p.text)
          .join('\n');
      }
      if (!text.trim()) continue;
      messages.push({
        role: m.sender === 'human' ? 'user' : 'assistant',
        text,
        time: Date.parse(m.created_at) || Date.parse(c.created_at) || 0,
      });
    }
    if (!messages.length) continue;
    out.push({
      id: c.uuid ?? String(c.created_at),
      title: c.name || 'Untitled chat',
      source: 'claude',
      created: Date.parse(c.created_at) || messages[0].time,
      messages,
    });
  }
  return out;
}

/* ---------------- Gemini (Google Takeout "My Activity" JSON) ---------------- */
const stripHtml = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();

function parseGemini(data: any[]): Conversation[] {
  const items = data
    .filter((i) => i && typeof i.title === 'string' && i.time)
    .filter((i) => /gemini|bard/i.test(i.header ?? '') || (i.products ?? []).some((p: string) => /gemini|bard/i.test(p)))
    .filter((i) => i.title.startsWith('Prompted '))
    .map((i) => ({
      prompt: i.title.slice('Prompted '.length),
      response: Array.isArray(i.safeHtmlItem) ? stripHtml(i.safeHtmlItem.map((h: any) => h?.html ?? '').join(' ')) : '',
      time: Date.parse(i.time),
    }))
    .filter((i) => !Number.isNaN(i.time))
    .sort((a, b) => a.time - b.time);

  // Takeout has no conversation ids: group prompts less than 30 min apart into one chat.
  const out: Conversation[] = [];
  let cur: Conversation | null = null;
  let last = 0;
  for (const it of items) {
    if (!cur || it.time - last > 30 * 60 * 1000) {
      cur = {
        id: `gemini-${it.time}`,
        title: it.prompt.length > 60 ? it.prompt.slice(0, 57) + '…' : it.prompt,
        source: 'gemini',
        created: it.time,
        messages: [],
      };
      out.push(cur);
    }
    cur.messages.push({ role: 'user', text: it.prompt, time: it.time });
    if (it.response) cur.messages.push({ role: 'assistant', text: it.response, time: it.time + 1 });
    last = it.time;
  }
  return out;
}

/* ---------------- detection ---------------- */
function detect(data: unknown): Source | null {
  if (!Array.isArray(data) || !data.length) return null;
  const sample = data.slice(0, 20);
  if (sample.some((c: any) => c && c.mapping)) return 'chatgpt';
  if (sample.some((c: any) => c && Array.isArray(c.chat_messages))) return 'claude';
  if (data.some((c: any) => c && /gemini|bard/i.test(c.header ?? ''))) return 'gemini';
  return null;
}

const PARSERS: Record<Source, (d: any[]) => Conversation[]> = {
  chatgpt: parseChatGPT,
  claude: parseClaude,
  gemini: parseGemini,
};

export interface ParseOutput {
  conversations: Conversation[];
  detected: Source[];
  warnings: string[];
}

export async function parseFiles(files: File[], onProgress?: (msg: string) => void): Promise<ParseOutput> {
  const conversations: Conversation[] = [];
  const detected = new Set<Source>();
  const warnings: string[] = [];

  const handleJson = (name: string, raw: string) => {
    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch {
      return false;
    }
    const src = detect(data);
    if (!src) return false;
    onProgress?.(`Reading your ${src === 'chatgpt' ? 'ChatGPT' : src === 'claude' ? 'Claude' : 'Gemini'} history…`);
    const convs = PARSERS[src](data as any[]);
    conversations.push(...convs);
    detected.add(src);
    return convs.length > 0;
  };

  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.zip')) {
      onProgress?.(`Unzipping ${file.name}…`);
      // conversations.json, or the newer split ChatGPT export: conversations-000.json, conversations-001.json, …
      const wanted = (name: string) => {
        const n = name.toLowerCase();
        const base = n.split('/').pop() ?? '';
        return /^conversations(-\d+)?\.json$/.test(base) || (n.includes('gemini') && n.endsWith('.json'));
      };
      let names: string[];
      let read: (name: string) => Promise<string>;
      try {
        // Fast path: read only the chat files, never the (possibly gigabytes of) images.
        if (!canStreamZip()) throw new Error('no streaming');
        const list = await listZip(file);
        names = list.map((e) => e.name);
        read = (name) => readZipText(file, list.find((e) => e.name === name)!);
      } catch (err) {
        if (err instanceof ZipIncompleteError) {
          warnings.push(
            `${file.name} looks incomplete. The download probably didn't finish. Download it again (a computer on Wi-Fi works best for big exports) and drop it here.`,
          );
          continue;
        }
        const zip = await JSZip.loadAsync(file);
        names = Object.keys(zip.files).filter((n) => !zip.files[n].dir);
        read = (name) => zip.file(name)!.async('string');
      }
      let found = false;
      for (const name of names.filter(wanted)) {
        found = handleJson(name, await read(name)) || found;
      }
      if (!found) {
        const hasGeminiHtml = names.some((n) => /my activity\/gemini/i.test(n) && n.endsWith('.html'));
        const geminiProduct = names.some((n) => /takeout\/gemini( in workspace)?\//i.test(n));
        const claudeOther = names.some((n) => /^(users|projects|frames|light_metadata)/i.test(n.split('/').pop() ?? ''));
        warnings.push(
          hasGeminiHtml
            ? `${file.name}: your Gemini activity was exported as HTML. Re-export from Google Takeout with My Activity's format set to JSON.`
            : geminiProduct
              ? `${file.name}: this is the "Gemini" product export (Gems & settings), not your chats. In Takeout, tick My Activity → only "Gemini Apps" → JSON instead.`
              : claudeOther
                ? `${file.name}: this Claude file doesn't contain chats. Download the one labelled "conversations" (conversations-000.zip).`
                : `${file.name}: couldn't find any chat history inside.`,
        );
      }
    } else if (lower.endsWith('.json')) {
      const raw = await file.text();
      if (/"data_files"\s*:/.test(raw.slice(0, 2000)) && /claude\.ai\/export/.test(raw)) {
        warnings.push(
          `${file.name} is Claude's download list, not your chats. Open the link labelled "conversations" inside it, download conversations-000.zip and drop that here.`,
        );
      } else if (!handleJson(file.name, raw)) warnings.push(`${file.name}: not a recognised chat export.`);
    } else {
      warnings.push(`${file.name}: unsupported file type (use .zip or .json).`);
    }
  }

  return { conversations, detected: [...detected], warnings };
}
