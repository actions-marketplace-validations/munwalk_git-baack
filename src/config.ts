// 설정 읽고 검사 (SPEC 5). 틀리면 어떤 설정이 왜 틀렸는지 알려준다
import { isAbsolute, relative, resolve, sep } from 'node:path';
import type { Font } from 'opentype.js';
import { COLORS, type Color } from './styles/classic/render.ts';

export interface Config {
  username: string;
  name: string;
  timezone: string;
  color: Color;
  /** 저장소 기준 경로. 낮과 밤 */
  dayFile: string;
  nightFile: string;
  token: string;
}

const CHOICES: readonly string[] = COLORS.filter((c) => c !== 'rainbow');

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

  const color = input('color') || 'navy';
  if (!isColor(color)) {
    const why = color === 'rainbow' ? 'has to be earned with 182 commit days' : 'is not a color';
    throw new Error(`color: "${color}" ${why}. Choose one of ${CHOICES.join(', ')}.`);
  }

  const token = input('token');
  if (!token) throw new Error('token: is empty. Leave it out to use the default token.');

  const dayFile = outputPath(input('output') || 'sheep.svg', workspace);
  return {
    username,
    name: input('name') || username,
    timezone,
    color,
    dayFile,
    nightFile: dayFile.replace(/\.svg$/i, (extension) => `-dark${extension}`),
    token,
  };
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
