// 전체 순서 (SPEC 2)
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import * as core from '@actions/core';
import { loadAssets } from './styles/classic/assets.ts';
import { commitAndPush } from './commit.ts';
import { checkName, readConfig } from './config.ts';
import { fetchContributions } from './github.ts';
import { render } from './styles/classic/render.ts';
import { daysThisYear, restDays, sheepOn, todayIn } from './sheep.ts';

async function run(): Promise<void> {
  const workspace = process.env.GITHUB_WORKSPACE || process.cwd();
  const config = readConfig((name) => core.getInput(name), workspace);
  core.setSecret(config.token);
  // src와 dist 모두 액션 폴더 바로 아래라서 어디서 실행해도 찾는다
  const assets = loadAssets(join(import.meta.dirname, '..', 'assets'));
  checkName(config.name, assets.font);

  const days = await fetchContributions(config.username, config.token);
  const today = todayIn(config.timezone, new Date());
  const { state, clothes, rainbow } = sheepOn(days, today);
  // 왜 이 모습인지 실행 화면에서 바로 볼 수 있게 남긴다
  core.notice(
    `${today}: ${state}, wearing ${clothes.join(', ') || 'nothing'}. ` +
      `Commit days this year: ${daysThisYear(days, today)}. Days since the last one: ${restDays(days, today) ?? 'over a year'}.`,
  );

  const scene = { state, clothes, color: rainbow ? 'rainbow' : config.color, name: config.name } as const;
  const pictures = [
    { file: config.dayFile, svg: render({ ...scene, night: false }, assets) },
    { file: config.nightFile, svg: render({ ...scene, night: true }, assets) },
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
