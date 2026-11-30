import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import { leehomTimedPosterPages } from './src/leehom-media-files.js';

const avantMedia = new RegExp(`^/private-reference/(leehom-avant-(?:03|${leehomTimedPosterPages.join('|')})\\.mp4)$`);

export default defineConfig({
  base: process.env.STYLE_BASE ?? '/',
  output: 'static',
  vite: {
    plugins: [{
      name: 'local-reference-media',
      apply: 'serve',
      configureServer(server) {
        server.middlewares.use(async (request, response, next) => {
          const match = request.url?.match(/^\/private-reference\/((?:0[1-9]|1[0-6])\.(webp|mp4))$/);
          const privateAudio = process.env.STYLE_PRIVATE_AUDIO === '1'
            && ['localhost', '127.0.0.1'].includes(server.config.server.host);
          const extra = privateAudio && (request.url?.match(avantMedia) ?? request.url?.match(
            /^\/private-reference\/(sound\/(?:0[2-9]|1[0-5])\.m4a|leehom-(?:0[2-9]|1[0-5])\.mp4|leehom-live-photo-(?:with-audio|sample)\.zip|leehom-png-sample\.zip|leehom-avant-(?:live-photo|png)(?:-sample)?\.zip)$/
          ));
          const localExport = privateAudio && request.url?.match(
            /^\/exports\/(leehom-(?:live-photo|png)\.zip)$/
          );
          const path = match?.[1] ?? extra?.[1] ?? localExport?.[1];
          if (!path) return next();
          const file = new URL(`./.local-reference/${path}`, import.meta.url);
          const info = await stat(file).catch(() => null);
          if (!info?.isFile()) return next();
          const types = { mp4: 'video/mp4', webp: 'image/webp', m4a: 'audio/mp4', zip: 'application/zip' };
          response.setHeader('Content-Type', types[path.split('.').at(-1)]);
          if (extra || localExport) response.setHeader('Cache-Control', 'private, no-store');
          const range = /\.(?:m4a|mp4)$/.test(path) && request.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
          if (range) {
            const start = Number(range[1]);
            const end = range[2] ? Math.min(Number(range[2]), info.size - 1) : info.size - 1;
            if (start >= info.size || end < start) {
              response.writeHead(416, { 'Content-Range': `bytes */${info.size}` });
              return response.end();
            }
            response.writeHead(206, {
              'Accept-Ranges': 'bytes',
              'Content-Range': `bytes ${start}-${end}/${info.size}`,
              'Content-Length': end - start + 1
            });
            return createReadStream(file, { start, end }).pipe(response);
          }
          response.setHeader('Content-Length', info.size);
          createReadStream(file).pipe(response);
        });
      },
    }],
  },
});
