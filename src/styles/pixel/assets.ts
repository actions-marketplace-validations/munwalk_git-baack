import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Assets, Moves } from './render.ts';

/** 움직임과 그림을 assets/pixel에서 읽는다. 그림은 쓸 때 읽는다 */
export function loadAssets(dir: string): Assets {
  const own = join(dir, 'pixel');
  const cache = new Map<string, string>();
  return {
    moves: JSON.parse(readFileSync(join(own, 'moves.json'), 'utf8')) as Moves,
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
