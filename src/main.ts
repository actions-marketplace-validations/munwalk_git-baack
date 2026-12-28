// 전체 순서 (SPEC 2)
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import * as core from '@actions/core';
import { commitAndPush } from './commit.ts';
import { readConfig } from './config.ts';
import { draw } from './draw.ts';
import { fetchContributions } from './github.ts';
import { eatenThisYear, restDays, sheepOn, todayIn } from './sheep.ts';

async function run(): Promise<void> {
  const workspace = process.env.GITHUB_WORKSPACE || process.cwd();
  const config = readConfig((name) => core.getInput(name), workspace);
  core.setSecret(config.token);

  const days = await fetchContributions(config.username, config.token);
  const today = todayIn(config.timezone, new Date());
  const sheep = sheepOn(days, today);
  // src와 dist 모두 액션 폴더 바로 아래라서 어디서 실행해도 찾는다
  const { day, night, note } = draw(config, sheep, today, join(import.meta.dirname, '..', 'assets'));
  // 왜 이 모습인지 실행 화면에서 바로 볼 수 있게 남긴다
  core.notice(
    `${today}: ${sheep.state}, wearing ${sheep.clothes.join(', ') || 'nothing'}. ` +
      `Grass eaten this year: ${eatenThisYear(days, today)}, wool: ${sheep.wool}, sheep met: ${sheep.met}. Days since the last commit: ${restDays(days, today) ?? 'over a year'}. ${note}`,
  );

  const pictures = [
    { file: config.dayFile, svg: day },
    { file: config.nightFile, svg: night },
  ];
  for (const { file, svg } of pictures) {
    const path = join(workspace, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, svg);
  }
  const committed = await commitAndPush(pictures.map((p) => p.file), workspace);
  core.info(committed ? 'Pushed the new sheep.' : 'The sheep has not changed.');
}

try {
  await run();
} catch (error) {
  core.setFailed(error instanceof Error ? error.message : String(error));
}
