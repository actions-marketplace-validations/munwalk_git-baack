// 액션을 처음부터 끝까지 돌려 본다. 가짜 GitHub API와 임시 git 저장소를 쓴다
import { execFile } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, test } from 'vitest';
import { breedName, flockOf } from '../src/flock.ts';

const MAIN = join(import.meta.dirname, '../src/main.ts');
const BOT = '41898282+github-actions[bot]@users.noreply.github.com';
const SLOW = 120_000; // git이 느린 컴퓨터에서도 끝나게 넉넉히 잡는다
const run = promisify(execFile);

const root = mkdtempSync(join(tmpdir(), 'git-baack-'));
// 컴퓨터의 git 설정(autocrlf, 서명 등)에 영향받지 않게 한다
const cleanEnv: NodeJS.ProcessEnv = {
  ...process.env,
  GIT_CONFIG_GLOBAL: join(root, 'no-config'),
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_TERMINAL_PROMPT: '0',
  GITHUB_STEP_SUMMARY: '', // 테스트가 진짜 실행 화면에 쓰지 않게 한다
};

async function git(cwd: string, ...args: string[]): Promise<string> {
  const me = ['-c', 'user.name=me', '-c', 'user.email=me@example.com'];
  return (await run('git', [...me, ...args], { cwd, env: cleanEnv })).stdout.trim();
}

async function runAction(
  work: string,
  reply: { status: number; body: unknown },
  inputs: Record<string, string> = {},
): Promise<{ code: number; output: string }> {
  const server = createServer((_, response) => {
    response.writeHead(reply.status, { 'content-type': 'application/json' });
    response.end(JSON.stringify(reply.body));
  });
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
  const env = {
    ...cleanEnv,
    GITHUB_WORKSPACE: work,
    GITHUB_GRAPHQL_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    INPUT_USERNAME: 'munwalk',
    INPUT_TOKEN: 'secret',
    ...inputs,
  };
  return new Promise((done) => {
    // 액션 폴더가 아닌 곳에서 실행해도 그림을 찾아야 한다
    execFile(process.execPath, [MAIN], { env, cwd: root, timeout: SLOW }, (error, stdout, stderr) => {
      server.close();
      done({ code: error ? 1 : 0, output: stdout + stderr });
    });
  });
}

const committedToday = {
  status: 200,
  body: {
    data: {
      user: {
        recent: {
          contributionCalendar: {
            weeks: [
              { contributionDays: [{ date: new Date().toISOString().slice(0, 10), contributionCount: 1 }] },
            ],
          },
        },
      },
    },
  },
};

/** 커밋 하나가 푸시된 저장소를 복사해 쓴다 */
function copyRepo(name: string): { dir: string; work: string } {
  const dir = join(root, name);
  cpSync(join(root, 'template'), dir, { recursive: true });
  return { dir, work: join(dir, 'work') };
}
const remoteLog = async (dir: string) =>
  (await git(join(dir, 'remote.git'), 'log', '--format=%s|%ae|%ce', 'main')).split('\n');

beforeAll(async () => {
  const template = join(root, 'template');
  const work = join(template, 'work');
  mkdirSync(work, { recursive: true });
  await git(template, 'init', '-q', '--bare', '-b', 'main', 'remote.git');
  await git(work, 'init', '-q', '-b', 'main');
  await git(work, 'remote', 'add', 'origin', '../remote.git');
  writeFileSync(join(work, 'README.md'), 'hello\n');
  await git(work, 'add', '.');
  await git(work, 'commit', '-q', '-m', 'first');
  await git(work, 'push', '-q', '-u', 'origin', 'main');
}, SLOW);

afterAll(() => rmSync(root, { recursive: true, force: true, maxRetries: 5 }));

