import { toBlob } from 'html-to-image';

/** Render a DOM node to PNG. Elements marked data-noshare (controls, progress bars) are left out. */
export async function nodeToFile(node: HTMLElement, name: string, pixelRatio = 3) {
  const blob = await toBlob(node, {
    pixelRatio,
    cacheBust: true,
    filter: (n) => !(n instanceof HTMLElement && n.dataset.noshare !== undefined),
  });
  if (!blob) throw new Error('Could not render image');
  return new File([blob], name, { type: 'image/png' });
}

export function download(file: File) {
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement('a'), { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Native share sheet on phones (Instagram, WhatsApp…); falls back to a download on desktop. */
export async function shareFile(file: File, title: string) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title, text: `${title} — made with AI Wrapped` });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
    }
  }
  download(file);
  return 'downloaded';
}
