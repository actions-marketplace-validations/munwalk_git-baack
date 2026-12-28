import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { BACKGROUNDS, backgroundOn } from '../src/background.ts';
import { draw } from '../src/draw.ts';
import { meadowOn } from '../src/meadow.ts';
import { type Favorite, breedName, flockOf, shownOn } from '../src/flock.ts';
import type { Config } from '../src/config.ts';
import type { Sheep } from '../src/sheep.ts';

const dir = join(import.meta.dirname, '../assets');
const config = { style: 'felt', background: null, favorite: null, username: 'munwalk', timezone: 'Asia/Seoul', name: 'munwalk', color: 'navy' } as const;
const sheep: Sheep = { state: 'fluffy', wool: 1, met: 1, clothes: ['hat'], rainbow: false };
const flock = flockOf('munwalk', 1);
const days = Array.from({ length: 800 }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));
const file = (path: string) => readFileSync(join(dir, path)).toString('base64');

describe('랜덤 배경', () => {
  test.each(['munwalk', 'octocat', 'a'])('%s: 이틀 연속 같지 않고 네 가지가 고르게 나온다', (username) => {
    const seen = days.map((day) => backgroundOn(username, day));
    seen.slice(1).forEach((background, i) => expect(background).not.toBe(seen[i]));
    for (const background of BACKGROUNDS) {
      const times = seen.filter((b) => b === background).length;
      expect(times).toBeGreaterThanOrEqual(198);
      expect(times).toBeLessThanOrEqual(202);
    }
  });

  test('사람마다 순서가 다르고, 아이디의 대소문자는 상관없다', () => {
    const order = (username: string) => days.map((day) => backgroundOn(username, day)).join();
    expect(order('munwalk')).not.toBe(order('octocat'));
    expect(order('munwalk')).toBe(order('MunWalk'));
  });
});

const STYLED = [
  ['pixel', 'png'],
  ['felt', 'webp'],
] as const;

test.each(STYLED)('%s: 배경을 안 적으면 random이고, 낮과 밤의 배경이 같다', (style, type) => {
  for (const today of days.slice(0, 4)) {
    const { day, night, note } = draw({ ...config, style }, sheep, flock, today, dir);
    const background = backgroundOn('munwalk', today);
    expect(note).toBe(`Style: ${style}. Dusty Noodle, background: ${background}.`);
    expect(day).toContain(file(`${style}/background/${background}_day.${type}`));
    expect(night).toContain(file(`${style}/background/${background}_night.${type}`));
  }
});

test.each(STYLED)('%s: 고른 배경은 날이 바뀌어도 그대로다', (style) => {
  for (const today of days.slice(0, 4)) {
    expect(draw({ ...config, style, background: 'hill' }, sheep, flock, today, dir).note).toContain('hill');
  }
});

test.each(STYLED)('%s: 이름은 안 쓰므로 폰트에 없는 글자여도 된다', (style) => {
  expect(() => draw({ ...config, style, name: '🐑' }, sheep, flock, days[0]!, dir)).not.toThrow();
  expect(() => draw({ ...config, style: 'classic', name: '🐑' }, sheep, flock, days[0]!, dir)).toThrow(/^name: /);
});

describe('classic의 들판', () => {
  const classic = (background: Config['background'], today = '2026-07-01', timezone = 'Asia/Seoul') =>
    draw({ ...config, style: 'classic', background, timezone }, sheep, flock, today, dir);

  test('안 적으면 random이고, 낮과 밤의 들판이 같다', () => {
    for (const today of ['2026-04-01', '2026-10-10', '2026-12-25', '2027-01-05']) {
      const { day, night, note } = classic(null, today);
      const meadow = meadowOn('random', 'munwalk', today, 'Asia/Seoul');
      expect(note).toBe(`Style: classic. Background: ${meadow}.`);
      expect(day).toContain(file(`classic/meadow/${meadow}_day.webp`));
      expect(night).toContain(file(`classic/meadow/${meadow}_night.webp`));
      expect(classic('random', today).day).toBe(day);
    }
  });

  test('고른 들판은 계절이 바뀌어도 그대로고, season은 시간대의 계절을 따른다', () => {
    expect(classic('christmas').note).toContain('christmas');
    expect(classic('season').note).toContain('cloud');
    expect(classic('season', '2026-07-01', 'Australia/Sydney').note).toContain('frost');
  });

  test('다른 스타일의 배경이면 랜덤으로 그리고 알려준다', () => {
    expect(classic('pond').day).toBe(classic(null).day);
    expect(classic('pond').note).toContain('"pond" is only for the pixel and felt styles');
    for (const background of ['christmas', 'season'] as const) {
      const { day, note } = draw({ ...config, background }, sheep, flock, days[0]!, dir);
      expect(day).toBe(draw(config, sheep, flock, days[0]!, dir).day);
      expect(note).toContain(`"${background}" is only for the classic style`);
    }
  });
});

test('무지개색을 얻었으면 고른 색 대신 쓴다', () => {
  const { day } = draw(config, { ...sheep, rainbow: true }, flock, days[0]!, dir);
  expect(day).toContain(file('felt/clothes/hat_rainbow.webp'));

  const dots = (color: 'navy' | 'pink', rainbow: boolean) =>
    draw({ ...config, style: 'pixel', color }, { ...sheep, rainbow }, flock, days[0]!, dir).day;
  expect(dots('pink', true)).toBe(dots('navy', true));
  expect(dots('navy', true)).not.toBe(dots('navy', false));
});

describe('대표 양', () => {
  const met = flockOf('munwalk', 4);
  const drawFor = (favorite: Favorite, style: 'classic' | 'pixel' | 'felt' = 'pixel') =>
    draw({ ...config, style, favorite }, sheep, met, days[0]!, dir);

  test.each(STYLED)('%s: 안 고르면 마지막에 온 양, 고르면 고른 양이 나온다', (style) => {
    expect(drawFor(null, style).day).toContain('git-baack: Milky Lump');
    for (const breed of met) {
      const { day, note } = drawFor(breed, style);
      expect(day).toContain(`git-baack: ${breedName(breed)}`);
      expect(note).not.toContain('have not met');
    }
  });

  test('아직 못 만났으면 마지막에 온 양이 나오고, 못 만났다고 알려준다', () => {
    const { day, note } = drawFor(flockOf('munwalk', 5).at(-1)!);
    expect(day).toBe(drawFor(null).day);
    expect(note).toContain('have not met');
  });

  test('random이면 그날의 양이 나오고, 못 만났다는 말은 없다', () => {
    const { day, note } = drawFor('random');
    expect(day).toContain(`git-baack: ${breedName(shownOn(met, 'random', config.username, days[0]!))}`);
    expect(note).not.toContain('have not met');
  });

  test('classic은 양이 한 종류라서 안 쓴다고 알려준다', () => {
    expect(drawFor(met[0]!, 'classic').day).toBe(drawFor(null, 'classic').day);
    expect(drawFor(met[0]!, 'classic').note).toContain('"favorite" was ignored');
  });
});
