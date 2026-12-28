import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import opentype from 'opentype.js';
import type { Assets, TagSpot } from './render.ts';
import type { State } from '../../sheep.ts';

/** 폰트는 assets/font에서, 이름표 자리와 그림은 assets/classic에서 읽는다. 그림은 쓸 때 읽는다 */
export function loadAssets(dir: string): Assets {
  const font = readFileSync(join(dir, 'font/Gaegu-Bold.ttf'));
  const own = join(dir, 'classic');
  const tag = JSON.parse(readFileSync(join(own, 'sheep/tag.json'), 'utf8')) as {
    stand: Record<State, TagSpot | null>;
  };
  const cache = new Map<string, string>();
  return {
    font: opentype.parse(new Uint8Array(font).buffer),
    tagSpots: tag.stand,
    image(path) {
      let base64 = cache.get(path);
      if (base64 === undefined) {
        base64 = readFileSync(join(own, path)).toString('base64');
        cache.set(path, base64);
      }
      return base64;
    },
  };
}
