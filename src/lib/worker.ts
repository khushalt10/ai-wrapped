import { parseFiles } from './parsers';
import { computeAll } from './stats';

const ctx = self as unknown as {
  postMessage: (m: unknown) => void;
  onmessage: ((e: MessageEvent<File[]>) => void) | null;
};

ctx.onmessage = async (e) => {
  try {
    const { conversations, detected, warnings } = await parseFiles(e.data, (msg) =>
      ctx.postMessage({ type: 'progress', msg }),
    );
    ctx.postMessage({ type: 'progress', msg: `Crunching ${conversations.length.toLocaleString()} conversations…` });
    ctx.postMessage({ type: 'done', result: computeAll(conversations, detected, warnings) });
  } catch (err) {
    ctx.postMessage({ type: 'error', error: err instanceof Error ? err.message : String(err) });
  }
};
