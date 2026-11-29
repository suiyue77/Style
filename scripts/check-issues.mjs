import { existsSync, readdirSync, readFileSync } from 'node:fs';

const slugs = new Set(['agent', 'references', 'watch', 'local-reference']);
const imagePattern = /^media\/[\w/-]+\.(webp|png|jpe?g)$/i;
const videoPattern = /^media\/[\w/-]+\.mp4$/i;

function checkMedia(path, pattern, location) {
  if (path === undefined) return;
  if (typeof path !== 'string' || !pattern.test(path) || !existsSync(`public/${path}`)) {
    throw new Error(`${location}: 媒体路径无效或文件缺失`);
  }
}
const requiredText = value => typeof value === 'string' && value.trim().length > 0;

for (const filename of readdirSync('src/content').filter(name => name.endsWith('.json') && name !== 'local-reference.json')) {
  const issue = JSON.parse(readFileSync(`src/content/${filename}`, 'utf8'));
  if (!requiredText(issue.slug) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(issue.slug) || slugs.has(issue.slug)) {
    throw new Error(`${filename}: slug 无效或重复`);
  }
  slugs.add(issue.slug);
  if (!requiredText(issue.title) || !requiredText(issue.subtitle) || !Array.isArray(issue.pages) || !issue.pages.length) {
    throw new Error(`${filename}: 需要标题、副标题和至少一页`);
  }
  checkMedia(issue.coverArtwork, imagePattern, `${filename} 封面`);
  issue.pages.forEach((page, index) => {
    const location = `${filename} 第 ${index + 1} 页`;
    if (!requiredText(page.title) || !requiredText(page.label)) throw new Error(`${location}: 需要标题和栏目`);
    if (page.image && typeof page.alt !== 'string') throw new Error(`${location}: 图片需要 alt 字段`);
    checkMedia(page.image, imagePattern, location);
    checkMedia(page.video, videoPattern, location);
    checkMedia(page.clip, videoPattern, location);
    if (page.officialPerformance !== undefined) {
      const { bvid, url } = page.officialPerformance ?? {};
      if (typeof bvid !== 'string' || !/^BV[A-Za-z0-9]{10}$/.test(bvid)
        || url !== `https://www.bilibili.com/video/${bvid}/`) {
        throw new Error(`${location}: 官方现场来源须使用对应的哔哩哔哩原帖`);
      }
    }
    checkMedia(page.picture, imagePattern, location);
    page.photos?.forEach(photo => checkMedia(photo, imagePattern, location));
  });
}
