import { describe, expect, test } from 'vitest';
import { MEADOWS, MEADOWS_OF, meadowOn, seasonOf } from '../src/meadow.ts';
import { SEASONS, isSouth, seasonOn } from '../src/season.ts';

const SEOUL = 'Asia/Seoul';
const days = Array.from({ length: 800 }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));

describe('계절', () => {
  test.each([
    ['2026-02-28', 'winter', 'summer'],
    ['2026-03-01', 'spring', 'autumn'],
    ['2026-05-31', 'spring', 'autumn'],
    ['2026-06-01', 'summer', 'winter'],
    ['2026-08-31', 'summer', 'winter'],
    ['2026-09-01', 'autumn', 'spring'],
    ['2026-11-30', 'autumn', 'spring'],
    ['2026-12-01', 'winter', 'summer'],
    ['2027-01-01', 'winter', 'summer'],
  ])('%s: 북쪽은 %s, 남쪽은 %s', (today, north, south) => {
    expect(seasonOn(today, SEOUL)).toBe(north);
    expect(seasonOn(today, 'UTC')).toBe(north);
    expect(seasonOn(today, 'Australia/Sydney')).toBe(south);
  });

  test('시간대로 남쪽을 알아본다', () => {
    const south = ['Australia/Perth', 'australia/sydney', 'America/Sao_Paulo', 'America/Argentina/Buenos_Aires', 'America/Buenos_Aires', 'Africa/Johannesburg', 'Pacific/Auckland', 'NZ', 'Brazil/East', 'Chile/Continental', 'Antarctica/McMurdo'];
    const north = ['UTC', SEOUL, 'America/New_York', 'Europe/London', 'Asia/Singapore', 'Pacific/Honolulu', 'Africa/Lagos', 'America/Bogota', 'Etc/GMT+3', 'America/Santo_Domingo'];
    expect(south.filter((zone) => !isSouth(zone))).toEqual([]);
    expect(north.filter(isSouth)).toEqual([]);
  });
});

describe('들판', () => {
  test('열여섯 가지가 계절마다 네 가지씩이다', () => {
    expect(new Set(MEADOWS).size).toBe(16);
    for (const season of SEASONS) {
      expect(MEADOWS_OF[season]).toHaveLength(4);
      for (const meadow of MEADOWS_OF[season]) expect(seasonOf(meadow)).toBe(season);
    }
  });

  test.each([SEOUL, 'Australia/Sydney'])('%s: random은 그 계절 안에서 날마다 바뀐다', (timezone) => {
    const seen = days.map((day) => meadowOn('random', 'munwalk', day, timezone));
    seen.forEach((meadow, i) => {
      expect(seasonOf(meadow)).toBe(seasonOn(days[i]!, timezone));
      // 크리스마스 트리가 빠지는 1월 1일만 어제와 같을 수 있다
      if (i > 0 && !days[i]!.endsWith('-01-01')) expect(meadow, days[i]).not.toBe(seen[i - 1]);
    });
  });

  test('크리스마스 트리는 랜덤에서 12월에만, 고르면 언제나 나온다', () => {
    const when = days.filter((day) => meadowOn('random', 'munwalk', day, SEOUL) === 'christmas').map((day) => day.slice(5, 7));
    expect([...new Set(when)]).toEqual(['12']);
    expect(meadowOn('christmas', 'munwalk', '2026-07-01', SEOUL)).toBe('christmas');
  });

  test('나머지는 랜덤에서 모두 나온다', () => {
    const seen = new Set(days.map((day) => meadowOn('random', 'munwalk', day, SEOUL)));
    expect(MEADOWS.filter((meadow) => !seen.has(meadow))).toEqual([]);
  });

  test('season은 계절마다 하나만 나온다', () => {
    const seen = ['04', '07', '10', '01'].map((month) => meadowOn('season', 'munwalk', `2026-${month}-15`, SEOUL));
    expect(seen).toEqual(['wildflower', 'cloud', 'colorful', 'frost']);
  });
});
