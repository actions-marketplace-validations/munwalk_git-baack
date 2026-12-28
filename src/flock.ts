// 양 15마리. GitHub 아이디로 순서를 정해서, 언제 어디서 그려도 같은 양이 나온다
import { dailyOf } from './daily.ts';
import { hashOf } from './hash.ts';

export const SHAPES = ['lump', 'loaf', 'noodle'] as const;
export type Shape = (typeof SHAPES)[number];

export const WOOLS = ['milky', 'smudgy', 'toasty', 'dusty', 'inky'] as const;
export type Wool = (typeof WOOLS)[number];

export interface Breed {
  shape: Shape;
  wool: Wool;
}

/** 나올 확률(%). 모두 더하면 100이다 */
export const ODDS: Record<Shape, Record<Wool, number>> = {
  lump: { milky: 24, smudgy: 15, toasty: 9, dusty: 9, inky: 3 },
  loaf: { milky: 10, smudgy: 6, toasty: 4, dusty: 4, inky: 1 },
  noodle: { milky: 6, smudgy: 4, toasty: 2, dusty: 2, inky: 1 },
};

export const FLOCK: readonly Breed[] = SHAPES.flatMap((shape) => WOOLS.map((wool) => ({ shape, wool })));

/** 끝 글자만 다른 글의 hashOf는 서로 비슷해서, 이어서 뽑을 때는 한 번 더 섞는다 */
function scatter(hash: number): number {
  let h = hash;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** 처음에는 해마다 순서가 달랐다. 이미 만난 양이 바뀌지 않게 첫해의 순서를 그대로 쓴다 */
const ORDER = '2026';

function pick(from: readonly Breed[], hash: number): Breed {
  let left = hash % from.reduce((sum, { shape, wool }) => sum + ODDS[shape][wool], 0);
  for (const breed of from) {
    left -= ODDS[breed.shape][breed.wool];
    if (left < 0) return breed;
  }
  throw new Error('There is no sheep to pick from.');
}

/**
 * 만난 양을 만난 순서대로. 만난 양은 빼고 뽑고, 15마리를 다 만나면 처음부터 다시 뽑는다.
 * 어떤 그림에서든 같은 순서여야 하고, 이 식과 확률이 바뀌면 이미 만난 양도 바뀐다
 */
export function flockOf(username: string, count: number): Breed[] {
  const met: Breed[] = [];
  let left: Breed[] = [];
  while (met.length < count) {
    if (left.length === 0) left = [...FLOCK];
    // 새로 섞은 첫 양이 방금 그 양이면 새 양이 온 것 같지 않다
    const fresh = left.filter((breed) => breed !== met.at(-1));
    const breed = pick(fresh, scatter(hashOf(`${username}/${ORDER}/${met.length}`)));
    met.push(breed);
    left = left.filter((other) => other !== breed);
  }
  return met;
}

/** 목장에 세울 양. random이면 만난 양이 날마다 돌아가며 나오고, null이면 마지막에 온 양이다 */
export type Favorite = Breed | 'random' | null;

/** 오늘 목장에 나오는 양. 고른 양을 아직 못 만났으면 마지막에 온 양이다 */
export function shownOn(flock: readonly Breed[], favorite: Favorite, username: string, today: string): Breed {
  if (favorite === 'random') return dailyOf([...new Set(flock)], username, today, breedName);
  return flock.find((breed) => breed === favorite) ?? flock.at(-1)!;
}

/** 예: Toasty Loaf */
export function breedName({ shape, wool }: Breed): string {
  return [wool, shape].map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}
