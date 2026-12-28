// classic의 들판 열여섯 가지. 계절마다 네 가지다
import { dailyOf } from './daily.ts';
import { type Season, seasonOn } from './season.ts';

export const MEADOWS = [
  'cherry', 'wildflower', 'sprout', 'canola',
  'green', 'forest', 'cloud', 'daisy',
  'colorful', 'maple', 'ginkgo', 'brown',
  'snow', 'frost', 'christmas', 'sunset',
] as const;
export type Meadow = (typeof MEADOWS)[number];

export const MEADOWS_OF: Record<Season, readonly Meadow[]> = {
  spring: MEADOWS.slice(0, 4),
  summer: MEADOWS.slice(4, 8),
  autumn: MEADOWS.slice(8, 12),
  winter: MEADOWS.slice(12),
};

/** season을 골랐을 때 나오는 계절마다의 들판 */
export const BASIC: Record<Season, Meadow> = {
  spring: 'wildflower',
  summer: 'cloud',
  autumn: 'colorful',
  winter: 'frost',
};

export function seasonOf(meadow: Meadow): Season {
  return (['spring', 'summer', 'autumn', 'winter'] as const)[Math.floor(MEADOWS.indexOf(meadow) / 4)]!;
}

/** 그날의 들판. random은 그 계절 안에서만 바뀌고, 크리스마스 트리는 12월에만 나온다 */
export function meadowOn(wanted: Meadow | 'random' | 'season', username: string, today: string, timezone: string): Meadow {
  if (wanted !== 'random' && wanted !== 'season') return wanted;
  const season = seasonOn(today, timezone);
  if (wanted === 'season') return BASIC[season];
  const december = today.slice(5, 7) === '12';
  const choices = MEADOWS_OF[season].filter((meadow) => meadow !== 'christmas' || december);
  return dailyOf(choices, username, today, (meadow) => meadow);
}
