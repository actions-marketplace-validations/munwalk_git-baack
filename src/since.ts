// 언제부터 세는지 (SPEC 3-4). 처음 그린 그림에 적어 두고 다음부터 읽는다. 따로 저장하는 곳이 없다
const DAY_MS = 86_400_000;
/** 처음 쓰는 사람도 뜯을 풀이 있게 설치하기 전의 4주까지 센다 */
const HEAD_START = 28;
/** 날짜를 적기 전부터 쓰던 사람은 올해 만난 양을 그대로 가지고 있어야 한다 */
const BEFORE_MARKS = '2026-01-01';

const isDate = (text: string) => new Date(Date.parse(`${text}T00:00:00Z`) || 0).toISOString().startsWith(text);

/** pictures는 저장소에 이미 있는 그림. 없으면 오늘 처음 온 사람이다 */
export function sinceFrom(pictures: string[], today: string): string {
  const ours = pictures.filter((svg) => svg.includes('>git-baack: '));
  if (ours.length === 0) return new Date(Date.parse(`${today}T00:00:00Z`) - HEAD_START * DAY_MS).toISOString().slice(0, 10);
  const marks = ours
    .map((svg) => /^<svg data-since="(\d{4}-\d\d-\d\d)"/.exec(svg)?.[1])
    .filter((date) => date !== undefined && isDate(date) && date <= today);
  return marks.sort()[0] ?? BEFORE_MARKS;
}

export function markSince(svg: string, since: string): string {
  return svg.replace('<svg ', `<svg data-since="${since}" `);
}
