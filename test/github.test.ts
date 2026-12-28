import { afterEach, describe, expect, test, vi } from 'vitest';
import { fetchContributions, queryFor } from '../src/github.ts';

const calendar = (...days: [string, number][]) => ({
  contributionCalendar: { weeks: [{ contributionDays: days.map(([date, contributionCount]) => ({ date, contributionCount })) }] },
});
const answer = (user: unknown) => vi.stubGlobal('fetch', async () => Response.json({ data: { user } }));
afterEach(() => vi.unstubAllGlobals());

test('올해부터 세면 최근 1년만, 더 오래됐으면 지난 해를 해마다 따로 묻는다', () => {
  expect(queryFor('2026-01-01', '2026-12-31')).not.toContain('from:');
  const query = queryFor('2026-12-08', '2028-03-10');
  expect(query.match(/y\d+/g)).toEqual(['y2026', 'y2027']);
  expect(query).toContain('from: "2027-01-01T00:00:00Z", to: "2027-12-31T23:59:59Z"');
});

test('겹치는 날은 한 번만 세고 날짜 순서로 준다', async () => {
  answer({ recent: calendar(['2026-12-31', 2], ['2027-01-01', 5]), y2026: calendar(['2026-01-01', 1], ['2026-12-31', 3]) });
  expect(await fetchContributions('munwalk', 't', '2026-01-01', '2027-01-01')).toEqual([
    { date: '2026-01-01', count: 1 },
    { date: '2026-12-31', count: 3 },
    { date: '2027-01-01', count: 5 },
  ]);
});

test('한 해라도 비어 있으면 실패한다. 만난 양이 줄어 보이면 안 된다', async () => {
  answer({ recent: calendar(['2027-01-01', 5]), y2026: calendar() });
  await expect(fetchContributions('munwalk', 't', '2026-01-01', '2027-01-01')).rejects.toThrow('no contribution calendar');
});

// 토큰이 있을 때만 돈다 (GitHub Actions)
describe.skipIf(!process.env.GITHUB_TOKEN)('진짜 GitHub', () => {
  test('2년 전부터 물어도 하루도 빠지지 않는다', { timeout: 40_000 }, async () => {
    const today = new Date().toISOString().slice(0, 10);
    const first = Number(today.slice(0, 4)) - 2;
    const days = await fetchContributions('munwalk', process.env.GITHUB_TOKEN!, `${first}-01-01`, today);
    expect(days[0]!.date).toBe(`${first}-01-01`);
    const gaps = days.slice(1).filter(({ date }, i) => Date.parse(date) - Date.parse(days[i]!.date) !== 86_400_000);
    expect(gaps).toEqual([]);
    expect(days.some(({ count }) => count > 0)).toBe(true);
  });
});
