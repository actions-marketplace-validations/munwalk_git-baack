// 날마다 바뀌는 랜덤. 배경과 대표 양이 같이 쓴다
import { hashOf } from './hash.ts';

/**
 * 그날의 하나. 같은 날에는 언제나 같다. 모두 한 번씩 나온 다음 다시 섞고,
 * 목록이 그대로면 이틀 연속 같은 것이 나오지 않는다
 */
export function dailyOf<T>(items: readonly T[], username: string, today: string, nameOf: (item: T) => string): T {
  const day = Date.parse(`${today}T00:00:00Z`) / 86_400_000;
  const at = day % items.length;
  // 둘이면 섞을 것 없이 번갈아 나온다
  if (items.length < 3) return items[at]!;
  const shuffled = (round: number): T[] => {
    const rank = (item: T) => hashOf(`${username}/${round}/${nameOf(item)}`);
    return [...items].sort((a, b) => rank(a) - rank(b));
  };
  const round = Math.floor(day / items.length);
  const order = shuffled(round);
  // 앞의 둘만 바꾸므로 지난번의 마지막은 섞인 그대로다
  if (order[0] === shuffled(round - 1).at(-1)) order.splice(0, 2, order[1]!, order[0]!);
  return order[at]!;
}
