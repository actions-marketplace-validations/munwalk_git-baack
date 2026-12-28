// 기여 기록을 잔디밭의 움직임으로 바꾼다. 양이 최근 26주의 풀을 뜯고, 양털 네 뭉치마다 새 양이 온다
import type { Breed } from '../flock.ts';
import { BITES_PER_WOOL, type ContributionDay, WOOL_FOR, WOOL_PER_SHEEP, bitesOf, eatenThisYear } from '../sheep.ts';
import { type Prop, type PropName, type SheepFrame, arrive, kindOf } from './arrive.ts';

export interface Layout {
  width: number;
  height: number;
  weeks: number;
  /** 한 날의 칸에서 다음 칸까지 */
  pitch: number;
  left: number;
  top: number;
  /** 양 그림에서 발이 닿는 줄 */
  foot: number;
  /** 양털을 놓는 자리 */
  slots: [x: number, y: number][];
  cell: [width: number, height: number];
  gap: number;
  props: Record<Exclude<PropName, 'beam'>, [width: number, height: number, cuts: number]>;
  ink: Record<'day' | 'night', { stub: string; stub2: string; grass: string[]; light: string[] }>;
}

export interface Actor {
  breed: Breed;
  frames: SheepFrame[];
  /** 옷을 입고 있는 때. 언덕으로 올라가면 벗는다 */
  worn: { hat: [from: number, to: number] | null; socks: [from: number, to: number] | null };
}

export interface Play {
  total: number;
  /** 풀이 없어진 자리. 처음부터 뜯겨 있던 곳도 들어 있다 */
  stubs: [week: number, day: number][];
  /** 뜯을 풀. until까지 bites만큼 남아 있다 */
  grass: { week: number; day: number; bites: number; until: number }[];
  actors: Actor[];
  /** 자리에 놓인 양털. 자리가 null이면 안 보인다 */
  balls: Prop[];
  props: Prop[];
  /** 누가 언제 말하는지 */
  talks: { actor: Actor; from: number; to: number }[];
}

/** 한 번에 보여줄 풀. 이보다 많으면 오래된 풀은 이미 뜯은 자리로 둔다. 새 양은 많아야 둘이 온다 */
export const MAX_BITES = 56;
const BITES_PER_SHEEP = BITES_PER_WOOL * WOOL_PER_SHEEP;
/** 만난 양이 쉬는 언덕 위의 자리 */
const HILL: [number, number][] = [[10, 9], [36, 11], [62, 8], [88, 10]];
/** 조금만 먹었으면 이때까지 돌아다닌다 */
const AT_LEAST = 24_000;
const DAY_MS = 86_400_000;

const PLAY: { at: [week: number, day: number]; does: [pose: string, ms: number][] }[] = [
  { at: [9, 3], does: [['look', 500], ['chew', 300], ['look', 250], ['chew', 300], ['look', 900]] },
  { at: [3, 5], does: [['stand', 500], ['back', 500], ['back_kick', 180], ['back', 180], ['back_kick', 180], ['back', 900], ['back_blink', 140], ['back', 700]] },
  { at: [14, 2], does: [['stand', 900], ['blink', 130], ['stand', 900]] },
  { at: [19, 5], does: [['stand', 400], ['lie', 1600], ['lie_blink', 2200], ['lie', 500], ['lie_blink', 2600]] },
];
/** 등을 돌리고 있다가 한참씩 돌아본다 */
const SULK: [pose: string, ms: number][] = [
  ['rear', 2200], ['rear_tail', 130], ['rear', 130], ['rear_tail', 130], ['rear', 300], ['rear_look', 3400], ['rear', 2400],
  ['rear_tail', 130], ['rear', 1700], ['rear_look', 2400], ['rear', 500], ['rear_look', 900], ['rear', 1800],
];
const FIRST_LOOK = SULK.findIndex(([pose]) => pose === 'rear_look');
const REST: [pose: string, ms: number][] = [
  ['blink', 130], ['stand', 1500], ['look', 700], ['stand', 400], ['lie', 1600], ['lie_blink', 2600], ['lie', 300], ['stand', 1200],
];

/** 털은 양털이 생기면 깎였다가 다음 양털까지 자란다 */
const coat = (eaten: number) => {
  const grown = eaten % BITES_PER_WOOL;
  if (grown >= 5) return 2;
  return grown < 2 && eaten >= BITES_PER_WOOL ? 0 : 1;
};

