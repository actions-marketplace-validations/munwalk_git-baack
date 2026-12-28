import { expect, test } from 'vitest';
import { readConfig } from '../src/config.ts';
import { breedName, flockOf, shownOn } from '../src/flock.ts';
import { metList } from '../src/summary.ts';

const flock = flockOf('munwalk', 4);
const list = (config: Partial<Parameters<typeof metList>[0]>, met = flock) =>
  metList({ style: 'pixel', picture: 'sheep', favorite: null, username: 'munwalk', ...config }, met, '2026-12-29');

test('만난 양마다 복사할 줄이 있고, 지금 그림에 있는 양을 표시한다', () => {
  expect(list({})).toMatchInlineSnapshot(`
    "### Sheep you have met (4 of 15)

    | Sheep | Copy this line |
    |---|---|
    | Dusty Noodle | \`favorite: dusty noodle\` |
    | Toasty Loaf | \`favorite: toasty loaf\` |
    | Smudgy Noodle | \`favorite: smudgy noodle\` |
    | Milky Lump (in the picture now) | \`favorite: milky lump\` |
    | A different one every day | \`favorite: random\` |

    Paste one under \`with:\` in your workflow file.
    "
  `);
  expect(list({ favorite: flock[1]! })).toContain('| Toasty Loaf (in the picture now) |');
  // 아직 못 만난 양을 골랐으면 마지막에 온 양이 그림에 있다
  expect(list({ favorite: flockOf('munwalk', 5).at(-1)! })).toBe(list({}));
});

test('random이면 오늘 나온 양을 표시한다', () => {
  const today = shownOn(flock, 'random', 'munwalk', '2026-12-29');
  expect(list({ favorite: 'random' })).toContain(`| ${breedName(today)} (in the picture now) |`);
  expect(list({ favorite: 'random' })!.match(/in the picture now/g)).toHaveLength(1);
});

test('복사한 줄을 그대로 넣으면 그 양이 골라진다', () => {
  const all = flockOf('munwalk', 15);
  const names = [...list({}, all)!.matchAll(/`favorite: (.+?)`/g)].map(([, name]) => name!);
  const inputs = (favorite: string): Record<string, string> => ({ username: 'munwalk', token: 't', favorite });
  expect(names.map((name) => readConfig((key) => inputs(name)[key] ?? '', '/w').favorite)).toEqual([...all, 'random']);
});

test('15마리를 다 만난 뒤 다시 온 양은 한 번만 적는다', () => {
  const text = list({}, flockOf('munwalk', 20))!;
  expect(text).toContain('(15 of 15)');
  expect(text.match(/`favorite: /g)).toHaveLength(16);
});

test('고를 수 없으면 이름만, 양이 한 종류면 아무것도 안 보여준다', () => {
  expect(list({ picture: 'grass' })).toContain('- Toasty Loaf\n');
  expect(list({ picture: 'grass' })).not.toContain('favorite');
  expect(list({ style: 'classic', picture: 'both' })).not.toContain('favorite');
  expect(list({ style: 'classic' })).toBeNull();
});
