// 실행 화면에 보여줄 내 양 목록 (SPEC 3-3-1)
import type { Config } from './config.ts';
import { FLOCK, type Breed, breedName, shownOn } from './flock.ts';

/** 마크다운. 양이 한 종류뿐인 그림만 만들면 보여줄 것이 없어서 null */
export function metList(
  { style, picture, favorite, username }: Pick<Config, 'style' | 'picture' | 'favorite' | 'username'>,
  flock: readonly Breed[],
  today: string,
): string | null {
  const canChoose = picture !== 'grass' && style !== 'classic';
  if (!canChoose && picture === 'sheep') return null;
  const met = [...new Set(flock)];
  const title = `### Sheep you have met (${met.length} of ${FLOCK.length})`;
  if (!canChoose) return [title, '', ...met.map((breed) => `- ${breedName(breed)}`), ''].join('\n');
  const shown = shownOn(flock, favorite, username, today);
  const rows = met.map((breed) => {
    const name = breedName(breed);
    return `| ${name}${breed === shown ? ' (in the picture now)' : ''} | \`favorite: ${name.toLowerCase()}\` |`;
  });
  rows.push('| A different one every day | `favorite: random` |');
  return [title, '', '| Sheep | Copy this line |', '|---|---|', ...rows, '', 'Paste one under `with:` in your workflow file.', ''].join('\n');
}
