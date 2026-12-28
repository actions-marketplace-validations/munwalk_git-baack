// 양 규칙 (SPEC 3). 기여 기록과 오늘 날짜만으로 정한다. 날짜는 모두 YYYY-MM-DD 문자열이다

export const STATES = ['fluffy', 'dusty', 'dirty', 'shorn', 'sulky'] as const;
export type State = (typeof STATES)[number];

export const CLOTHES = ['hat', 'socks'] as const;
export type Clothing = (typeof CLOTHES)[number];

export interface ContributionDay {
  date: string;
  count: number;
}

export interface Sheep {
  state: State;
  /** 먹은 풀을 7로 나눈 몫 */
  wool: number;
  /** 만난 양의 수. 처음부터 한 마리가 있다 */
  met: number;
  clothes: Clothing[];
  /** true면 고른 색 대신 전부 무지개색 */
  rainbow: boolean;
}

export const BITES_PER_WOOL = 7;
export const WOOL_PER_SHEEP = 4;
export const WOOL_FOR: Record<Clothing, number> = { hat: 1, socks: 3 };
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

/** 하루에 먹는 풀. GitHub 잔디 색은 사람마다 기준이 달라서 기여 수로 정한다 */
export function bitesOf(count: number): number {
  if (count <= 0) return 0;
  if (count < 4) return 1;
  return count < 10 ? 2 : 3;
}

/** 세기 시작한 날부터 오늘까지의 기록 */
function counted(days: ContributionDay[], today: string, since: string): ContributionDay[] {
  return days.filter((d) => d.date >= since && d.date <= today);
}

/** 지금까지 먹은 풀. 줄지 않는다 */
export function eatenBy(days: ContributionDay[], today: string, since: string): number {
  return counted(days, today, since).reduce((sum, d) => sum + bitesOf(d.count), 0);
}

const woolFrom = (eaten: number) => Math.floor(eaten / BITES_PER_WOOL);

/** 마지막으로 커밋한 날에 양털이 생겼는지 */
function justShorn(days: ContributionDay[], today: string, since: string): boolean {
  const last = counted(days, today, since)
    .filter((d) => d.count > 0)
    .reduce<ContributionDay | null>((max, d) => (max === null || d.date > max.date ? d : max), null);
  if (!last) return false;
  const eaten = eatenBy(days, today, since);
  return woolFrom(eaten) > woolFrom(eaten - bitesOf(last.count));
}

/** 상태는 모든 기록으로, 양털과 만난 양은 since부터 센다 */
export function sheepOn(days: ContributionDay[], today: string, since: string): Sheep {
  const rest = restDays(days, today);
  const wool = woolFrom(eatenBy(days, today, since));
  return {
    state: stateFor(rest, justShorn(days, today, since)),
    wool,
    met: Math.floor(wool / WOOL_PER_SHEEP) + 1,
    clothes: CLOTHES.filter((c) => wool >= WOOL_FOR[c]),
    rainbow: wool >= WOOL_FOR_RAINBOW,
  };
}

function stateFor(rest: number | null, shorn: boolean): State {
  if (rest === null || rest >= 7) return 'sulky';
  if (rest >= 4) return 'dirty';
  if (rest >= 2) return 'dusty';
  return shorn ? 'shorn' : 'fluffy';
}
