import firstLight from './content/first-light.json';
import { referenceMediaPath, references } from './reference-library.js';

const mamase = references.find(reference => reference.slug === 'mamase-mamasa');
const mamaseCover = import.meta.env.DEV ? 'private-reference/01.webp' : referenceMediaPath(mamase, '01.webp');

export const cases = [
  {
    slug: 'page-turn-films',
    title: '翻页短片',
    reference: mamase,
    editions: [
      {
        title: 'HTML 初版',
        screening: 'watch/archive/',
        summary: '保留早期单文件版的黑底画面、翻页和声音开关。',
        path: `references/${mamase.slug}/html/`,
        cover: mamaseCover,
        appearance: 'archive',
      },
      {
        title: 'Astro 复刻',
        screening: 'watch/reference/',
        summary: '把同一组 16 页接入 Style 阅读器，加入阅读进度。',
        path: `references/${mamase.slug}/`,
        cover: mamaseCover,
        appearance: 'reader',
      },
      {
        title: firstLight.title,
        screening: 'watch/first-light/',
        kind: '原创延伸',
        summary: '用同一种翻页形式，讲一个关于光影和观察的新故事。',
        path: `${firstLight.slug}/`,
        cover: firstLight.coverArtwork,
        appearance: 'original',
      },
    ],
  },
];
