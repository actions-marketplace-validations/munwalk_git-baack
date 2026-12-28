import { expect, test } from 'vitest';
import { FLOCK, ODDS, SHAPES, WOOLS, breedName, sheepOf } from '../src/flock.ts';

const sum = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0);

test('확률은 정수이고, 모양과 색마다 정한 만큼이다', () => {
  expect(FLOCK).toHaveLength(15);
  for (const { shape, wool } of FLOCK) expect(Number.isInteger(ODDS[shape][wool])).toBe(true);
  expect(SHAPES.map((s) => sum(WOOLS.map((w) => ODDS[s][w])))).toEqual([60, 25, 15]);
  expect(WOOLS.map((w) => sum(SHAPES.map((s) => ODDS[s][w])))).toEqual([40, 25, 15, 15, 5]);
});

test('같은 아이디는 대소문자가 달라도 언제나 같은 양이다', () => {
  expect(sheepOf('MunWalk')).toEqual(sheepOf('munwalk'));
  // 값이 바뀌면 사람들의 양이 바뀐 것이다
  expect(['munwalk', 'octocat', 'torvalds'].map((id) => breedName(sheepOf(id)))).toMatchInlineSnapshot(`
    [
      "Smudgy Lump",
      "Smudgy Loaf",
      "Milky Lump",
    ]
  `);
});

test('아이디 2만 개를 뽑으면 확률과 비슷하게 나온다', () => {
  const count = new Map<string, number>();
  const total = 20_000;
  for (let i = 0; i < total; i++) {
    const name = breedName(sheepOf(`user-${i}`));
    count.set(name, (count.get(name) ?? 0) + 1);
  }
  for (const breed of FLOCK) {
    const percent = ((count.get(breedName(breed)) ?? 0) / total) * 100;
    expect(Math.abs(percent - ODDS[breed.shape][breed.wool]), breedName(breed)).toBeLessThan(1);
  }
});
