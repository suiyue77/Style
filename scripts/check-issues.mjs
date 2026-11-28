import { existsSync, readdirSync, readFileSync } from 'node:fs';

const slugs = new Set();
const requiredText = value => typeof value === 'string' && value.trim().length > 0;

for (const filename of readdirSync('src/content').filter(name => name.endsWith('.json') && name !== 'local-reference.json')) {
  const issue = JSON.parse(readFileSync(`src/content/${filename}`, 'utf8'));
  if (!requiredText(issue.slug) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(issue.slug) || slugs.has(issue.slug) || issue.slug === 'local-reference') {
    throw new Error(`${filename}: slug 无效或重复`);
  }
  slugs.add(issue.slug);
  if (!requiredText(issue.title) || !requiredText(issue.subtitle) || !Array.isArray(issue.pages) || !issue.pages.length) {
    throw new Error(`${filename}: 需要标题、副标题和至少一页`);
  }
  issue.pages.forEach((page, index) => {
    const location = `${filename} 第 ${index + 1} 页`;
    if (!requiredText(page.title) || !requiredText(page.label)) throw new Error(`${location}: 需要标题和栏目`);
    if (page.image && typeof page.alt !== 'string') throw new Error(`${location}: 图片需要 alt 字段`);
    for (const media of [page.image, page.video]) {
      if (media === undefined) continue;
      if (typeof media !== 'string' || !/^media\/[\w/-]+\.(webp|png|jpe?g|mp4)$/i.test(media) || !existsSync(`public/${media}`)) {
        throw new Error(`${location}: 媒体路径无效或文件缺失`);
      }
    }
  });
}
