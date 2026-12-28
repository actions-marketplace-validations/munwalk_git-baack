// 배경 네 가지. 펠트와 도트가 같은 이름을 쓴다
import { hashOf } from './flock.ts';

export const BACKGROUNDS = ['field', 'ranch', 'hill', 'pond'] as const;
export type Background = (typeof BACKGROUNDS)[number];

/** 나흘에 한 번씩 네 배경이 다 나오게 섞는다 */
function shuffled(username: string, round: number): Background[] {
  const rank = (background: Background) => hashOf(`${username}/${round}/${background}`);
  return [...BACKGROUNDS].sort((a, b) => rank(a) - rank(b));
}

/** 그날의 랜덤 배경. 같은 날에는 언제나 같고, 이틀 연속 같은 배경은 나오지 않는다 */
export function backgroundOn(username: string, today: string): Background {
  const day = Date.parse(`${today}T00:00:00Z`) / 86_400_000;
  const round = Math.floor(day / BACKGROUNDS.length);
  const order = shuffled(username, round);
  // 앞의 둘만 바꾸므로 지난 나흘의 마지막 배경은 섞인 그대로다
  if (order[0] === shuffled(username, round - 1).at(-1)) order.splice(0, 2, order[1]!, order[0]!);
  return order[day % BACKGROUNDS.length]!;
}
