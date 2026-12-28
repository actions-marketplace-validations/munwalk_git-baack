import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { drawGrass } from '../src/draw.ts';
import { FLOCK, breedName, flockOf } from '../src/flock.ts';
import { arrive, kindOf } from '../src/grass/arrive.ts';
import { loadAssets } from '../src/grass/assets.ts';
import { MAX_BITES, play } from '../src/grass/play.ts';
import { render } from '../src/grass/render.ts';
import { type ContributionDay, STATES, bitesOf, sheepOn } from '../src/sheep.ts';

const dir = join(import.meta.dirname, '../assets');
const assets = loadAssets(dir);
const TODAY = '2026-12-29'; // 화요일
const addDays = (date: string, n: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
/** 오늘부터 거꾸로 적은 기록 */
const record = (length: number, count: (ago: number) => number, end = TODAY): ContributionDay[] =>
  Array.from({ length }, (_, i) => ({ date: addDays(end, i - length + 1), count: count(length - 1 - i) }));
const playFor = (days: ContributionDay[], today = TODAY) => {
  const { met, state } = sheepOn(days, today);
  return play(days, today, flockOf('munwalk', today.slice(0, 4), met), state === 'sulky', assets.layout);
};

const RECORDS: Record<string, [ContributionDay[], string]> = {
  '날마다 많이': [record(363, () => 30), TODAY],
  '사흘에 한 번': [record(363, (ago) => (ago % 3 ? 0 : 1)), TODAY],
  '일요일과 토요일': [record(363, (ago) => ((ago + 5) % 7 < 2 ? 1 : 0)), TODAY],
  '오늘 처음': [[{ date: TODAY, count: 1 }], TODAY],
  '새해 첫날, 올해는 아직': [record(200, () => 5, '2026-12-31'), '2027-01-01'],
  '새해 첫날에 커밋': [record(200, () => 5, '2027-01-01'), '2027-01-01'],
};

test('모양마다 오는 방법이 다르고, 귀한 양은 택배나 UFO로 온다', () => {
  const by = (kind: string) => FLOCK.filter((breed) => kindOf(breed) === kind).map(breedName);
  expect(by('ufo')).toEqual(['Inky Loaf', 'Inky Noodle']);
  expect(by('crate')).toEqual(['Inky Lump', 'Toasty Noodle', 'Dusty Noodle']);
  expect(by('wool')).toEqual(['Milky Lump', 'Smudgy Lump', 'Toasty Lump', 'Dusty Lump']);
  expect(by('roll')).toHaveLength(4);
  expect(by('chute')).toEqual(['Milky Noodle', 'Smudgy Noodle']);
});

test.each(['wool', 'roll', 'chute', 'crate', 'ufo'] as const)('%s: 끝까지 와서 내릴 자리에 선다', (kind) => {
  const { sheep, x, props } = arrive(kind, 1000, 60, 40, assets.layout.slots);
  expect(sheep.at(-1)!.slice(1, 4)).toEqual([x, 40, 'stand']);
  for (const { frames } of props) expect(frames.at(-1)![1]).toBeNull(); // 물건은 모두 치운다
});

describe.each(Object.entries(RECORDS))('%s', (_, [days, today]) => {
  const { met, state, rainbow } = sheepOn(days, today);
  const shown = playFor(days, today);

  test('풀은 많아야 56입이고, 만난 양까지만 나온다', () => {
    expect(shown.grass.length).toBeLessThanOrEqual(MAX_BITES);
    expect(shown.actors.length).toBe(Math.min(met, 5));
    expect(shown.actors.at(-1)!.breed).toBe(flockOf('munwalk', today.slice(0, 4), met).at(-1));
    expect(shown.total).toBeLessThan(120_000);
  });

  test('시간이 거꾸로 가지 않고, 걷는 동안 순간이동하지 않는다', () => {
    for (const { frames } of shown.actors) {
      frames.slice(1).forEach(([at, x, y, pose], i) => {
        const [before, beforeX, beforeY] = frames[i]!;
        expect(at).toBeGreaterThanOrEqual(before);
        expect(Math.hypot(x - beforeX, y - beforeY), `${pose} ${i}`).toBeLessThan(6);
      });
    }
  });

  test('낮과 밤 모두 200KB 이하이고, 같은 입력이면 같은 그림이다', () => {
    // 용량은 길이가 비슷해서 양의 종류에 거의 상관없다
    for (const night of [false, true]) {
      const scene = { days, today, flock: flockOf('munwalk', today.slice(0, 4), met), state, color: rainbow ? 'rainbow' : 'navy', night } as const;
      const svg = render(scene, assets);
      expect(Buffer.byteLength(svg)).toBeLessThan(200_000);
      expect(render(scene, assets)).toBe(svg);
      expect(svg).not.toMatch(/NaN|undefined|Infinity/);
      expect(svg).not.toMatch(/translate[XY]/); // transform 속성에서는 무시된다
    }
  });
});

test('기여한 만큼 풀이 있고, 작년 풀은 처음부터 뜯겨 있다', () => {
  const days = [{ date: '2026-12-31', count: 9 }, { date: '2027-01-01', count: 10 }, { date: '2027-01-02', count: 2 }];
  const { grass, stubs } = playFor(days, '2027-01-02');
  expect(grass).toHaveLength(bitesOf(10) + bitesOf(2));
  expect(stubs).toEqual([[25, 4], [25, 5], [25, 6]]); // 목, 금, 토
});

test('쉬는 동안 같은 주이고 상태가 같으면 그림도 같아서, 날마다 커밋하지 않는다', () => {
  const days = record(30, () => 2);
  const on = (today: string) => {
    const { met } = sheepOn(days, today);
    return render({ days, today, flock: flockOf('munwalk', '2026', met), state: 'fluffy', color: 'navy', night: false }, assets);
  };
  expect(on(addDays(TODAY, 1))).toBe(on(TODAY));
});

test('삐지면 풀을 뜯지 않고 등을 돌리고 앉는다', () => {
  for (const days of [[], record(60, () => 3, addDays(TODAY, -8))]) {
    const { grass, actors } = playFor(days);
    expect(grass).toHaveLength(0);
    // 언덕의 양도 모두 등을 돌리고 가끔 돌아본다
    for (const { frames } of actors) expect(new Set(frames.map(([, , , pose]) => pose))).toEqual(new Set(['rear', 'rear_tail', 'rear_look']));
  }
});

test.each(STATES)('%s: 상태에 맞는 양과 말풍선이 나오고 200KB 이하다', (state) => {
  const days = record(363, (ago) => (ago % 3 ? 0 : 1));
  const flock = flockOf('munwalk', '2026', sheepOn(days, TODAY).met);
  for (const night of [false, true]) {
    const svg = render({ days, today: TODAY, flock, state, color: 'rainbow', night }, assets);
    expect(Buffer.byteLength(svg)).toBeLessThan(200_000);
    expect(svg).toContain(assets.image(`pixel/bubble/${state}.png`));
    const { shape, wool } = flock.at(-1)!;
    const look = state === 'shorn' ? 'fluffy' : state;
    expect(svg).toContain(assets.image(`${state === 'sulky' ? 'pixel' : 'grass'}/sheep/${shape}_${wool}/${look}.png`));
    expect(svg.includes('class="f0"')).toBe(state === 'dirty' || state === 'sulky');
  }
});

test('풀을 뜯기 시작할 때와 쉴 때만 말하고, 삐지면 돌아볼 때 말한다', () => {
  const { talks, actors, total } = playFor(record(60, () => 1));
  expect(talks.map(({ actor }) => actor)).toEqual([actors[0], actors.at(-1)]);
  for (const { from, to } of talks) expect(to - from).toBeLessThanOrEqual(4000);
  expect(talks[1]!.to).toBeLessThan(total);

  const [talk, ...more] = playFor([]).talks;
  expect(more).toEqual([]);
  expect(talk!.actor.frames.findLast(([at]) => at <= talk!.from)![3]).toBe('rear_look');
});

test('언덕으로 올라간 양은 옷을 벗고, 새 양이 물려 입는다', () => {
  const { actors } = playFor(record(40, () => 1));
  const [first, second] = actors;
  expect(first!.worn.hat![1]).toBeLessThan(second!.worn.hat![0]);
  expect(second!.worn.hat![1]).toBe(Infinity);
  expect(second!.worn.socks).not.toBeNull();
});

test('목장과 같은 양이 나온다', () => {
  const sheep = sheepOn(record(60, () => 1), TODAY);
  const { note } = drawGrass({ username: 'munwalk', color: 'navy' }, sheep, record(60, () => 1), TODAY, dir);
  expect(note).toBe(`Grass: ${flockOf('munwalk', '2026', 3).map(breedName).join(', ')}.`);
});
