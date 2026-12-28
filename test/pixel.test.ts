import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { FLOCK } from '../src/flock.ts';
import { loadAssets } from '../src/styles/pixel/assets.ts';
import { BACKGROUNDS, type Scene, render } from '../src/styles/pixel/render.ts';

const root = join(import.meta.dirname, '..');
const assets = loadAssets(join(root, 'assets'));
const { moves } = assets;
const scene = (over: Partial<Scene> = {}): Scene => ({
  breed: { shape: 'lump', wool: 'milky' },
  background: 'field',
  night: false,
  ...over,
});
const everyScene = FLOCK.flatMap((breed) =>
  BACKGROUNDS.flatMap((background) => [false, true].map((night) => scene({ breed, background, night }))),
);
/** png 머리글에 적힌 너비와 높이 */
const size = (path: string) => {
  const png = Buffer.from(assets.image(path), 'base64');
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
};

test('양 그림에 모든 자세가 한 칸씩 들어 있다', () => {
  const [width, height] = moves.cell;
  for (const { shape, wool } of FLOCK) {
    for (const name of [wool, 'shadow_day', 'shadow_night']) {
      expect(size(`sheep/${shape}_${name}.png`)).toEqual([(width + moves.gap) * moves.poses.length, height]);
    }
  }
});

describe.each(BACKGROUNDS)('%s의 움직임', (background) => {
  const cuts = moves.scenes[background];

  test('한 바퀴는 45초쯤이다', () => {
    const seconds = (cuts.reduce((sum, [count]) => sum + count, 0) * moves.tick) / 1000;
    expect(Math.abs(seconds - 45)).toBeLessThan(2);
  });

  test('있는 그림만 쓰고, 화면 안에서 순간이동하지 않는다', () => {
    cuts.forEach(([count, x, up, pose, , , water], i) => {
      expect(count).toBeGreaterThan(0);
      expect(moves.poses).toContain(pose);
      expect(moves.water.cuts).toContain(water);
      const [, nextX, nextUp] = cuts[(i + 1) % cuts.length]!;
      const offscreen = x >= 118 && nextX <= -17;
      if (!offscreen) expect(Math.hypot(nextX - x, nextUp - up), `${i}`).toBeLessThan(10);
    });
  });
});

test('연못가에서는 물 위로 걷지 않는다', () => {
  for (const [, x] of moves.scenes.pond) expect(x + moves.cell[0]).toBeLessThanOrEqual(72);
});

describe('SVG', () => {
  test('모든 양과 배경이 낮과 밤 모두 200KB 이하이고 바깥 파일과 스크립트가 없다', () => {
    for (const s of everyScene) {
      const svg = render(s, assets);
      const label = JSON.stringify(s);
      expect(Buffer.byteLength(svg), label).toBeLessThanOrEqual(200_000);
      expect(/NaN(?=[px,%])|undefined|<script|href="(?!data:image\/png;base64,)/.test(svg), label).toBe(false);
    }
  });

  test('같은 입력이면 같은 SVG', () => {
    const input = scene({ breed: { shape: 'noodle', wool: 'inky' }, background: 'pond', night: true });
    expect(render(input, loadAssets(join(root, 'assets')))).toBe(render(input, assets));
  });

  test('움직임을 줄이는 설정이면 멈춰 서 있다', () => {
    expect(render(scene(), assets)).toContain('@media (prefers-reduced-motion:reduce){.x,.c,.s,.o{animation:none}}');
    expect(render(scene({ background: 'pond' }), assets)).toContain('{.x,.c,.s,.o,.w{animation:none}}');
  });
});