describe.concurrent('액션 전체', () => {
  test('두 그림만 봇 이름으로 커밋하고, 그대로면 다시 커밋하지 않는다', async ({ expect }) => {
    const { dir, work } = copyRepo('commit');
    writeFileSync(join(work, 'other.txt'), 'staged by someone else\n');
    await git(work, 'add', 'other.txt');

    expect(await runAction(work, committedToday)).toMatchObject({ code: 0 });
    expect(await remoteLog(dir)).toEqual([
      `chore: update sheep|${BOT}|${BOT}`,
      'first|me@example.com|me@example.com',
    ]);
    const files = await git(work, 'show', '--name-only', '--format=');
    expect(files.split('\n')).toEqual(['sheep-dark.svg', 'sheep.svg']);
    expect(readFileSync(join(work, 'sheep.svg'), 'utf8')).toContain('a fluffy sheep (day)');

    const again = await runAction(work, committedToday);
    expect(again.output).toContain('has not changed');
    expect(await remoteLog(dir)).toHaveLength(2);
  }, SLOW);

  test.for(['pixel', 'felt'])('고른 버전과 배경으로 그린다: %s', { timeout: SLOW }, async (style, { expect }) => {
    const { work } = copyRepo(style);
    const breed = breedName(flockOf('munwalk', 1)[0]!);
    const { code, output } = await runAction(work, committedToday, { INPUT_STYLE: style, INPUT_BACKGROUND: 'pond' });
    expect(code).toBe(0);
    expect(output).toContain(`Style: ${style}. ${breed}, background: pond.`);
    expect(readFileSync(join(work, 'sheep.svg'), 'utf8')).toContain(`git-baack: ${breed}, fluffy (day)`);
    expect(readFileSync(join(work, 'sheep-dark.svg'), 'utf8')).toContain(`git-baack: ${breed}, fluffy (night)`);
  });

  test.for([
    ['grass', ['sheep-grass-dark.svg', 'sheep-grass.svg']],
    ['both', ['sheep-dark.svg', 'sheep-grass-dark.svg', 'sheep-grass.svg', 'sheep.svg']],
  ] as const)('picture가 %s이면 고른 그림만 만든다', { timeout: SLOW }, async ([picture, files], { expect }) => {
    const { work } = copyRepo(`picture-${picture}`);
    expect(await runAction(work, committedToday, { INPUT_PICTURE: picture })).toMatchObject({ code: 0 });
    expect((await git(work, 'show', '--name-only', '--format=')).split('\n')).toEqual(files);
  });

  test('내 양 목록을 실행 화면에 남긴다', async ({ expect }) => {
    const { dir, work } = copyRepo('summary');
    const page = join(dir, 'summary.md');
    writeFileSync(page, '');
    expect(await runAction(work, committedToday, { INPUT_STYLE: 'pixel', GITHUB_STEP_SUMMARY: page })).toMatchObject({ code: 0 });
    expect(readFileSync(page, 'utf8')).toContain('| Dusty Noodle (in the picture now) | `favorite: dusty noodle` |');
  }, SLOW);

  test('설치한 날을 그림에 적고, 그림 종류를 바꿔도 이어서 센다', async ({ expect }) => {
    const { work } = copyRepo('since');
    const since = (file: string) => /^<svg data-since="([\d-]+)"/.exec(readFileSync(join(work, file), 'utf8'))?.[1];
    expect(await runAction(work, committedToday)).toMatchObject({ code: 0 });
    const days = (Date.now() - Date.parse(since('sheep.svg')!)) / 86_400_000;
    expect(Math.floor(days)).toBe(28);

    for (const file of ['sheep.svg', 'sheep-dark.svg']) {
      writeFileSync(join(work, file), readFileSync(join(work, file), 'utf8').replace(/data-since="[\d-]+"/, 'data-since="2026-11-11"'));
    }
    const { output } = await runAction(work, committedToday, { INPUT_PICTURE: 'grass' });
    expect(output).toContain('Grass eaten since 2026-11-11: 1');
    expect(output).toContain('Sheep met: Dusty Noodle.');
    expect(since('sheep-grass.svg')).toBe('2026-11-11');
  }, SLOW);

  test('그 사이 누가 푸시했으면 rebase하고 다시 푸시한다', async ({ expect }) => {
    const { dir, work } = copyRepo('race');
    const other = join(dir, 'other');
    cpSync(work, other, { recursive: true });
    writeFileSync(join(other, 'new.txt'), 'new\n');
    await git(other, 'add', '.');
    await git(other, 'commit', '-q', '-m', 'second');
    await git(other, 'push', '-q');

    expect(await runAction(work, committedToday)).toMatchObject({ code: 0 });
    const subjects = (await remoteLog(dir)).map((line) => line.split('|')[0]);
    expect(subjects).toEqual(['chore: update sheep', 'second', 'first']);
  }, SLOW);

  test.for([
    ['서버 오류', 502, {}],
    ['GraphQL 오류', 200, { data: { user: null }, errors: [{ message: 'Could not resolve to a User' }] }],
    ['빈 달력', 200, { data: { user: null } }],
  ] as const)('API가 실패하면 그림을 건드리지 않고 실패한다: %s', { timeout: SLOW }, async ([name, status, body], { expect }) => {
    const work = join(root, name);
    mkdirSync(work);
    writeFileSync(join(work, 'sheep.svg'), 'old sheep');
    const { code, output } = await runAction(work, { status, body });
    expect(code).toBe(1);
    expect(output).toContain('::error::');
    expect(readdirSync(work)).toEqual(['sheep.svg']);
    expect(readFileSync(join(work, 'sheep.svg'), 'utf8')).toBe('old sheep');
  });
});
