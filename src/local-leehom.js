import { existsSync } from 'node:fs';
import { leehomLocalMediaStem } from './leehom-media-files.js';

export function localLeehomEdition(issue, variant = 'stable') {
  if (issue.slug !== 'leehom' || !import.meta.env.DEV || process.env.STYLE_PRIVATE_AUDIO !== '1') return issue;
  return {
    ...issue,
    pages: issue.pages.map((page, index) => {
      const number = String(index + 1).padStart(2, '0');
      const clip = `${leehomLocalMediaStem('.local-reference', variant, number)}.mp4`;
      return existsSync(`.local-reference/${clip}`) ? { ...page, clip: `private-reference/${clip}` } : page;
    }),
  };
}
