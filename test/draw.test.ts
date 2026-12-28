import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { BACKGROUNDS, backgroundOn } from '../src/background.ts';
import { draw } from '../src/draw.ts';
import type { Sheep } from '../src/sheep.ts';

const dir = join(import.meta.dirname, '../assets');
const config = { style: 'felt', background: null, username: 'munwalk', name: 'munwalk', color: 'navy' } as const;
const sheep: Sheep = { state: 'fluffy', wool: 1, met: 1, clothes: ['hat'], rainbow: false };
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
    const { day, night, note } = draw({ ...config, style }, sheep, today, dir);
    const background = backgroundOn('munwalk', today);
    expect(note).toBe(`Style: ${style}. Dusty Noodle, background: ${background}.`);
    expect(day).toContain(file(`${style}/background/${background}_day.${type}`));
    expect(night).toContain(file(`${style}/background/${background}_night.${type}`));
  }
});

test.each(STYLED)('%s: 고른 배경은 날이 바뀌어도 그대로다', (style) => {
  for (const today of days.slice(0, 4)) {
    expect(draw({ ...config, style, background: 'hill' }, sheep, today, dir).note).toContain('hill');
  }
});

test.each(STYLED)('%s: 이름은 안 쓰므로 폰트에 없는 글자여도 된다', (style) => {
  expect(() => draw({ ...config, style, name: '🐑' }, sheep, days[0]!, dir)).not.toThrow();
  expect(() => draw({ ...config, style: 'classic', name: '🐑' }, sheep, days[0]!, dir)).toThrow(/^name: /);
});

test('classic: 배경을 적어도 그림은 같고, 안 쓴다고 알려준다', () => {
  const plain = draw({ ...config, style: 'classic' }, sheep, days[0]!, dir);
  const asked = draw({ ...config, style: 'classic', background: 'pond' }, sheep, days[0]!, dir);
  expect(asked.day).toBe(plain.day);
  expect(plain.note).toBe('Style: classic.');
  expect(asked.note).toContain('"background" was ignored');
});

test('무지개색을 얻었으면 고른 색 대신 쓴다', () => {
  const { day } = draw(config, { ...sheep, rainbow: true }, days[0]!, dir);
  expect(day).toContain(file('felt/clothes/hat_rainbow.webp'));

  const dots = (color: 'navy' | 'pink', rainbow: boolean) =>
    draw({ ...config, style: 'pixel', color }, { ...sheep, rainbow }, days[0]!, dir).day;
  expect(dots('pink', true)).toBe(dots('navy', true));
  expect(dots('navy', true)).not.toBe(dots('navy', false));
});
