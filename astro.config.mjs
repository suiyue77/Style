import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { defineConfig } from 'astro/config';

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
          if (!match) return next();
          const file = new URL(`./.local-reference/${match[1]}`, import.meta.url);
          const info = await stat(file).catch(() => null);
          if (!info?.isFile()) return next();
          response.setHeader('Content-Type', match[1].endsWith('.mp4') ? 'video/mp4' : 'image/webp');
          response.setHeader('Content-Length', info.size);
          createReadStream(file).pipe(response);
        });
      },
    }],
  },
});
