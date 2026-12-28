// 바뀌었으면 커밋하고 푸시 (SPEC 6)
import { exec } from '@actions/exec';

// 사용자 이름으로 커밋하면 매일 기여한 게 되어 양이 영원히 뽀송해진다
const BOT = [
  '-c', 'user.name=github-actions[bot]',
  '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com',
];

/** 커밋했으면 true, 바뀐 게 없으면 false */
export async function commitAndPush(files: string[], cwd: string): Promise<boolean> {
  const git = (...args: string[]) => exec('git', [...BOT, ...args], { cwd });
  const tryGit = (...args: string[]) =>
    exec('git', [...BOT, ...args], { cwd, ignoreReturnCode: true });

  await git('add', '--', ...files);
  const changed = await tryGit('diff', '--cached', '--quiet', '--', ...files);
  if (changed === 0) return false;
  if (changed !== 1) throw new Error('git diff failed.');

  // --only: 앞 단계에서 스테이징해 둔 다른 파일은 넣지 않는다
  await git('commit', '--only', '-m', 'chore: update sheep', '--', ...files);
  if ((await tryGit('push')) !== 0) {
    await git('pull', '--rebase');
    await git('push');
  }
  return true;
}
