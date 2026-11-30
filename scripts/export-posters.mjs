import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, mkdtempSync, existsSync, renameSync, rmSync, writeFileSync, copyFileSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { leehomLocalMediaStem } from '../src/leehom-media-files.js';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STYLE_PLAYWRIGHT ?? 'playwright');
const variant = process.env.STYLE_EXPORT_VARIANT ?? 'stable';
if (!['stable', 'avant'].includes(variant)) throw new Error(`Unknown export edition: ${variant}`);
const avant = variant === 'avant';
const prefix = avant ? 'leehom-avant' : 'leehom';
const url = process.argv[2] ?? `http://127.0.0.1:47833/${prefix}/`;
const referenceAudio = process.argv[3] && resolve(process.argv[3]);
const baselineOutput = resolve(process.env.STYLE_EXPORT_DIR ?? 'public/exports');
const privateOutput = resolve('.local-reference');
const localClips = process.env.STYLE_EXPORT_LOCAL_CLIPS === '1';
if (avant && referenceAudio) throw new Error('The reference-audio archive is only supported for the stable edition.');
if (localClips && referenceAudio) throw new Error('Use local clips or reference audio in separate runs.');
const exportedClips = [];
const work = mkdtempSync(join(tmpdir(), 'style-export-'));
const run = (command, args, cwd = work) => execFileSync(command, args, { cwd, stdio: 'inherit', timeout: 90_000 });
const ffmpeg = args => run('ffmpeg', ['-nostdin', '-y', '-v', 'error', ...args]);

const png = join(work, 'png');
const live = join(work, 'live');
const sound = join(work, 'sound');
const liveSound = join(work, 'live-with-reference-audio');
const frames = join(work, 'frames');
for (const directory of [png, live, sound, liveSound, frames]) mkdirSync(directory);

