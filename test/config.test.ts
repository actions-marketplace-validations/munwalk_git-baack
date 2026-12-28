import { join, resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { loadAssets } from '../src/styles/classic/assets.ts';
import { checkName, readConfig } from '../src/config.ts';

const workspace = resolve('/work/repo');
const read = (inputs: Record<string, string> = {}) => {
  const all: Record<string, string> = { username: 'munwalk', token: 't', ...inputs };
  return readConfig((name) => all[name] ?? '', workspace);
};

test('기본값', () => {
  expect(read()).toEqual({
    username: 'munwalk',
    name: 'munwalk',
    timezone: 'UTC',
    color: 'navy',
    dayFile: 'sheep.svg',
    nightFile: 'sheep-dark.svg',
    token: 't',
  });
});

test('name을 적으면 아이디 대신 쓴다', () => {
  expect(read({ name: '문양' }).name).toBe('문양');
});

test('밤 파일은 같은 폴더에 -dark를 붙인다', () => {
  expect(read({ output: './img/my.sheep.svg' })).toMatchObject({
    dayFile: 'img/my.sheep.svg',
    nightFile: 'img/my.sheep-dark.svg',
  });
});

describe('잘못된 값은 어떤 설정인지 알려준다', () => {
  test.each([
    ['username', ''],
    ['username', 'a b'],
    ['timezone', 'Seoul/Asia'],
    ['color', 'red'],
    ['color', 'rainbow'],
    ['token', ''],
    ['output', '../sheep.svg'],
    ['output', resolve('/elsewhere/sheep.svg')],
    ['output', '.git/sheep.svg'],
    ['output', 'sheep.png'],
    ['output', '.svg'],
  ])('%s: "%s"', (name, value) => {
    expect(() => read({ [name]: value })).toThrow(new RegExp(`^${name}: `));
  });
});

test('폰트에 없는 글자가 이름에 있으면 알려준다', () => {
  const { font } = loadAssets(join(import.meta.dirname, '../assets'));
  expect(() => checkName('문 양-kim_1', font)).not.toThrow();
  expect(() => checkName('sheep🐑', font)).toThrow(/^name: .*🐑/);
});
