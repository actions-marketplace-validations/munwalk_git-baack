import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { loadAssets } from '../src/styles/classic/assets.ts';
import { COLORS, type Scene, TAG_ROOM, bubbleSpan, inkHeight, nameFontSize, nameLetters, nameLines, render } from '../src/styles/classic/render.ts';
import { MEADOWS } from '../src/meadow.ts';
import { PERCH, flight } from '../src/styles/classic/butterfly.ts';
import { CLOTHES, STATES } from '../src/sheep.ts';

const root = join(import.meta.dirname, '..');
const assets = loadAssets(join(root, 'assets'));
/** 그림 속 글자가 우연히 걸리지 않게 뺀다 */
const withoutImages = (svg: string) => svg.replace(/base64,[\w+/=]+/g, 'base64,');
const scene = (over: Partial<Scene> = {}): Scene => ({
  meadow: 'cloud',
  state: 'fluffy',
  clothes: [],
  color: 'navy',
  name: 'munwalk',
  night: false,
  ...over,
});

describe('이름 나누기', () => {
  test.each([
    ['7자', 'munwalk', ['munwalk']],
    ['12자', 'twelve-chars', ['twelve-chars']],
    ['13자', 'kim-developer', ['kim-', 'developer']],
    ['20자', 'frontend-engineer-kr', ['frontend-', 'engineer-kr']],
    ['24자', 'abcdefghijklmnopqrstuvwx', ['abcdefghijkl', 'mnopqrstuvwx']],
    ['25자', 'abcdefghijklmnopqrstuvwxy', ['abcdefghijkl', 'mnopqrstu...']],
    ['39자', 'a-very-long-github-username-of-39-chars', ['a-very-long-', 'github-us...']],
    ['"-"가 없는 13자', 'abcdefghijklm', ['abcdefg', 'hijklm']],
    ['"-"가 있지만 한쪽이 12자를 넘음', 'a-bcdefghijklmnop', ['a-bcdefgh', 'ijklmnop']],
    ['한글 13자', '가나다라마바사아자차카타파', ['가나다라마바사', '아자차카타파']],
  ])('%s', (_, name, lines) => {
    expect(nameLines(name)).toEqual(lines);
  });

  test.each(['munwalk', 'WWWWWWWWWWWW', 'WWWWWWWWWWWWWWWWWWWWWWWW', '가나다라마바사아자차카타파'])(
    '%s의 폭은 양 너비의 16.5%% 이하',
    (name) => {
      const lines = nameLines(name);
      const size = nameFontSize(assets.font, lines);
      for (const line of lines) {
        expect(assets.font.getAdvanceWidth(line, size)).toBeLessThanOrEqual(360 * 0.165 + 0.01);
      }
      expect(size).toBeLessThanOrEqual(360 * (lines.length === 1 ? 0.07 : 0.036));
    },
  );
});

describe('이름표 안에 들어가기', () => {
  const names = ['kim', 'gjpqy', 'munwalk', 'kim-developer', 'abcdefghijklmnopqrstuvwx', '가나다라마바사아자차카타파'];

  test.each(['fluffy', 'dusty', 'dirty', 'shorn'] as const)('%s: 글자가 보이는 높이를 넘지 않는다', (state) => {
    for (const name of names) {
      const ink = inkHeight(nameLetters(name, state, assets.font));
      expect(ink.top, name).toBeGreaterThanOrEqual(TAG_ROOM[state].top - 0.01);
      expect(ink.bottom, name).toBeLessThanOrEqual(TAG_ROOM[state].bottom + 0.01);
    }
  });

  test('빈칸뿐인 이름은 비워둔다', () => {
    expect(nameLetters('  ', 'fluffy', assets.font)).toEqual([]);
  });
});

test.each(STATES)('%s: 말풍선이 그림 밖으로 나가지 않는다', (state) => {
  const { left, right } = bubbleSpan(state, assets.font);
  expect(left).toBeGreaterThanOrEqual(16);
  expect(right).toBeLessThanOrEqual(840 - 16);
});

describe('SVG', () => {
  test('같은 입력이면 같은 SVG', () => {
    const input = scene({ state: 'dirty', clothes: CLOTHES, night: true });
    expect(render(input, loadAssets(join(root, 'assets')))).toBe(render(input, assets));
  });

  test.each(MEADOWS)('%s: 어떤 양이 옷을 다 입어도 낮과 밤 모두 200KB 이하', (meadow) => {
    for (const state of STATES)
      for (const color of COLORS)
        for (const night of [false, true]) {
          const svg = render(scene({ meadow, state, color, night, clothes: CLOTHES, name: 'W'.repeat(39) }), assets);
          expect(Buffer.byteLength(svg), `${state} ${color}`).toBeLessThanOrEqual(200_000);
        }
  }, 20_000);

  test.each(MEADOWS)('%s: id가 겹치지 않고, 가리키는 것이 모두 있다', (meadow) => {
    for (const night of [false, true]) {
      const svg = withoutImages(render(scene({ meadow, night, clothes: CLOTHES }), assets));
      const ids = [...svg.matchAll(/ id="(\w+)"/g)].map((m) => m[1]);
      expect(new Set(ids).size).toBe(ids.length);
      for (const [, id] of svg.matchAll(/(?:href="|url\()#(\w+)/g)) expect(ids).toContain(id);
      for (const [, name] of svg.matchAll(/animation:(\w+) /g)) expect(svg).toContain(`@keyframes ${name}{`);
      expect(svg).not.toMatch(/NaN|undefined/);
    }
  });

  test('구름은 cloud에만 있다', () => {
    expect(render(scene({ meadow: 'cloud' }), assets)).toContain('class="cloud"');
    expect(render(scene({ meadow: 'green' }), assets)).not.toContain('class="cloud"');
  });

  test('이름은 글자가 아니라 path로만 들어간다', () => {
    const svg = withoutImages(render(scene({ name: '<b>&양' }), assets));
    expect(svg).not.toContain('<b>');
    expect(svg).not.toContain('&');
    expect(svg).not.toContain('NaN');
    expect(svg).not.toContain('<text');
  });

  test('삐진 양은 등을 돌려서 이름이 없다', () => {
    const sulky = (name: string) => render(scene({ state: 'sulky', name }), assets);
    expect(sulky('munwalk')).toBe(sulky('someone'));
  });

  test('바깥 파일과 스크립트가 없다', () => {
    const svg = render(scene({ clothes: CLOTHES, night: true }), assets);
    expect(svg).not.toContain('<script');
    expect(svg.match(/href="(?!data:image\/webp;base64,|#)/g)).toBeNull();
  });
});

test.each(STATES)('%s: 나비가 머리에 6초 앉았다가 그림 밖으로 나간다', (state) => {
  for (const perch of PERCH[state]) {
    const moments = flight(21, { x: -30, y: 150 }, [{ x: 130, y: 190 }, perch, { x: 890, y: 150 }], perch);
    const sitting = moments.filter((m) => m.sitting);
    expect(sitting.at(-1)!.time - sitting[0]!.time).toBeCloseTo(6, 0);
    for (const { x, y } of sitting) expect(Math.hypot(x - perch.x, y - perch.y)).toBeLessThan(4);
    expect(moments.at(-1)!.x).toBeGreaterThan(840);
  }
});
