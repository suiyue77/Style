import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { get } from '@vercel/blob';
import { referenceFiles, references } from '../src/reference-library.js';

const files = new Set(references.flatMap(reference =>
  referenceFiles(reference).map(file => `${reference.slug}-${file}`),
));
const maxFileSize = 4 * 1024 * 1024;

function byteRange(header, size) {
  const match = typeof header === 'string' && /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return null;
  const suffix = !match[1];
  const start = suffix ? Math.max(0, size - Number(match[2])) : Number(match[1]);
  const end = suffix || !match[2] ? size - 1 : Math.min(Number(match[2]), size - 1);
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || end < start) return null;
  if (suffix && (!Number.isSafeInteger(Number(match[2])) || Number(match[2]) === 0)) return null;
  return { start, end };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex, noarchive');

  if (!['GET', 'HEAD'].includes(req.method)) {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).end();
  }
  if (!['production', 'preview'].includes(process.env.VERCEL_ENV)) return res.status(404).end();

  const name = req.query.file;
  if (!files.has(name)) return res.status(404).end();

  // Vercel Authentication (All Deployments) gates access before this function runs.
  // The connected private store is accessed with Vercel's project OIDC.
  try {
    const result = await get(name, { access: 'private' });
    if (result?.statusCode !== 200) return res.status(404).end();
    const { stream, blob } = result;
    const size = blob.size;
    if (!Number.isSafeInteger(size) || size < 1 || size > maxFileSize) {
      await stream.cancel();
      return res.status(502).end();
    }

    res.setHeader('Accept-Ranges', 'bytes');
    const range = req.method === 'GET' && req.headers.range;
    const part = range ? byteRange(range, size) : null;
    if (range && !part) {
      await stream.cancel();
      res.setHeader('Content-Range', `bytes */${size}`);
      return res.status(416).end();
    }

    res.setHeader('Content-Type', name.endsWith('.mp4') ? 'video/mp4' : 'image/webp');
    if (part) {
      const data = Buffer.from(await new Response(stream).arrayBuffer());
      res.setHeader('Content-Range', `bytes ${part.start}-${part.end}/${size}`);
      res.setHeader('Content-Length', part.end - part.start + 1);
      return res.status(206).end(data.subarray(part.start, part.end + 1));
    }

    res.setHeader('Content-Length', size);
    if (req.method === 'HEAD') {
      await stream.cancel();
      return res.status(200).end();
    }
    res.statusCode = 200;
    await pipeline(Readable.fromWeb(stream), res);
  } catch {
    if (res.headersSent) return res.destroy();
    res.removeHeader('Content-Length');
    return res.status(502).end();
  }
}
