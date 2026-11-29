import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const leehomTimedPosterPages = ['02', '04', '05', '06', '08', '09', '11', '12', '13', '14', '15'];

export function leehomLocalMediaStem(directory, variant, page, captureSource = false) {
  const hasAvantMaster = page === '03' || (!captureSource && leehomTimedPosterPages.includes(page));
  const avantStem = `leehom-avant-${page}`;
  if (variant === 'avant' && hasAvantMaster && existsSync(join(directory, `${avantStem}.mp4`))) {
    return avantStem;
  }
  return `leehom-${page}`;
}
