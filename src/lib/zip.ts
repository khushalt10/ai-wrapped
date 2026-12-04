/**
 * Minimal zip reader that never loads the whole archive.
 *
 * ChatGPT exports can be gigabytes, almost all of it images and attachments, while the chats
 * themselves are a few MB. Loading the full zip (as JSZip does) runs phones out of memory.
 * Instead we read the central directory from the end of the file, then slice out and
 * inflate only the entries we need.
 */
export interface ZipEntry {
  name: string;
  method: number; // 0 = stored, 8 = deflate
  compSize: number;
  size: number;
  offset: number; // local header offset
}

export class ZipIncompleteError extends Error {}

const bytes = async (blob: Blob, start: number, end: number) =>
  new DataView(await blob.slice(start, end).arrayBuffer());
const u64 = (v: DataView, at: number) => Number(v.getBigUint64(at, true));

export async function listZip(file: Blob): Promise<ZipEntry[]> {
  // End of central directory record: 22 bytes + up to 64 KB of comment, at the very end.
  const tailStart = Math.max(0, file.size - 22 - 65535);
  const tail = await bytes(file, tailStart, file.size);
  let eocd = -1;
  for (let i = tail.byteLength - 22; i >= 0; i--) {
    if (tail.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new ZipIncompleteError('end of zip not found');

  let count = tail.getUint16(eocd + 10, true);
  let cdSize = tail.getUint32(eocd + 12, true);
  let cdOffset = tail.getUint32(eocd + 16, true);

  // Zip64: real values live in the zip64 end-of-central-directory record.
  if (count === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
    const loc = eocd - 20;
    if (loc < 0 || tail.getUint32(loc, true) !== 0x07064b50) throw new ZipIncompleteError('zip64 locator missing');
    const recAt = u64(tail, loc + 8);
    const rec = await bytes(file, recAt, recAt + 56);
    if (rec.getUint32(0, true) !== 0x06064b50) throw new ZipIncompleteError('zip64 record missing');
    count = u64(rec, 32);
    cdSize = u64(rec, 40);
    cdOffset = u64(rec, 48);
  }
  if (cdOffset + cdSize > file.size) throw new ZipIncompleteError('central directory past end of file');

  const cd = await bytes(file, cdOffset, cdOffset + cdSize);
  const dec = new TextDecoder();
  const out: ZipEntry[] = [];
  let p = 0;
  for (let n = 0; n < count && p + 46 <= cd.byteLength; n++) {
    if (cd.getUint32(p, true) !== 0x02014b50) break;
    const method = cd.getUint16(p + 10, true);
    let compSize = cd.getUint32(p + 20, true);
    let size = cd.getUint32(p + 24, true);
    const nameLen = cd.getUint16(p + 28, true);
    const extraLen = cd.getUint16(p + 30, true);
    const commentLen = cd.getUint16(p + 32, true);
    let offset = cd.getUint32(p + 42, true);
    const name = dec.decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nameLen));

    // zip64 extra field (id 1) holds the 64-bit values that overflowed, in this order
    let e = p + 46 + nameLen;
    const eEnd = e + extraLen;
    while (e + 4 <= eEnd) {
      const id = cd.getUint16(e, true);
      const len = cd.getUint16(e + 2, true);
      if (id === 1) {
        let q = e + 4;
        if (size === 0xffffffff) (size = u64(cd, q)), (q += 8);
        if (compSize === 0xffffffff) (compSize = u64(cd, q)), (q += 8);
        if (offset === 0xffffffff) offset = u64(cd, q);
      }
      e += 4 + len;
    }
    if (!name.endsWith('/')) out.push({ name, method, compSize, size, offset });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

export async function readZipText(file: Blob, e: ZipEntry): Promise<string> {
  const head = await bytes(file, e.offset, e.offset + 30);
  if (head.getUint32(0, true) !== 0x04034b50) throw new ZipIncompleteError('bad local header');
  const start = e.offset + 30 + head.getUint16(26, true) + head.getUint16(28, true);
  const data = file.slice(start, start + e.compSize);
  if (e.method === 0) return data.text();
  if (e.method === 8) return new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  throw new Error(`unsupported zip compression (${e.method})`);
}

export const canStreamZip = () => typeof DecompressionStream !== 'undefined' && typeof Blob.prototype.stream === 'function';
