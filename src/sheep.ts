// 양 규칙 (SPEC 3). 기여 기록과 오늘 날짜만으로 정한다. 날짜는 모두 YYYY-MM-DD 문자열이다

export const STATES = ['fluffy', 'dusty', 'dirty', 'shorn', 'sulky'] as const;
export type State = (typeof STATES)[number];

export const CLOTHES = ['hat', 'socks', 'scarf'] as const;
export type Clothing = (typeof CLOTHES)[number];

export interface ContributionDay {
  date: string;
  count: number;
}

export interface Sheep {
  state: State;
  /** 올해 커밋한 날을 7로 나눈 몫 */
  wool: number;
  clothes: Clothing[];
  /** true면 고른 색 대신 전부 무지개색 */
  rainbow: boolean;
}

const DAYS_PER_WOOL = 7;
const WOOL_FOR: Record<Clothing, number> = { hat: 1, socks: 3, scarf: 6 };
const WOOL_FOR_RAINBOW = 26;

/** 그 시간대의 오늘 */
export function todayIn(timezone: string, now: Date): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    calendar: 'gregory',
    numberingSystem: 'latn',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function dayNumber(date: string): number {
  return Date.parse(`${date}T00:00:00Z`) / 86_400_000;
}

/** 쉰 날. 기여가 하나도 없으면 null */
export function restDays(days: ContributionDay[], today: string): number | null {
  const last = days
    .filter((d) => d.count > 0)
    .reduce<string | null>((max, d) => (max === null || d.date > max ? d.date : max), null);
  return last === null ? null : Math.max(0, dayNumber(today) - dayNumber(last));
}

/** 올해 1월 1일부터 오늘까지 커밋한 날의 수 */
export function daysThisYear(days: ContributionDay[], today: string): number {
  const start = `${today.slice(0, 4)}-01-01`;
  return days.filter((d) => d.count > 0 && d.date >= start && d.date <= today).length;
}

export function sheepOn(days: ContributionDay[], today: string): Sheep {
  const rest = restDays(days, today);
  const committed = daysThisYear(days, today);
  const wool = Math.floor(committed / DAYS_PER_WOOL);
  return {
    state: stateFor(rest, committed),
    wool,
    clothes: CLOTHES.filter((c) => wool >= WOOL_FOR[c]),
    rainbow: wool >= WOOL_FOR_RAINBOW,
  };
}

function stateFor(rest: number | null, committed: number): State {
  if (rest === null || rest >= 7) return 'sulky';
  if (rest >= 4) return 'dirty';
  if (rest >= 2) return 'dusty';
  return committed > 0 && committed % DAYS_PER_WOOL === 0 ? 'shorn' : 'fluffy';
}
