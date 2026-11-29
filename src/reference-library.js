export const references = [
  {
    slug: 'mamase-mamasa',
    title: 'Mamase Mamasa',
    author: 'BUYPOLODISORDER',
    source: 'https://www.douyin.com/note/7712774926550476150',
    takeaway: '用静态封面开场，中段让动作和声音继续讲述，最后用一张静态图收尾。',
    pageCount: 16,
    videoPages: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  },
];

const fileName = (page, extension) => `${String(page).padStart(2, '0')}.${extension}`;

export function referenceFiles(reference) {
  return Array.from({ length: reference.pageCount }, (_, index) => fileName(index + 1, 'webp'))
    .concat(reference.videoPages.map(page => fileName(page, 'mp4')));
}

export function referenceMediaPath(reference, file) {
  return `api/reference-media?file=${reference.slug}-${file}`;
}

export function referenceIssue(reference, local) {
  const mediaPath = file => local ? `private-reference/${file}` : referenceMediaPath(reference, file);
  return {
    slug: reference.slug,
    title: reference.title,
    subtitle: `${reference.author} 的图文作品 · Style 复刻`,
    pages: Array.from({ length: reference.pageCount }, (_, index) => {
      const page = index + 1;
      return {
        title: index === 0 ? reference.title : `第 ${page} 页`,
        label: '设计参考',
        alt: `原帖第 ${page} 页的画面`,
        image: mediaPath(fileName(page, 'webp')),
        video: reference.videoPages.includes(page) ? mediaPath(fileName(page, 'mp4')) : undefined,
      };
    }),
  };
}
