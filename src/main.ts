// 전체 순서 (SPEC 2)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import * as core from '@actions/core';
import { commitAndPush } from './commit.ts';
import { readConfig } from './config.ts';
import { draw, drawGrass } from './draw.ts';
import { breedName, flockOf } from './flock.ts';
import { fetchContributions } from './github.ts';
import { eatenBy, restDays, sheepOn, todayIn } from './sheep.ts';
import { markSince, sinceFrom } from './since.ts';
import { metList } from './summary.ts';

async function run(): Promise<void> {
  const workspace = process.env.GITHUB_WORKSPACE || process.cwd();
  const config = readConfig((name) => core.getInput(name), workspace);
  core.setSecret(config.token);

  const today = todayIn(config.timezone, new Date());
  // 그림 종류를 바꿔도 이어지게 네 파일을 모두 본다
  const before = [config.dayFile, config.nightFile, config.grassDayFile, config.grassNightFile]
    .map((file) => join(workspace, file))
    .filter((path) => existsSync(path))
    .map((path) => readFileSync(path, 'utf8'));
  const since = sinceFrom(before, today);
  const days = await fetchContributions(config.username, config.token, since, today);
  const sheep = sheepOn(days, today, since);
  const flock = flockOf(config.username, sheep.met);
  // src와 dist 모두 액션 폴더 바로 아래라서 어디서 실행해도 찾는다
  const assets = join(import.meta.dirname, '..', 'assets');
  const pictures: { file: string; svg: string }[] = [];
  const notes: string[] = [];
  if (config.picture !== 'grass') {
    const { day, night, note } = draw(config, sheep, flock, today, assets);
    pictures.push({ file: config.dayFile, svg: day }, { file: config.nightFile, svg: night });
    notes.push(note);
  }
  if (config.picture !== 'sheep') {
    const { day, night } = drawGrass(config, sheep, flock, days, today, since, assets);
    pictures.push({ file: config.grassDayFile, svg: day }, { file: config.grassNightFile, svg: night });
  }
  // 왜 이 모습인지 실행 화면에서 바로 볼 수 있게 남긴다
  core.notice(
    `${today}: ${sheep.state}, wearing ${sheep.clothes.join(', ') || 'nothing'}. ` +
      `Grass eaten since ${since}: ${eatenBy(days, today, since)}, wool: ${sheep.wool}. ` +
      `Sheep met: ${[...new Set(flock.map(breedName))].join(', ')}. Days since the last commit: ${restDays(days, today) ?? 'over a year'}. ${notes.join(' ')}`,
  );

  const list = metList(config, flock, today);
  // 이 자리는 GitHub Actions에서 돌 때만 있다
  if (list && process.env.GITHUB_STEP_SUMMARY) await core.summary.addRaw(list).write();

  for (const { file, svg } of pictures) {
    const path = join(workspace, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, markSince(svg, since));
  }
  const committed = await commitAndPush(pictures.map((p) => p.file), workspace);
  core.info(committed ? 'Pushed the new sheep.' : 'The sheep has not changed.');
}

try {
  await run();
} catch (error) {
  core.setFailed(error instanceof Error ? error.message : String(error));
}
