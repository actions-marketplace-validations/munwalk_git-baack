// 배경 네 가지. 펠트와 도트가 같은 이름을 쓴다
import { dailyOf } from './daily.ts';

export const BACKGROUNDS = ['field', 'ranch', 'hill', 'pond'] as const;
export type Background = (typeof BACKGROUNDS)[number];

/** 그날의 랜덤 배경. 나흘에 한 번씩 네 배경이 다 나온다 */
export function backgroundOn(username: string, today: string): Background {
  return dailyOf(BACKGROUNDS, username, today, (background) => background);
}
