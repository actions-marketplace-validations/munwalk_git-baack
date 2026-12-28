// 최근 1년의 날짜별 기여 수 가져오기. 조금이라도 이상하면 실패한다. 오류 때문에 양이 삐지면 안 된다
import type { ContributionDay } from './sheep.ts';

const QUERY = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
  }
}`;

interface Answer {
  data?: {
    user?: {
      contributionsCollection: {
        contributionCalendar: {
          weeks: { contributionDays: { date: string; contributionCount: number }[] }[];
        };
      };
    } | null;
  } | null;
  errors?: { message: string }[];
}

export async function fetchContributions(username: string, token: string): Promise<ContributionDay[]> {
  const url = process.env.GITHUB_GRAPHQL_URL || 'https://api.github.com/graphql';
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      authorization: `bearer ${token}`,
      'content-type': 'application/json',
      'user-agent': 'git-baack',
    },
    body: JSON.stringify({ query: QUERY, variables: { login: username } }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`GitHub API answered ${response.status}. The sheep was left as it is.`);

  const { data, errors } = (await response.json()) as Answer;
  if (errors?.length) throw new Error(`GitHub API: ${errors.map((e) => e.message).join(' ')}`);
  const weeks = data?.user?.contributionsCollection.contributionCalendar.weeks;
  const days = weeks?.flatMap((week) => week.contributionDays) ?? [];
  if (days.length === 0) throw new Error(`GitHub API gave no contribution calendar for ${username}.`);
  return days.map((day) => ({ date: day.date, count: day.contributionCount }));
}
