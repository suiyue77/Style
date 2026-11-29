import { existsSync } from 'node:fs';

export function localLeehomEdition(issue) {
  if (issue.slug !== 'leehom' || !import.meta.env.DEV || process.env.STYLE_PRIVATE_AUDIO !== '1') return issue;
  return {
    ...issue,
    pages: issue.pages.map((page, index) => {
      const name = `leehom-${String(index + 1).padStart(2, '0')}.mp4`;
      return existsSync(`.local-reference/${name}`) ? { ...page, clip: `private-reference/${name}` } : page;
    }),
  };
}
