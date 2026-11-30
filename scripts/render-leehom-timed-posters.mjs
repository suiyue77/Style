import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { leehomTimedPosterPages } from '../src/leehom-media-files.js';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STYLE_PLAYWRIGHT ?? 'playwright');
const [base = 'http://127.0.0.1:47924', ...pages] = process.argv.slice(2);
const url = new URL('/watch/leehom-avant-source/', base);
if (url.hostname !== '127.0.0.1' || !pages.length || pages.some(page => !leehomTimedPosterPages.includes(page))) {
  throw new Error('Pass a loopback preview URL and one or more timed avant page numbers.');
}
const media = resolve('.local-reference');
const outputDir = resolve(process.env.STYLE_RENDER_OUTPUT_DIR ?? media);
mkdirSync(outputDir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 540, height: 720 } });

try {
  const cdp = await page.context().newCDPSession(page);
  for (const number of pages) {
    const source = resolve(media, `leehom-${number}.mp4`);
    if (!existsSync(source)) throw new Error(`Missing source for page ${number}`);
    const probe = JSON.parse(execFileSync('ffprobe', [
      '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate,nb_frames,duration', '-of', 'json', source,
    ])).streams[0];
    const [numerator, denominator] = probe.r_frame_rate.split('/').map(Number);
    const rate = numerator / denominator;
    const frames = Number(probe.nb_frames) || Math.round(Number(probe.duration) * rate);

    await page.goto(url.href);
    await page.addStyleTag({ content: `
      html, body { margin: 0; overflow: hidden; }
      .screening { display: block; height: 720px; --screen-size: 540px; }
      astro-dev-toolbar { display: none !important; }
    ` });
    const selector = `.avant-poster[data-page="${Number(number)}"]`;
    await page.locator(selector).evaluate(node => {
      const screen = document.createElement('div');
      screen.className = 'screening';
      const viewport = document.createElement('div');
      viewport.className = 'screen-music';
      const poster = node.cloneNode(true);
      poster.classList.add('in-view');
      viewport.append(poster);
      screen.append(viewport);
      document.body.replaceChildren(screen);
    });
    const card = page.locator(selector);
    await card.evaluate(async node => {
      await document.fonts.ready;
      await Promise.all([...node.querySelectorAll('img')].map(img => {
        img.loading = 'eager';
        return img.decode();
      }));
    });

    const video = card.locator('video');
    const handle = await video.elementHandle();
    if (!(await video.getAttribute('data-poster-src'))?.endsWith(`/leehom-${number}.mp4`)) {
      throw new Error(`Page ${number} did not load its original source.`);
    }
    await video.evaluate(v => {
      v.classList.add('visible');
      v.src = v.dataset.posterSrc;
      v.load();
    });
    await page.waitForFunction(v => v?.readyState >= 2, handle);
    const bounds = await card.boundingBox();
    if (!bounds || bounds.x !== 0 || bounds.y !== 0 || bounds.width !== 540 || bounds.height !== 720) {
      throw new Error(`Page ${number} must render at 540 × 720.`);
    }

    const output = resolve(outputDir, `leehom-avant-${number}.mp4`);
    const temporary = output.replace('.mp4', '.rendering.mp4');
    const encoder = spawn('ffmpeg', [
      '-v', 'error', '-y', '-f', 'image2pipe', '-framerate', probe.r_frame_rate, '-vcodec', 'png', '-i', 'pipe:0',
      '-i', source, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'libx264', '-threads', '2', '-preset', 'veryfast',
      '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', temporary,
    ], { stdio: ['pipe', 'ignore', 'inherit'] });
    const finished = once(encoder, 'close');
    encoder.stdin.on('error', () => {});
    const transitions = [];
    let lastPhase;
    try {
      for (let frame = 0; frame < frames; frame++) {
        const time = (frame + .1) / rate;
        const phase = await video.evaluate(async (v, t) => {
          if (Math.abs(v.currentTime - t) > .0001) {
            await new Promise((resolve, reject) => {
              const timeout = setTimeout(() => reject(new Error('Video seek timed out')), 3000);
              v.addEventListener('seeked', () => { clearTimeout(timeout); resolve(); }, { once: true });
              v.currentTime = t;
            });
          }
          const poster = v.closest('.avant-poster');
          const phase = Number(poster.dataset.avantPhase ?? 0);
          const cues = poster.dataset.avantCues.split(',').map(Number);
          const start = phase ? cues[phase - 1] * v.duration : 0;
          for (const animation of poster.getAnimations({ subtree: true })) {
            animation.pause();
            animation.currentTime = Math.max(0, (t - start) * 1000);
          }
          return phase;
        }, time);
        if (phase !== lastPhase) {
          transitions.push({ frame, seconds: frame / rate, phase });
          lastPhase = phase;
        }
        const { data } = await cdp.send('Page.captureScreenshot', {
          format: 'png', optimizeForSpeed: true, captureBeyondViewport: true, clip: { ...bounds, scale: 1 },
        });
        const png = Buffer.from(data, 'base64');
        if (png.readUInt32BE(16) !== 540 || png.readUInt32BE(20) !== 720) {
          throw new Error(`Page ${number} screenshot is not 540 × 720.`);
        }
        if (frame === 0) writeFileSync(resolve(outputDir, `leehom-avant-${number}-render-check.png`), png);
        if (!encoder.stdin.write(png)) await once(encoder.stdin, 'drain');
      }
    } finally {
      encoder.stdin.end();
    }
    const [code] = await finished;
    if (code !== 0) throw new Error(`FFmpeg exited ${code} for page ${number}`);
    const receipt = { page: number, frames, frameRate: probe.r_frame_rate, transitions };
    writeFileSync(output.replace('.mp4', '.json'), JSON.stringify(receipt, null, 2) + '\n');
    const sourceNotes = readFileSync(source.replace('.mp4', '.txt'), 'utf8');
    writeFileSync(output.replace('.mp4', '.txt'), `${sourceNotes.trim()}\n\n先锋整页 540×720 本机渲染，沿用原切片音轨。提示时点：${transitions.map(cue => cue.seconds.toFixed(3)).join('、')} 秒。\n`);
    renameSync(temporary, output);
    console.log(JSON.stringify(receipt));
  }
} finally {
  await browser.close();
}