interface Cell {
  week: number;
  day: number;
  bites: number;
}

/** 최근 26주에서 풀이 있는 칸. 이번 주가 맨 오른쪽이고, 일요일이 맨 위다 */
function cellsOf(days: ContributionDay[], today: string, weeks: number): (Cell & { date: string })[] {
  const now = Date.parse(`${today}T00:00:00Z`) / DAY_MS;
  const first = now - new Date(now * DAY_MS).getUTCDay() - 7 * (weeks - 1);
  return days
    .map(({ date, count }) => {
      const index = Date.parse(`${date}T00:00:00Z`) / DAY_MS - first;
      return { date, week: Math.floor(index / 7), day: index % 7, bites: bitesOf(count) };
    })
    .filter(({ week, date, bites }) => bites > 0 && week >= 0 && date <= today)
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}

/** 한 주씩 위아래로 번갈아 훑는다 */
function routeOf(cells: Cell[]): Cell[] {
  const route: Cell[] = [];
  for (const week of new Set(cells.map((c) => c.week))) {
    const column = cells.filter((c) => c.week === week);
    const last = route.at(-1);
    if (last && Math.abs(last.day - column.at(-1)!.day) < Math.abs(last.day - column[0]!.day)) column.reverse();
    route.push(...column);
  }
  return route;
}

