import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { State } from '../sheep.ts';
import type { Color } from '../styles/classic/render.ts';
import type { Layout } from './play.ts';

export interface Assets {
  layout: Layout;
  /** 도트 양과 같은 자세 순서와, 옷 그림에 위에서부터 놓인 색 */
  poses: string[];
  sulkyPoses: string[];
  colors: Color[];
  /** 말풍선 그림의 너비 */
  bubble: Record<State, number>;
  /** assets 폴더 기준 경로의 png를 base64로 */
  image(path: string): string;
}

/** 잔디밭은 assets/grass에서, 옷과 삐진 양은 assets/pixel에서 읽는다. 그림은 쓸 때 읽는다 */
export function loadAssets(dir: string): Assets {
  const json = (path: string) => JSON.parse(readFileSync(join(dir, path), 'utf8'));
  const { poses, sulky_poses: sulkyPoses, colors, bubble } = json('pixel/moves.json');
  const cache = new Map<string, string>();
  return {
    layout: json('grass/layout.json') as Layout,
    poses,
    sulkyPoses,
    colors,
    bubble,
    image(path) {
      let base64 = cache.get(path);
      if (base64 === undefined) {
        base64 = readFileSync(join(dir, path)).toString('base64');
        cache.set(path, base64);
      }
      return base64;
    },
  };
}
