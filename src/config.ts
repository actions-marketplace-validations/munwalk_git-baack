// 설정 읽고 검사 (SPEC 5). 틀리면 어떤 설정이 왜 틀렸는지 알려준다
import { isAbsolute, relative, resolve, sep } from 'node:path';
import type { Font } from 'opentype.js';
import { BACKGROUNDS, type Background } from './background.ts';
import { FLOCK, type Breed, type Favorite, breedName } from './flock.ts';
import { MEADOWS, type Meadow } from './meadow.ts';
import { COLORS, type Color } from './styles/classic/render.ts';

export const PICTURES = ['sheep', 'grass', 'both'] as const;
export type Picture = (typeof PICTURES)[number];

export const STYLES = ['classic', 'pixel', 'felt'] as const;
export type Style = (typeof STYLES)[number];

export interface Config {
  username: string;
  name: string;
  timezone: string;
  /** 목장의 양, 잔디밭, 또는 둘 다 */
  picture: Picture;
  style: Style;
  /** 안 적으면 null. 들판과 season은 classic에서만 쓰고, 나머지 배경은 pixel과 felt에서만 쓴다 */
  background: Background | Meadow | 'random' | 'season' | null;
  /** 목장에 세울 양. 안 적으면 null */
  favorite: Favorite;
  color: Color;
  /** 저장소 기준 경로. 낮과 밤 */
  dayFile: string;
  nightFile: string;
  /** 잔디밭의 낮과 밤 */
  grassDayFile: string;
  grassNightFile: string;
  token: string;
}

const CHOICES: readonly string[] = COLORS.filter((c) => c !== 'rainbow');
const BACKGROUND_CHOICES = ['random', ...BACKGROUNDS] as const;
const MEADOW_CHOICES = ['random', 'season', ...MEADOWS] as const;

export function readConfig(input: (name: string) => string, workspace: string): Config {
  const username = input('username');
  if (!/^[a-z\d][\w-]*$/i.test(username)) {
    throw new Error(`username: "${username}" is not a GitHub username.`);
  }

  const timezone = input('timezone') || 'UTC';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone });
  } catch {
    throw new Error(`timezone: "${timezone}" is not a time zone. Use a name such as Asia/Seoul or UTC.`);
  }

  const picture = oneOf('picture', input('picture') || 'sheep', PICTURES);
  const style = oneOf('style', input('style') || 'classic', STYLES);
  const background = input('background');
  const favorite = input('favorite');

  const color = input('color') || 'navy';
  if (!isColor(color)) {
    const why = color === 'rainbow' ? 'has to be earned with 26 balls of wool' : 'is not a color';
    throw new Error(`color: "${color}" ${why}. Choose one of ${CHOICES.join(', ')}.`);
  }

  const token = input('token');
  if (!token) throw new Error('token: is empty. Leave it out to use the default token.');

  const dayFile = outputPath(input('output') || 'sheep.svg', workspace);
  return {
    username,
    name: input('name') || username,
    timezone,
    picture,
    style,
    background: background ? backgroundOf(background, style) : null,
    favorite: favorite ? favoriteOf(favorite) : null,
    color,
    dayFile,
    nightFile: beforeExtension(dayFile, '-dark'),
    grassDayFile: beforeExtension(dayFile, '-grass'),
    grassNightFile: beforeExtension(dayFile, '-grass-dark'),
    token,
  };
}

const beforeExtension = (file: string, words: string) => file.replace(/\.svg$/i, (extension) => words + extension);

function oneOf<T extends string>(setting: string, value: string, choices: readonly T[]): T {
  const found = choices.find((choice) => choice === value);
  if (!found) throw new Error(`${setting}: "${value}" is not a ${setting}. Choose one of ${choices.join(', ')}.`);
  return found;
}

/** 다른 스타일의 배경은 막지 않고 그릴 때 알려준다. 틀린 이름이면 고른 스타일의 배경만 보여준다 */
function backgroundOf(value: string, style: Style): NonNullable<Config['background']> {
  const known = [...BACKGROUND_CHOICES, ...MEADOW_CHOICES].find((choice) => choice === value);
  return known ?? oneOf('background', value, style === 'classic' ? MEADOW_CHOICES : BACKGROUND_CHOICES);
}

function favoriteOf(name: string): Breed | 'random' {
  const wanted = name.trim().split(/\s+/).join(' ').toLowerCase();
  if (wanted === 'random') return 'random';
  const found = FLOCK.find((breed) => breedName(breed).toLowerCase() === wanted);
  if (!found) throw new Error(`favorite: "${name}" is not a sheep. Choose random or one of ${FLOCK.map(breedName).join(', ')}.`);
  return found;
}

function isColor(color: string): color is Color {
  return CHOICES.includes(color);
}

function outputPath(output: string, workspace: string): string {
  const path = relative(workspace, resolve(workspace, output));
  const parts = path.split(sep);
  if (isAbsolute(path) || parts[0] === '..') {
    throw new Error(`output: "${output}" is outside the repository.`);
  }
  if (parts[0]?.toLowerCase() === '.git') throw new Error(`output: "${output}" is inside .git.`);
  if (!/[^/\\]\.svg$/i.test(path)) throw new Error(`output: "${output}" has to end with .svg.`);
  return parts.join('/');
}

/** 폰트에 없는 글자는 네모로 나오므로 미리 알려준다 */
export function checkName(name: string, font: Font): void {
  const missing = [...new Set(name)].filter((char) => font.charToGlyphIndex(char) === 0);
  if (missing.length > 0) {
    throw new Error(`name: the font has no letter for ${missing.join(' ')}. Set a different name.`);
  }
}
