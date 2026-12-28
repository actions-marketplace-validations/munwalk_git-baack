import { describe, expect, test } from 'vitest';
import { type ContributionDay, bitesOf, restDays, sheepOn as sheepSince, todayIn } from '../src/sheep.ts';

const sheepOn = (days: ContributionDay[], today: string, since = '2026-01-01') => sheepSince(days, today, since);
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

  test('오늘보다 뒤 날짜면 쉰 날은 0이고, 아직 풀을 안 먹는다', () => {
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
    [181, 'fluffy', 25, ['hat', 'socks'], false],
    [182, 'shorn', 26, ['hat', 'socks'], true],
  ])('하루 1입씩 %i일', (n, state, wool, clothes, rainbow) => {
    expect(sheepOn(streak(today, n), today)).toMatchObject({ state, wool, clothes, rainbow });
  });

  test.each([[0, 0], [1, 1], [3, 1], [4, 2], [9, 2], [10, 3], [500, 3]])('하루 %i번이면 %i입', (count, bites) => {
    expect(bitesOf(count)).toBe(bites);
  });

  test('7의 배수를 지나쳐도 그날 양털이 생겼으면 털 깎은 모습이다', () => {
    const days = [...streak(addDays(today, -1), 6), { date: today, count: 10 }]; // 6입 + 3입
    expect(sheepOn(days, today)).toMatchObject({ state: 'shorn', wool: 1 });
    expect(sheepOn([...days, { date: addDays(today, 1), count: 1 }], addDays(today, 1)).state).toBe('fluffy');
  });

  test.each([[27, 1], [28, 2], [55, 2], [56, 3]])('%i입이면 만난 양은 %i마리', (bites, met) => {
    expect(sheepOn(streak(today, bites), today).met).toBe(met);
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
    expect(sheepOn(days, '2026-12-31').clothes).toEqual(['hat', 'socks']);
  });

  test('1월 1일에도 털, 옷, 만난 양이 그대로이고 쉰 날도 이어진다', () => {
    expect(restDays(days, '2027-01-01')).toBe(1);
    expect(sheepOn(days, '2027-01-01')).toEqual({ ...sheepOn(days, '2026-12-31'), state: 'shorn' });
    expect(sheepOn(days, '2027-01-02').state).toBe('dusty');
  });

  test('세기 시작한 날보다 앞의 기여는 상태에만 쓴다', () => {
    expect(sheepOn(days, '2027-01-01', '2026-12-31')).toEqual({ state: 'fluffy', wool: 0, met: 1, clothes: [], rainbow: false });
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
