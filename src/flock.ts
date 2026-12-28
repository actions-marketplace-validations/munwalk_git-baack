// 양 15마리. GitHub 아이디로 뽑아서 같은 사람에게는 언제나 같은 양이 나온다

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

/** FNV-1a. 이 식이 바뀌면 이미 뽑힌 양도 바뀐다 */
export function hashOf(text: string): number {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(text.toLowerCase())) hash = Math.imul(hash ^ byte, 0x01000193);
  return hash >>> 0;
}

/** 이미 뽑힌 양이 바뀌므로 이 식과 확률의 순서는 고치지 않는다 */
export function sheepOf(username: string): Breed {
  let left = hashOf(username) % 100;
  for (const breed of FLOCK) {
    left -= ODDS[breed.shape][breed.wool];
    if (left < 0) return breed;
  }
  throw new Error('ODDS has to add up to 100.');
}

/** 예: Toasty Loaf */
export function breedName({ shape, wool }: Breed): string {
  return [wool, shape].map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}
