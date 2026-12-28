import { expect, test } from 'vitest';
import { flockOf } from '../src/flock.ts';
import { type ContributionDay, sheepOn } from '../src/sheep.ts';
import { markSince, sinceFrom } from '../src/since.ts';

const TODAY = '2028-03-10';
const old = '<svg xmlns="http://www.w3.org/2000/svg"><title id="t">git-baack: a fluffy sheep (day)</title></svg>';

test('처음 온 사람은 설치하기 4주 전부터 센다', () => {
  expect(sinceFrom([], TODAY)).toBe('2028-02-11');
  expect(sinceFrom(['<svg>다른 그림</svg>'], TODAY)).toBe('2028-02-11');
});

test('언제 설치하든 첫날에는 많아야 네 마리다', () => {
  const start = Date.UTC(2026, 0, 1);
  const days: ContributionDay[] = Array.from({ length: 800 }, (_, i) => ({
    date: new Date(start + i * 86_400_000).toISOString().slice(0, 10),
    count: 50,
  }));
  const today = days.at(-1)!.date;
  expect(sheepOn(days, today, sinceFrom([], today)).met).toBe(4);
});

test('적어 둔 날짜는 해가 바뀌어도 그대로다', () => {
  const marked = markSince(old, '2026-12-01');
  expect(marked).toContain('<svg data-since="2026-12-01" xmlns=');
  expect(sinceFrom([marked], TODAY)).toBe('2026-12-01');
  // 그림 종류를 바꿔서 하나에만 적혀 있거나 서로 다르면 이른 날을 쓴다
  expect(sinceFrom([old, marked, markSince(old, '2027-05-05')], TODAY)).toBe('2026-12-01');
});

test('날짜를 적기 전부터 쓰던 사람은 2026년 1월 1일부터 센다', () => {
  expect(sinceFrom([old], TODAY)).toBe('2026-01-01');
  expect(sinceFrom([markSince(old, '2026-13-45')], TODAY)).toBe('2026-01-01');
  expect(sinceFrom([markSince(old, '2099-01-01')], TODAY)).toBe('2026-01-01');
});

test('해가 바뀌어도 만난 양이 그대로 이어진다', () => {
  const days: ContributionDay[] = Array.from({ length: 60 }, (_, i) => ({
    date: new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10),
    count: 1,
  }));
  const before = sheepOn(days, '2026-12-31', '2026-12-01');
  const after = sheepOn(days, '2027-01-29', '2026-12-01');
  expect([before.met, after.met]).toEqual([2, 3]);
  expect(flockOf('munwalk', after.met).slice(0, 2)).toEqual(flockOf('munwalk', before.met));
});
