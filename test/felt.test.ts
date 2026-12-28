import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { FLOCK, SHAPES } from '../src/flock.ts';
import { loadAssets } from '../src/styles/felt/assets.ts';
import { BACKGROUNDS, COMMON, type Scene, commonOn, render, timeline } from '../src/styles/felt/render.ts';

const root = join(import.meta.dirname, '..');
const assets = loadAssets(join(root, 'assets'));
const scene = (over: Partial<Scene> = {}): Scene => ({
  breed: { shape: 'lump', wool: 'milky' },
  background: 'field',
  common: 'graze',
  night: false,
  ...over,
});
const everyScene = FLOCK.flatMap((breed) =>
  BACKGROUNDS.flatMap((background) =>
    COMMON.flatMap((common) => [false, true].map((night) => scene({ breed, background, common, night }))),
  ),
);

test('공통행동은 날마다 돌아가며 나온다', () => {
  const days = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31'].map(commonOn);
  expect(new Set(days.slice(0, 3)).size).toBe(3);
  expect(days[3]).toBe(days[0]);
});

describe.each(SHAPES)('%s의 움직임', (shape) => {
  const scenes = COMMON.flatMap((common) =>
    [false, true].map((night) => scene({ breed: { shape, wool: 'milky' }, common, night })),
  );

  test('밖에서 들어와 밖으로 나가고, 중간에 순간이동하지 않는다', () => {
    for (const s of scenes) {
      const { sheep } = timeline(s, assets.moves);
      expect(sheep[0]![1]).toBeLessThan(0);
      expect(sheep.at(-1)![1]).toBeGreaterThan(830 + 100);
      sheep.slice(1).forEach(([, x, y], i) => {
        const [, beforeX, beforeY] = sheep[i]!;
        expect(Math.hypot(x - beforeX, y - beforeY), `${s.common} ${i}`).toBeLessThan(25);
      });
    }
  });

  test('나비와 반딧불이는 noodle에게만 오고, 양이 떠나기 전에 떠난다', () => {
    for (const s of scenes) {
      const { sheep, bug } = timeline(s, assets.moves);
      const sum = (frames: readonly (readonly [number, ...unknown[]])[]) => frames.reduce((a, [ms]) => a + ms, 0);
      expect(bug.length > 0).toBe(shape === 'noodle');
      expect(sum(bug)).toBeLessThan(sum(sheep));
    }
  });
});

describe('SVG', () => {
  test('모든 양, 배경, 행동이 낮과 밤 모두 200KB 이하이고 바깥 파일과 스크립트가 없다', () => {
    for (const s of everyScene) {
      const svg = render(s, assets);
      const label = JSON.stringify(s);
      expect(Buffer.byteLength(svg), label).toBeLessThanOrEqual(200_000);
      expect(/NaN(?=[px,%])|undefined|<script|href="(?!data:image\/webp;base64,)/.test(svg), label).toBe(false);
    }
  }, 30_000);

  test('같은 입력이면 같은 SVG', () => {
    const input = scene({ breed: { shape: 'noodle', wool: 'inky' }, night: true });
    expect(render(input, loadAssets(join(root, 'assets')))).toBe(render(input, assets));
  });

  test('밤에 어둡게 하는 필터는 창(안쪽 svg)이 아니라 창을 감싼 g에 건다', () => {
    expect(render(scene({ night: true }), assets)).toMatch(/<g class="r" filter="url\(#n\)"><svg [^>]*><g class="c">/);
  });

  test('움직임을 줄이는 설정이면 멈춰 서 있다', () => {
    expect(render(scene(), assets)).toContain('@media (prefers-reduced-motion:reduce){.x,.r,.c,.s,.b,.w{animation:none}}');
  });
});
