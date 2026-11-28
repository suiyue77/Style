import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const source = process.argv[2];
if (!source) throw new Error('请传入包含 01.webp 至 16.webp 的本机文件夹路径');

const destination = '.local-reference';
const files = new Set();
const pages = Array.from({ length: 16 }, (_, index) => {
  const number = String(index + 1).padStart(2, '0');
  const image = `${number}.webp`;
  const video = `${number}.mp4`;
  files.add(image);
  const page = { title: `第 ${index + 1} 页`, label: '本地参考', image: `private-reference/${image}`, alt: `原帖第 ${index + 1} 页的画面` };
  if (index > 0 && index < 15) {
    files.add(video);
    page.video = `private-reference/${video}`;
  }
  return page;
});
for (const filename of files) {
  if (!existsSync(join(source, filename))) throw new Error(`缺少 ${filename}`);
}
mkdirSync(destination, { recursive: true });
for (const filename of files) copyFileSync(join(source, filename), join(destination, filename));
writeFileSync('src/content/local-reference.json', JSON.stringify({
  slug: 'local-reference', title: 'Mamase Mamasa', subtitle: '本地学习预览', pages,
}, null, 2));
