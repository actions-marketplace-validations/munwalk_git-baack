import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { BACKGROUNDS } from '../src/background.ts';
import { FLOCK, SHAPES } from '../src/flock.ts';
import { CLOTHES, STATES } from '../src/sheep.ts';
import { loadAssets } from '../src/styles/pixel/assets.ts';
import { COLORS } from '../src/styles/classic/render.ts';
import { type Scene, render } from '../src/styles/pixel/render.ts';

const root = join(import.meta.dirname, '..');
const assets = loadAssets(join(root, 'assets'));
const { moves } = assets;
const scene = (over: Partial<Scene> = {}): Scene => ({
  breed: { shape: 'lump', wool: 'milky' },
  background: 'field',
  night: false,
  state: 'fluffy',
  clothes: [],
  color: 'navy',
  ...over,
});
const everyScene = FLOCK.flatMap((breed) =>
  BACKGROUNDS.flatMap((background) =>
    STATES.flatMap((state) =>
      [false, true].map((night) => scene({ breed, background, night, state, clothes: CLOTHES, color: 'rainbow' })),
    ),
  ),
);
/** png 머리글에 적힌 너비와 높이 */
const size = (path: string) => {
  const png = Buffer.from(assets.image(path), 'base64');
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
};

const [width, height] = moves.cell;
const sheetWidth = (state: string) =>
  (width + moves.gap) * (state === 'sulky' ? moves.sulky_poses : moves.poses).length;

test('양과 그림자 그림에 상태마다 모든 자세가 한 칸씩 들어 있다', () => {
  for (const { shape, wool } of FLOCK) {
    for (const state of STATES) {
      for (const name of [`${wool}/${state}`, `shadow/${state}_day`, `shadow/${state}_night`]) {
        expect(size(`sheep/${shape}_${name}.png`), name).toEqual([sheetWidth(state), height]);
      }
    }
  }
});

test('옷 그림에 모든 색과 낮과 밤 그림자가 한 줄씩 들어 있다', () => {
  expect(moves.colors).toEqual([...COLORS]);
  for (const shape of SHAPES) {
    for (const state of ['fluffy', 'shorn', 'sulky']) {
      for (const item of CLOTHES) {
        const rows = COLORS.length + 2;
        expect(size(`clothes/${shape}_${state}_${item}.png`)).toEqual([sheetWidth(state), rows * (height + moves.gap)]);
      }
    }
  }
});

test('삐지면 한자리에 돌아앉아 있다', () => {
  for (const [, x, up, pose, left] of moves.sulk) {
    expect([x, up, left]).toEqual([52, 0, 0]);
    expect(moves.sulky_poses).toContain(pose);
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
      expect(/NaN(?=[px,%])|undefined|<script|href="(?!data:image\/png;base64,|#k\d")/.test(svg), label).toBe(false);
    }
  });

  test('같은 입력이면 같은 SVG', () => {
    const input = scene({ breed: { shape: 'noodle', wool: 'inky' }, background: 'pond', night: true });
    expect(render(input, loadAssets(join(root, 'assets')))).toBe(render(input, assets));
  });

  test('움직임을 줄이는 설정이면 멈춰 서 있다', () => {
    const still = (over: Partial<Scene>) => /reduce\)\{([^{]*)\{animation:none\}\}/.exec(render(scene(over), assets))?.[1];
    expect(still({})).toBe('.x,.c,.s,.o,.b,.t');
    expect(still({ background: 'pond' })).toBe('.x,.c,.s,.o,.b,.t,.w');
    expect(still({ state: 'dirty' })).toBe('.x,.c,.s,.o,.b,.t,.f,.f0,.f1');
  });

  test('파리는 꼬질하거나 삐졌을 때만 온다', () => {
    const flies = STATES.filter((state) => render(scene({ state }), assets).includes('class="f0"'));
    expect(flies).toEqual(['dirty', 'sulky']);
  });

  test('가진 옷만 입는다', () => {
    const worn = (clothes: Scene['clothes']) => render(scene({ clothes }), assets).match(/<use /g)?.length ?? 0;
    expect([worn([]), worn(['hat']), worn(['hat', 'socks'])]).toEqual([0, 2, 4]);
  });

  test('말풍선은 화면 밖으로 나가지 않는다', () => {
    for (const s of everyScene) {
      const frames = /@keyframes b\{(.*)\}/.exec(render(s, assets))![1]!;
      const wide = (moves.bubble[s.state] * 4) / 7;
      const spots = [...frames.matchAll(/translate\(([\d.-]+)px,([\d.-]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
      const shown = spots.filter(([x]) => x !== -99);
      expect(shown.length).toBeGreaterThan(0);
      for (const [x, y] of shown) {
        expect(x).toBeGreaterThan(0);
        expect(x! + wide).toBeLessThan(120);
        expect(y).toBeGreaterThan(0);
      }
    }
  });
});