let browser;
try {
  const pair = join(work, 'make-live-photo');
  run('swiftc', ['-suppress-warnings', resolve('scripts/make-live-photo.swift'), '-o', pair]);
  browser = await chromium.launch({ executablePath: process.env.STYLE_CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const page = await browser.newPage({ viewport: { width: 540, height: 720 }, reducedMotion: 'no-preference' });
  await page.goto(url, { waitUntil: 'networkidle' });
  const renderedEdition = await page.locator('body').getAttribute('data-leehom-variant');
  if (renderedEdition !== variant) throw new Error(`Expected ${variant} at ${url}, got ${renderedEdition ?? 'no edition'}.`);
  await page.addStyleTag({ content: `
    html, body { overflow: hidden !important; }
    .music-issue { width: 540px !important; }
    .music-issue > .masthead, .pagination, .poster-audio, .issue-sources, .poster-export, .poster-local-sound, astro-dev-toolbar { display: none !important; }
    .poster-clip { transition: none !important; }
    .music-issue .deck { scroll-snap-type: none; }
  ` });
  const cards = page.locator('.music-poster');
  const total = await cards.count();
  if (total !== 16) throw new Error(`Expected 16 posters at ${url}, found ${total}.`);
  for (let index = 0; index < total; index++) {
    const number = String(index + 1).padStart(2, '0');
    const name = `leehom-${number}`;
    const still = join(png, `${name}.png`);
    const prefix = join(live, name);
    const mediaStem = leehomLocalMediaStem(privateOutput, variant, number);
    const clip = join(privateOutput, `${mediaStem}.mp4`);
    const card = cards.nth(index);
    await card.evaluate(async node => {
      const deck = node.parentElement;
      deck.scrollTo({ left: Array.from(deck.children).indexOf(node) * deck.clientWidth, behavior: 'instant' });
      for (const img of node.querySelectorAll('img')) {
        img.loading = 'eager';
        await img.decode();
      }
      await document.fonts.ready;
    });
    await page.waitForFunction(n => document.querySelector('output')?.textContent?.startsWith(`${n} /`), index + 1);
    await card.evaluate(node => {
      for (const animation of node.getAnimations({ subtree: true })) {
        animation.pause();
        animation.currentTime = 0;
      }
      const clip = node.querySelector('video');
      if (clip) {
        clip.classList.remove('visible');
        clip.style.visibility = 'hidden';
      }
    });
    await page.screenshot({ path: still });
    const dedicatedComposition = mediaStem.startsWith('leehom-avant-');
    const withLocalAudio = localClips && index > 0 && index < total - 1 && existsSync(clip);
    if (withLocalAudio || dedicatedComposition) {
      let movie = clip;
      if (withLocalAudio) {
        ffmpeg(['-i', clip, '-map', '0:a:0', '-f', 'null', '-']);
        exportedClips.push({ number, mediaStem });
      } else {
        movie = join(work, 'composition-silent.mp4');
        ffmpeg(['-i', clip, '-map', '0:v:0', '-c:v', 'copy', '-an', movie]);
      }
      const keyframe = join(frames, 'keyframe.png');
      ffmpeg(['-ss', '1', '-i', movie, '-frames:v', '1', keyframe]);
      run(pair, [keyframe, movie, prefix]);
      run(pair, ['--verify', prefix]);
      continue;
    }
    const motion = index > 0 && index < total - 1;
    let input;
    if (motion) {
      const frameCount = 18;
      for (let frame = 0; frame < frameCount; frame++) {
        await card.evaluate(async (node, frame) => {
          const time = frame / 6;
          for (const animation of node.getAnimations({ subtree: true })) {
            animation.pause();
            animation.currentTime = time * 1000;
          }
          const clip = node.querySelector('video');
          if (!clip || frame === 0) return;
          if (!clip.src) clip.src = clip.dataset.posterSrc;
          if (clip.readyState < 2) await new Promise((resolve, reject) => {
            clip.addEventListener('loadeddata', resolve, { once: true });
            clip.addEventListener('error', reject, { once: true });
          });
          clip.pause();
          clip.style.visibility = 'visible';
          clip.classList.add('visible');
          await new Promise(resolve => {
            clip.addEventListener('seeked', resolve, { once: true });
            clip.currentTime = time;
          });
        }, frame);
        await page.screenshot({ path: join(frames, `${frame}.png`) });
      }
      copyFileSync(join(frames, '6.png'), still);
      input = ['-framerate', '6', '-i', join(frames, '%d.png')];
    } else {
      input = ['-loop', '1', '-framerate', '24', '-i', still];
    }
    const movie = join(work, 'poster.mp4');
    ffmpeg([...input, '-t', '3', '-vf', 'fps=24', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', movie]);
    run(pair, [still, movie, prefix]);
    run(pair, ['--verify', prefix]);

    if (referenceAudio) {
      const source = join(referenceAudio, `${number}.mp4`);
      const localPrefix = join(liveSound, name);
      if (existsSync(source)) {
        const audio = join(sound, `${number}.m4a`);
        ffmpeg(['-i', source, '-map', '0:a:0', '-vn', '-c:a', 'aac', '-b:a', '144k', '-movflags', '+faststart', audio]);
        const soundtrack = join(work, 'with-sound.mp4');
        ffmpeg(['-i', movie, '-i', audio, '-map', '0:v:0', '-map', '1:a:0', '-t', '3',
          '-c:v', 'copy', '-c:a', 'aac', soundtrack]);
        run(pair, [still, soundtrack, localPrefix]);
        run(pair, ['--verify', localPrefix]);
      } else {
        for (const extension of ['jpg', 'mov'])
          copyFileSync(`${prefix}.${extension}`, `${localPrefix}.${extension}`);
      }
    }
  }

  const issue = JSON.parse(readFileSync('src/content/leehom.json', 'utf8'));
  const issueCredits = issue.references.map(({ label, url }) => `${label}\n${url}`);
  const clipCredits = exportedClips.flatMap(({ number, mediaStem }) => {
    const source = join(privateOutput, `${mediaStem}.txt`);
    return existsSync(source) ? [`第 ${number} 页本机成片\n${readFileSync(source, 'utf8').trim()}`] : [];
  });
  const credits = [...issueCredits, ...clipCredits].join('\n\n');
  for (const directory of [png, live, ...(referenceAudio ? [liveSound] : [])]) {
    writeFileSync(join(directory, 'CREDITS.txt'), `王力宏声音档案\n\n${credits}\n`);
  }
  const guide = '每页是一组同名 JPG 和 MOV。解压后在 Mac「照片」中成对导入。网页下载 ZIP 不会直接写入 iPhone 相册。\n';
  if (avant && localClips && exportedClips.length !== total - 2) {
    throw new Error(`Avant edition requires ${total - 2} local clips; found ${exportedClips.length}.`);
  }
  if (localClips && !exportedClips.length) throw new Error('No local edition clips were found.');
  const editionGuide = avant ? '先锋版海报与配对。\n' : '';
  const clipGuide = localClips
    ? `与首页使用相同音画的页码：${exportedClips.map(({ number }) => number).join('、')}。仅供本机个人学习。相册实际长按时长以真机为准。\n`
    : '';
  writeFileSync(join(live, 'IMPORT.txt'), editionGuide + guide + clipGuide);
  if (referenceAudio) writeFileSync(join(liveSound, 'IMPORT.txt'), guide + '本包含用户提供的参考原声，仅用于本机。\n');
  const output = localClips || avant ? privateOutput : baselineOutput;
  const archives = [
    [png, `${prefix}-png${localClips ? '-sample' : ''}.zip`, output],
    [live, `${prefix}-live-photo${localClips ? '-sample' : ''}.zip`, output],
    ...(referenceAudio ? [[liveSound, 'leehom-live-photo-with-audio.zip', privateOutput]] : [])
  ];
  for (const [source, name, output] of archives) {
    mkdirSync(output, { recursive: true });
    const archive = join(work, name);
    run('zip', ['-q', '-r', archive, '.'], source);
    renameSync(archive, join(output, name));
  }
  if (referenceAudio) {
    const destination = join(privateOutput, 'sound');
    mkdirSync(destination, { recursive: true });
    for (const file of readdirSync(sound)) copyFileSync(join(sound, file), join(destination, file));
  }
} finally {
  await browser?.close();
  rmSync(work, { recursive: true, force: true });
}