/** flock은 올해 만난 양을 만난 순서대로. 마지막이 지금 양이다 */
export function play(days: ContributionDay[], today: string, flock: readonly Breed[], sulky: boolean, layout: Layout): Play {
  const cells = cellsOf(days, today, layout.weeks);
  const eaten = eatenThisYear(days, today);

  let room = sulky ? 0 : MAX_BITES;
  const fresh: Cell[] = [];
  for (const cell of cells.filter((c) => c.date.slice(0, 4) === today.slice(0, 4)).reverse()) {
    if (cell.bites > room) break;
    room -= cell.bites;
    fresh.unshift(cell);
  }
  let total = eaten - fresh.reduce((sum, c) => sum + c.bites, 0);
  const met = Math.floor(total / BITES_PER_SHEEP);
  const coming = Math.floor(eaten / BITES_PER_SHEEP) - met;

  const out: Play = { total: 0, stubs: cells.map(({ week, day }) => [week, day]), grass: [], actors: [], balls: [], props: [], talks: [] };
  const spot = ({ week, day }: Pick<Cell, 'week' | 'day'>): [number, number] => [
    layout.left + week * layout.pitch - 13,
    layout.top + day * layout.pitch + 4 - layout.foot,
  ];

  // 언덕에는 가장 나중에 만난 네 마리까지 있다
  const resting = Math.min(met, HILL.length - coming);
  const retired: { actor: Actor; from: number }[] = [];
  const join = (index: number): Actor => {
    const actor: Actor = { breed: flock[index]!, frames: [], worn: { hat: null, socks: null } };
    out.actors.push(actor);
    return actor;
  };
  for (let i = 0; i < resting; i++) {
    const actor = join(met - resting + i);
    actor.frames.push([0, ...HILL[i]!, sulky ? 'rear' : 'stand', 1, 0]);
    retired.push({ actor, from: 300 * i });
  }

  let now = 0;
  let step = 0;
  let index = met;
  let actor = join(index);
  let [x, y] = sulky ? spot({ week: 13, day: 4 }) : [-20, spot(fresh[0] ?? { week: 0, day: PLAY[0]!.at[1] })[1]];
  const show = (pose: string, size = coat(total), left: 0 | 1 = 0) => actor.frames.push([now, x, y, pose, size, left]);
  const dress = () => {
    const wool = Math.floor(total / BITES_PER_WOOL);
    for (const item of ['hat', 'socks'] as const) if (wool >= WOOL_FOR[item]) actor.worn[item] ??= [now, Infinity];
  };
  const go = ([toX, toY]: [number, number], slow = 1) => {
    while (x !== toX || y !== toY) {
      const ms = (Math.abs(toX - x) > 30 ? 34 : 50) * slow;
      const left = toX < x ? 1 : 0;
      x += Math.sign(toX - x);
      y += Math.sign(toY - y);
      show(`walk${step++ % 4}`, coat(total), left);
      now += ms;
    }
  };

  const slotted: Prop[] = Array.from({ length: Math.floor(total / BITES_PER_WOOL) % WOOL_PER_SHEEP }, (_, i) => ({
    name: 'ball', front: true, frames: [[0, ...layout.slots[i]!, 0]],
  }));
  out.balls.push(...slotted);
  dress();
  // 들어와서 풀을 뜯기 시작할 때도 말한다
  if (!sulky) out.talks.push({ actor, from: 1200, to: 4700 });

  /** 양털이 생겨서 자리로 날아간다 */
  const shear = () => {
    const [toX, toY] = layout.slots[(total / BITES_PER_WOOL - 1) % WOOL_PER_SHEEP]!;
    show('stand', 0);
    const ball: Prop = { name: 'ball', front: true, frames: [[0, null, 0, 0]] };
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      ball.frames.push([now + i * 50, Math.round(x + 5 + (toX - x - 5) * t), Math.round(y + 4 + (toY - y - 4) * t - 30 * t * (1 - t)), 0]);
    }
    slotted.push(ball);
    out.balls.push(ball);
    now += 600;
    dress();
  };

  /** 지금 양은 언덕으로 올라가고 새 양이 온다 */
  const change = () => {
    now += 450;
    const back: [number, number] = [x, y];
    const from = now;
    const hill = HILL[retired.length]!;
    for (const worn of Object.values(actor.worn)) if (worn) worn[1] = from;
    go(hill);
    show('stand', 1);
    retired.push({ actor, from: now + 800 });

    actor = join(++index);
    const kind = kindOf(actor.breed);
    let land = back[0] + 20 < layout.width - 46 ? back[0] + 20 : back[0] - 26;
    // 하늘에서 오면 언덕에서 쉬는 양을 피한다
    if (kind === 'chute' || kind === 'crate' || kind === 'ufo') land = Math.max(land, hill[0] + 22);
    const start = from + 700;
    for (const ball of slotted.splice(0)) ball.frames.push([start, null, 0, 0]);
    const arrival = arrive(kind, start, land, back[1], layout.slots);
    actor.frames.push(...arrival.sheep);
    out.props.push(...arrival.props);
    [now, x, y] = [arrival.end, arrival.x, back[1]];
    dress();
    show('stand');
    now += 350;
    go(back);
  };

  if (sulky) {
    for (const [i, [pose, ms]] of SULK.entries()) {
      // 처음 돌아볼 때 말한다
      if (i === FIRST_LOOK) out.talks.push({ actor, from: now + 250, to: now + 3250 });
      show(pose, 1);
      now += ms;
    }
  } else {
    for (const cell of routeOf(fresh)) {
      go(spot(cell));
      for (let bites = cell.bites; bites > 0; bites--) {
        show('eat');
        now += 210;
        out.grass.push({ week: cell.week, day: cell.day, bites, until: now });
        total++;
        show('look');
        now += 110;
        if (total % BITES_PER_WOOL === 0) shear();
        if (total % BITES_PER_SHEEP === 0) change();
      }
    }
    // 다 먹으면 돌아다니다가 엎드려 쉰다
    show('stand');
    now += 700;
    for (let i = 0; i < PLAY.length; i++) {
      const last = now >= AT_LEAST - 9000;
      const { at: [week, day], does } = PLAY[last ? PLAY.length - 1 : i]!;
      go(spot({ week, day }), 1.25);
      // 엎드려 쉴 때 말한다
      if (last) out.talks.push({ actor, from: now + 500, to: now + 4500 });
      const facing = actor.frames.at(-1)![5];
      for (const [pose, ms] of does) {
        show(pose, coat(total), facing);
        now += ms;
      }
      if (last) break;
    }
  }

  out.total = now;
  // 언덕의 양도 같은 상태다. 삐지면 저마다 다른 때에 돌아본다
  const habit = sulky ? SULK : REST;
  retired.forEach(({ actor: { frames }, from }, order) => {
    const [, restX, restY] = frames.at(-1)!;
    let at = from;
    for (let i = sulky ? 6 + order * 4 : order; at < now - 900; i++) {
      const [pose, ms] = habit[i % habit.length]!;
      frames.push([at, restX, restY, pose, 1, 0]);
      at += ms;
    }
  });
  return out;
}
