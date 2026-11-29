import { existsSync } from 'node:fs';
import { leehomLocalMediaStem, leehomTimedPosterPages } from './leehom-media-files.js';

export function localLeehomEdition(issue, variant = 'stable', captureSource = false) {
  if (issue.slug !== 'leehom' || !import.meta.env.DEV || process.env.STYLE_PRIVATE_AUDIO !== '1') return issue;
  return {
    ...issue,
    pages: issue.pages.map((page, index) => {
      const number = String(index + 1).padStart(2, '0');
      const stem = leehomLocalMediaStem('.local-reference', variant, number, captureSource);
      const clip = `${stem}.mp4`;
      const fullPoster = leehomTimedPosterPages.includes(number) && stem.startsWith('leehom-avant-');
      return existsSync(`.local-reference/${clip}`) ? { ...page, clip: `private-reference/${clip}`, fullPoster } : page;
    }),
  };
}
