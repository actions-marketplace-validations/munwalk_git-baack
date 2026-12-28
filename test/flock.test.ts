import { expect, test } from 'vitest';
import { FLOCK, ODDS, SHAPES, WOOLS, breedName, flockOf } from '../src/flock.ts';

const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);

test('확률은 정수이고, 모양과 색마다 정한 만큼이다', () => {
  expect(FLOCK).toHaveLength(15);
  for (const { shape, wool } of FLOCK) expect(Number.isInteger(ODDS[shape][wool])).toBe(true);
  expect(SHAPES.map((s) => sum(WOOLS.map((w) => ODDS[s][w])))).toEqual([60, 25, 15]);
  expect(WOOLS.map((w) => sum(SHAPES.map((s) => ODDS[s][w])))).toEqual([40, 25, 15, 15, 5]);
});

test('아이디의 대소문자는 상관없고, 해가 바뀌면 순서도 바뀐다', () => {
  const names = (id: string, year: string) => flockOf(id, year, 4).map(breedName);
  expect(names('MunWalk', '2026')).toEqual(names('munwalk', '2026'));
  expect(names('munwalk', '2027')).not.toEqual(names('munwalk', '2026'));
  // 값이 바뀌면 사람들이 이미 만난 양이 바뀐 것이다
  expect(['munwalk', 'octocat', 'torvalds'].map((id) => names(id, '2026').join(', '))).toMatchInlineSnapshot(`
    [
      "Dusty Noodle, Toasty Loaf, Smudgy Noodle, Milky Lump",
      "Dusty Lump, Milky Lump, Smudgy Lump, Milky Noodle",
      "Milky Loaf, Dusty Lump, Milky Noodle, Milky Lump",
    ]
  `);
});

test('새 양이 와도 앞에 만난 양은 그대로다', () => {
  expect(flockOf('munwalk', '2026', 9).slice(0, 5)).toEqual(flockOf('munwalk', '2026', 5));
});

test('15마리를 다 만날 때까지 겹치지 않고, 그다음은 처음부터 다시 뽑는다', () => {
  for (let i = 0; i < 300; i++) {
    const met = flockOf(`user-${i}`, '2026', 40).map(breedName);
    expect(new Set(met.slice(0, 15)).size).toBe(15);
    expect(new Set(met.slice(15, 30)).size).toBe(15);
    met.slice(1).forEach((name, n) => expect(name).not.toBe(met[n]));
  }
});

test('2만 명을 뽑으면 첫 양은 확률대로, 둘째 양은 만난 양을 뺀 확률대로 나온다', () => {
  const total = 20_000;
  const share = (pairs: readonly (readonly [string, number])[]) => {
    const all = new Map<string, number>();
    for (const [name, part] of pairs) all.set(name, (all.get(name) ?? 0) + part);
    return all;
  };
  const met = Array.from({ length: total }, (_, i) => flockOf(`user-${i}`, '2026', 2));
  const odds = (breed: (typeof FLOCK)[number]) => ODDS[breed.shape][breed.wool] / 100;
  const second = share(
    FLOCK.flatMap((a) => FLOCK.filter((b) => b !== a).map((b) => [breedName(b), (odds(a) * odds(b)) / (1 - odds(a))] as const)),
  );
  const expected = [new Map(FLOCK.map((b) => [breedName(b), odds(b)])), second];
  expected.forEach((want, n) => {
    const got = share(met.map((two) => [breedName(two[n]!), 1 / total]));
    for (const [name, part] of want) expect(Math.abs((got.get(name) ?? 0) - part), `${n} ${name}`).toBeLessThan(0.012);
  });
});
