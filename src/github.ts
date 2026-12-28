// 날짜별 기여 수 가져오기. 조금이라도 이상하면 실패한다. 오류 때문에 양이 삐지면 안 된다
import type { ContributionDay } from './sheep.ts';

const CALENDAR = '{ contributionCalendar { weeks { contributionDays { date contributionCount } } } }';

/** 날짜를 안 적으면 최근 1년을 준다. 한 번에 1년까지만 되므로 그전은 해마다 따로 묻는다 */
export function queryFor(since: string, today: string): string {
  const parts = [`recent: contributionsCollection ${CALENDAR}`];
  for (let year = Number(since.slice(0, 4)); year < Number(today.slice(0, 4)); year++) {
    parts.push(`y${year}: contributionsCollection(from: "${year}-01-01T00:00:00Z", to: "${year}-12-31T23:59:59Z") ${CALENDAR}`);
  }
  return `query($login: String!) { user(login: $login) { ${parts.join(' ')} } }`;
}

interface Collection {
  contributionCalendar: {
    weeks: { contributionDays: { date: string; contributionCount: number }[] }[];
  };
}

interface Answer {
  data?: {
    user?: Record<string, Collection> | null;
  } | null;
  errors?: { message: string }[];
}

export async function fetchContributions(
  username: string,
  token: string,
  since: string,
  today: string,
): Promise<ContributionDay[]> {
  const url = process.env.GITHUB_GRAPHQL_URL || 'https://api.github.com/graphql';
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      authorization: `bearer ${token}`,
      'content-type': 'application/json',
      'user-agent': 'git-baack',
    },
    body: JSON.stringify({ query: queryFor(since, today), variables: { login: username } }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`GitHub API answered ${response.status}. The sheep was left as it is.`);

  const { data, errors } = (await response.json()) as Answer;
  if (errors?.length) throw new Error(`GitHub API: ${errors.map((e) => e.message).join(' ')}`);
  const calendars = Object.values(data?.user ?? {}).map(({ contributionCalendar: { weeks } }) => weeks.flatMap((week) => week.contributionDays));
  if (calendars.length === 0 || calendars.some((days) => days.length === 0)) {
    throw new Error(`GitHub API gave no contribution calendar for ${username}.`);
  }
  // 최근 1년과 해마다 물은 것이 겹친다
  const counts = new Map<string, number>();
  for (const { date, contributionCount } of calendars.flat()) counts.set(date, Math.max(counts.get(date) ?? 0, contributionCount));
  return [...counts].map(([date, count]) => ({ date, count })).sort((a, b) => (a.date < b.date ? -1 : 1));
}
