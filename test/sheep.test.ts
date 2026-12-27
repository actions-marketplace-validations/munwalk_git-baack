import { describe, expect, test } from 'vitest';
import { type ContributionDay, restDays, sheepOn, todayIn } from '../src/sheep.ts';

const addDays = (date: string, n: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** last에 끝나는 연속 커밋 n일 */
const streak = (last: string, n: number): ContributionDay[] =>
  Array.from({ length: n }, (_, i) => ({ date: addDays(last, i - n + 1), count: 1 }));

describe('상태', () => {
  const today = '2026-08-20';

  test.each([
    [0, 'fluffy'],
    [1, 'fluffy'],
    [2, 'dusty'],
    [3, 'dusty'],
    [4, 'dirty'],
    [6, 'dirty'],
    [7, 'sulky'],
    [200, 'sulky'],
  ])('%i일 쉬면 %s', (rest, state) => {
    expect(sheepOn([{ date: addDays(today, -rest), count: 3 }], today).state).toBe(state);
  });

  test('기여가 없으면 삐짐', () => {
    expect(sheepOn([], today).state).toBe('sulky');
    expect(sheepOn([{ date: today, count: 0 }], today).state).toBe('sulky');
  });

  test('오래 삐졌어도 한 번 커밋하면 뽀송', () => {
    const days = [{ date: '2026-01-05', count: 1 }, { date: today, count: 1 }];
    expect(sheepOn(days, today).state).toBe('fluffy');
  });

  test('기록 순서가 섞여도 마지막 날을 찾는다', () => {
    const days = [{ date: today, count: 1 }, { date: '2026-08-01', count: 1 }];
    expect(restDays(days, today)).toBe(0);
  });

  test('오늘보다 뒤 날짜면 쉰 날은 0이고, 올해 커밋한 날에는 안 센다', () => {
    const days = streak(addDays(today, 1), 7);
    expect(restDays(days, today)).toBe(0);
    expect(sheepOn(days, today)).toMatchObject({ state: 'fluffy', wool: 0 });
  });
});

describe('털과 옷', () => {
  const today = '2026-12-01';

  test.each([
    [0, 'sulky', 0, [], false],
    [6, 'fluffy', 0, [], false],
    [7, 'shorn', 1, ['hat'], false],
    [8, 'fluffy', 1, ['hat'], false],
    [20, 'fluffy', 2, ['hat'], false],
    [21, 'shorn', 3, ['hat', 'socks'], false],
    [41, 'fluffy', 5, ['hat', 'socks'], false],
    [42, 'shorn', 6, ['hat', 'socks', 'scarf'], false],
    [181, 'fluffy', 25, ['hat', 'socks', 'scarf'], false],
    [182, 'shorn', 26, ['hat', 'socks', 'scarf'], true],
  ])('커밋한 날 %i일', (n, state, wool, clothes, rainbow) => {
    expect(sheepOn(streak(today, n), today)).toEqual({ state, wool, clothes, rainbow });
  });

  test('연속이 아니어도 센다', () => {
    const days = Array.from({ length: 7 }, (_, i) => ({ date: addDays(today, -i * 10), count: 1 }));
    expect(sheepOn(days, today)).toMatchObject({ state: 'shorn', wool: 1 });
  });

  test('7의 배수여도 쉬고 있으면 털 깎은 모습이 아니고, 옷은 남는다', () => {
    const days = streak(today, 7);
    expect(sheepOn(days, addDays(today, 2))).toMatchObject({ state: 'dusty', clothes: ['hat'] });
    expect(sheepOn(days, addDays(today, 10))).toMatchObject({ state: 'sulky', clothes: ['hat'] });
  });
});

describe('해가 바뀔 때', () => {
  const days = streak('2026-12-31', 42);

  test('12월 31일에는 옷이 다 있다', () => {
    expect(sheepOn(days, '2026-12-31').clothes).toEqual(['hat', 'socks', 'scarf']);
  });

  test('1월 1일에는 털과 옷이 0부터, 쉰 날은 이어진다', () => {
    expect(restDays(days, '2027-01-01')).toBe(1);
    expect(sheepOn(days, '2027-01-01')).toEqual({ state: 'fluffy', wool: 0, clothes: [], rainbow: false });
    expect(sheepOn(days, '2027-01-02').state).toBe('dusty');
  });
});

describe('시간대', () => {
  test('같은 순간도 시간대마다 오늘이 다르다', () => {
    const now = new Date('2026-12-31T18:17:00Z');
    expect(todayIn('UTC', now)).toBe('2026-12-31');
    expect(todayIn('Asia/Seoul', now)).toBe('2027-01-01');
    expect(todayIn('America/Los_Angeles', now)).toBe('2026-12-31');
  });

  test('서머타임이 끼어도 날짜 차이는 정수다', () => {
    expect(restDays([{ date: '2026-03-07', count: 1 }], '2026-03-09')).toBe(2);
  });
});
