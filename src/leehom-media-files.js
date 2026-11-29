import { existsSync } from 'node:fs';
import { join } from 'node:path';

export function leehomLocalMediaStem(directory, variant, page) {
  if (variant === 'avant' && page === '03' && existsSync(join(directory, 'leehom-avant-03.mp4'))) {
    return 'leehom-avant-03';
  }
  return `leehom-${page}`;
}
