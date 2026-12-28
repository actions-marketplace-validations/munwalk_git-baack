// 펠트 양 SVG 만들기. 걷기 → 공통행동 → 걷기 → 고유행동 → 걷기를 되풀이하고, 삐지면 한자리에 있다. 그림과 움직임은 scripts/felt.py가 만든다
import { type Breed, type Shape, breedName } from '../../flock.ts';
import type { Clothing, State } from '../../sheep.ts';
import type { Color } from '../classic/render.ts';

export const BACKGROUNDS = ['field', 'ranch', 'hill', 'pond'] as const;
export type Background = (typeof BACKGROUNDS)[number];

/** 모든 양이 하는 행동 */
export const COMMON = ['graze', 'run', 'jump'] as const;
export type Common = (typeof COMMON)[number];

/** 걸리는 ms, x, y, 기울기, 그림, 땅에서 뜬 높이. 자리는 행동을 시작한 곳에서 잰다 */
type Frame = [ms: number, x: number, y: number, turn: number, pose: string, up: number];
/** 걸리는 ms, x, y, 컷, 기울기, 좌우. 나비와 반딧불이가 난다 */
type FlyFrame = [ms: number, x: number, y: number, cut: number, turn: number, side: number];

interface Move {
  advance: number;
  frames: Frame[];
  fly?: FlyFrame[];
}

type Sheet = 'base' | Common | 'own' | 'sulk';

/** 컷마다 모자와 양말이 놓이는 자리. 양말은 다리 순서대로이고, 안 보이는 발은 null이다 */
interface Wear {
  hat: [x: number, y: number, tilt: number];
  socks: ([x: number, y: number, tilt: number, long: number] | null)[];
}

/** 그림 크기와, 머리나 발에 닿는 자리 */
type Spot = [size: number, x: number, y: number];

export interface Moves {
  cell: [width: number, height: number];
  /** 걸을 때 한 컷에 나아가는 거리 */
  walk: number;
  /** 삐졌을 때: 걸리는 ms, 그림, 세로로 늘어난 정도 */
  sulk: [ms: number, pose: string, tall: number][];
  hat: Spot;
  sock: Spot;
  /** 말풍선의 글, 그림 크기, 꼬리 끝의 자리 */
  bubble: Record<State, { say: string; size: [width: number, height: number, x: number, y: number] }>;
  /** 나비가 머리 대신 모자에 앉을 때 옮겨 가는 거리 */
  on_hat: [x: number, y: number];
  shapes: Record<
    Shape,
    {
      sheets: Record<Sheet, string[]>;
      wear: Record<string, Wear>;
      moves: Record<Common | 'own', Move> & { own_night?: Move; own_shorn?: Move };
    }
  >;
}

export interface Assets {
  moves: Moves;
  /** assets/felt 폴더 기준 경로의 webp를 base64로 */
  image(path: string): string;
}

export interface Scene {
  breed: Breed;
  background: Background;
  common: Common;
  night: boolean;
  state: State;
  clothes: readonly Clothing[];
  color: Color;
}

const WIDTH = 830;
const HEIGHT = 300;
const GROUND = 268;
/** 서 있을 때 몸 중심의 높이 */
const STAND = GROUND - 48.41;
/** 몸 중심이 지나가는 자리 */
const ENTER = -87;
const COMMON_AT = 213;
const OWN_AT: Record<Shape, number> = { lump: 623, loaf: 553, noodle: 503 };
const LEAVE = 963;
/** 움직이지 않을 때 서 있는 자리 */
const REST_AT = WIDTH / 2;

const STEP_MS = 90;
/** 꼬질꼬질하면 터벅터벅 걷는다 */
const DIRTY_STEP_MS = 130;
const WALK_CUTS = 8;
/** 빈 들판부터 보이지 않게 조금 걸어온 때부터 시작한다 */
const HEAD_START = 2.5;
const BUG = 44;
const TRAIL = [4, 3, 2, 1];
const SOCKS = ['far1', 'far2', 'slipped', 'near'];
/** 두 번째로 말하려면 양이 이보다 왼쪽에 있어야 한다 */
const SAY_BEFORE = 400;
const AWAY = 'translate(-500px,0)';
const DIM = ['R', 'G', 'B'].map((c) => `<feFunc${c} type="linear" slope=".86"/>`).join('');

const TITLE: Record<State, string> = {
  fluffy: 'fluffy',
  dusty: 'a little dusty',
  dirty: 'dirty',
  shorn: 'freshly shorn',
  sulky: 'sulking',
};

/** 날짜마다 공통행동이 돌아가며 나온다 */
export function commonOn(today: string): Common {
  const day = Date.parse(`${today}T00:00:00Z`) / 86_400_000;
  return COMMON[day % COMMON.length]!;
}

/** 걷기와 행동을 이어 붙인다. x와 y는 그림 안의 자리다 */
export function timeline(
  { breed, common, night, state, clothes }: Scene,
  { walk, shapes, sulk, on_hat }: Moves,
): { sheep: Frame[]; bug: FlyFrame[] } {
  if (state === 'sulky') return { sheep: sulk.map(([ms, pose]) => [ms, REST_AT, STAND, 0, pose, 0]), bug: [] };
  const { moves } = shapes[breed.shape];
  const step = state === 'dirty' ? DIRTY_STEP_MS : STEP_MS;
  const [hatX, hatY] = clothes.includes('hat') ? on_hat : [0, 0];
  const sheep: Frame[] = [];
  const bug: FlyFrame[] = [];
  let x = ENTER;
  let now = 0;
  const add = ([ms, dx, dy, turn, pose, up]: Frame) => {
    sheep.push([ms, x + dx, STAND + dy, turn, pose, up]);
    now += ms;
  };
  const walkTo = (end: number) => {
    for (let i = 0; x < end; i++, x += walk) add([step, 0, 0, 0, `walk${i % WALK_CUTS}`, 0]);
  };
  const act = ({ frames, fly, advance }: Move) => {
    if (fly) {
      bug.push([now, -100, -100, 0, 0, 1]);
      for (const [ms, dx, dy, ...rest] of fly) bug.push([ms, x + dx + hatX, STAND + dy + hatY, ...rest]);
      bug.push([0, -100, -100, 0, 0, 1]);
    }
    frames.forEach(add);
    x += advance;
  };

  walkTo(COMMON_AT);
  act(moves[common]);
  walkTo(OWN_AT[breed.shape]);
  act((night && moves.own_night) || (state === 'shorn' && moves.own_shorn) || moves.own);
  walkTo(LEAVE);
  return { sheep, bug };
}

/** 걷는 동안 가끔 말하고, 삐지면 쳐다볼 때 말한다. 말하기 시작하는 때와 끝나는 때 */
export function talks({ state }: Pick<Scene, 'state'>, sheep: Frame[]): [from: number, to: number][] {
  const walks: { from: number; to: number; x: number }[] = [];
  let now = 0;
  let walking = false;
  for (const [ms, x, , , pose] of sheep) {
    if (state === 'sulky' && pose === 'sulk_peek') return [[now + 250, now + 3250]];
    const walk = pose.startsWith('walk');
    if (walk && !walking) walks.push({ from: now, to: now, x });
    walking = walk;
    now += ms;
    if (walk) walks.at(-1)!.to = now;
  }
  const [first, second] = walks;
  if (!first) return [];
  const out: [number, number][] = [[first.to - 2900, first.to - 150]];
  // 오른쪽으로 많이 갔으면 말풍선이 잘려서 말하지 않는다
  if (second && second.to - second.from > 4000 && second.x < SAY_BEFORE) out.push([second.from + 600, second.from + 3600]);
  return out;
}

/** 말풍선이 양을 따라다닌다. 튀지 않게 조금씩 커졌다가 작아진다 */
function speech(sheep: Frame[], times: [number, number][], left: number, top: number): { ms: number; transform: string }[] {
  const moves: [at: number, x: number][] = [];
  let total = 0;
  for (const [ms, x] of sheep) {
    moves.push([total, x]);
    total += ms;
  }
  const marks: [at: number, transform: string][] = [[0, AWAY]];
  for (const [from, to] of times) {
    const inside = moves.map(([at]) => at).filter((at) => at > from && at < to);
    const cuts = new Set([from, from + 60, from + 120, ...inside, to - 100, to - 50]);
    for (const at of [...cuts].sort((a, b) => a - b)) {
      const size = at < from + 60 ? 0.6 : at < from + 120 ? 0.85 : at >= to - 50 ? 0.5 : at >= to - 100 ? 0.8 : 1;
      const x = moves.findLast(([moved]) => moved <= at)![1];
      marks.push([at, `translate(${n(x + left)}px,${n(top)}px)${size < 1 ? ` scale(${size})` : ''}`]);
    }
    marks.push([to, AWAY]);
  }
  return marks.map(([at, transform], i) => ({ ms: (marks[i + 1]?.[0] ?? total) - at, transform }));
}

const n = (value: number, digits = 1) => String(Number(value.toFixed(digits)));

/** 컷마다 뚝뚝 바뀌는 애니메이션. 앞 컷과 같으면 적지 않는다 */
function keyframes(name: string, total: number, steps: { ms: number; transform: string }[]): string {
  let now = 0;
  let last = '';
  let body = '';
  for (const { ms, transform } of steps) {
    if (transform !== last) body += `${n((now / total) * 100, 3)}%{transform:${transform}}`;
    last = transform;
    now += ms;
  }
  return `@keyframes ${name}{${body}}`;
}

/** 한 컷에 양말과 모자를 얹는다. left는 그 컷이 시작하는 자리 */
function dress({ hat, socks }: Wear, left: number, clothes: readonly Clothing[]): string {
  let out = '';
  if (clothes.includes('socks')) {
    socks.forEach((sock, i) => {
      if (!sock) return;
      const [x, y, tilt, long] = sock;
      out += `<use href="#k${i}" transform="translate(${n(left + x)} ${n(y)})${tilt ? `rotate(${n(tilt)})` : ''}${long < 1 ? `scale(1 ${n(long, 2)})` : ''}"/>`;
    });
  }
  if (clothes.includes('hat')) {
    const [x, y, tilt] = hat;
    out += `<use href="#h" transform="translate(${n(left + x)} ${n(y)})rotate(${n(tilt)})"/>`;
  }
  return out;
}

export function render(scene: Scene, assets: Assets): string {
  const { breed, background, common, night, state, clothes, color } = scene;
  const { cell, shapes, sulk, hat, sock, bubble } = assets.moves;
  const [cellWidth, cellHeight] = cell;
  const time = night ? 'night' : 'day';
  const webp = (path: string) => `data:image/webp;base64,${assets.image(path)}`;

  // 쓰는 그림만 옆으로 이어 붙이고, 보일 컷이 창에 오도록 민다
  const folder = `sheep/${breed.shape}_${breed.wool}${night && breed.wool === 'inky' ? '-night' : ''}/${state}`;
  const { sheets, wear } = shapes[breed.shape];
  const sulky = state === 'sulky';
  const rest = sulky ? 'sulk' : 'stand';
  const cuts = new Map<string, number>();
  let strip = '';
  let worn = '';
  let width = 0;
  for (const sheet of sulky ? (['sulk'] as const) : (['base', common, 'own'] as const)) {
    const poses = sheets[sheet];
    if (poses.length === 0) continue;
    poses.forEach((pose, i) => {
      if (!cuts.has(pose)) cuts.set(pose, width + i);
      worn += dress(wear[pose]!, (width + i) * cellWidth, clothes);
    });
    strip += `<image x="${width * cellWidth}" width="${poses.length * cellWidth}" height="${cellHeight}" href="${webp(`${folder}/${sheet}.webp`)}"/>`;
    width += poses.length;
  }
  const cut = (pose: string) => {
    const at = cuts.get(pose);
    if (at === undefined) throw new Error(`felt: no picture of ${breed.shape} for ${pose}.`);
    return `translateX(${-at * cellWidth}px)`;
  };

  const picture = (id: string, [size, x, y]: Spot, file: string) =>
    `<image id="${id}" x="${-x}" y="${-y}" width="${size}" height="${size}" href="${webp(`clothes/${file}_${color}.webp`)}"/>`;
  const wardrobe = [
    ...(clothes.includes('hat') ? [picture('h', hat, 'hat')] : []),
    ...(clothes.includes('socks') ? SOCKS.map((kind, i) => picture(`k${i}`, sock, `sock_${kind}`)) : []),
  ].join('');

  const { sheep, bug } = timeline(scene, assets.moves);
  const total = sheep.reduce((sum, [ms]) => sum + ms, 0);
  const shadow = (x: number, up: number) => `translate(${n(x)}px,${GROUND}px) scale(${n(1 - up / 75, 2)})`;
  const seconds = total / 1000;
  const css = [
    keyframes('x', total, sheep.map(([ms, x, y]) => ({ ms, transform: `translate(${n(x)}px,${n(y)}px)` }))),
    keyframes('r', total, sheep.map(([ms, , , turn]) => ({ ms, transform: `rotate(${n(turn)}deg)` }))),
    keyframes('c', total, sheep.map(([ms, , , , pose]) => ({ ms, transform: cut(pose) }))),
    keyframes('s', total, sheep.map(([ms, x, , , , up]) => ({ ms, transform: shadow(x, up) }))),
  ];
  if (sulky) {
    const foot = GROUND - STAND;
    const breath = (tall: number) => `translate(0px,${n(foot)}px) scale(${n(2 - tall, 3)},${n(tall, 3)}) translate(0px,${n(-foot)}px)`;
    css.push(keyframes('q', total, sulk.map(([ms, , tall]) => ({ ms, transform: breath(tall) }))));
  }
  const [headX, headY] = wear[rest]!.hat;
  const sayX = headX - cellWidth / 2 + (breed.shape === 'noodle' ? 8 : 2);
  const sayY = STAND - cellHeight / 2 + headY - (clothes.includes('hat') ? 29 : 11);
  css.push(keyframes('t', total, speech(sheep, talks(scene, sheep), sayX, sayY)));
  const [sayWidth, sayHeight, tailX, tailY] = bubble[state].size;
  if (bug.length > 0) {
    const fly = ([ms, x, y, , turn, side]: FlyFrame) => ({
      ms,
      transform: `translate(${n(x)}px,${n(y)}px)${turn || side !== 1 ? ` rotate(${turn}deg) scale(${side},1)` : ''}`,
    });
    css.push(
      keyframes('b', total, bug.map(fly)),
      keyframes('w', total, bug.map(([ms, , , wing]) => ({ ms, transform: `translateX(${-wing * BUG}px)` }))),
    );
  }

  const trail = night
    ? TRAIL.map(
        (i) =>
          `<g class="b" style="animation-delay:${n(-HEAD_START + i * 0.05 - seconds, 2)}s"><circle cy="-4" r="${n(3.4 - i * 0.45, 2)}" fill="#ffe978" opacity="${n(0.42 - i * 0.08, 2)}"/></g>`,
      ).join('')
    : '';
  const visitor =
    bug.length > 0
      ? `${trail}<g class="b"><svg x="${-BUG / 2}" y="-39" width="${BUG}" height="${BUG}"><image class="w" width="${BUG * 3}" height="${BUG}" href="${webp(night ? 'firefly.webp' : 'butterfly.webp')}"/></svg></g>\n`
      : '';
  // 창(안쪽 svg)에 바로 걸면 창 밖의 컷까지 보이므로, 창을 감싼 g에 건다
  const box = `x="${-cellWidth / 2}" y="${-cellHeight / 2}" width="${cellWidth}" height="${cellHeight}"`;
  const dim = night
    ? `<filter id="n" filterUnits="userSpaceOnUse" ${box} color-interpolation-filters="sRGB"><feComponentTransfer>${DIM}</feComponentTransfer></filter>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-labelledby="t">
<title id="t">git-baack: ${breedName(breed)}, ${TITLE[state]} (${time})</title>
<style>
.x{transform:translate(${REST_AT}px,${n(STAND)}px)}.c{transform:${cut(rest)}}.s{transform:${shadow(REST_AT, 0)}}.b{transform:translate(-100px,-100px)}.t{transform:translate(${n(REST_AT + sayX)}px,${n(sayY)}px)}
.x,.r,.c,.s,.b,.w,.q,.t{animation:x ${n(seconds, 2)}s ${-HEAD_START}s step-end infinite}.r{animation-name:r}.c{animation-name:c}.s{animation-name:s}.b{animation-name:b}.w{animation-name:w}.q{animation-name:q}.t{animation-name:t}
${css.join('\n')}
@media (prefers-reduced-motion:reduce){.x,.r,.c,.s,.b,.w,.q,.t{animation:none}}
</style>
<defs><clipPath id="o"><rect width="${WIDTH}" height="${HEIGHT}" rx="16"/></clipPath>${dim}${wardrobe}</defs>
<g clip-path="url(#o)">
<image width="${WIDTH}" height="${HEIGHT}" href="${webp(`background/${background}_${time}.webp`)}"/>
<g class="s"><ellipse rx="56" ry="5" fill="${night ? '#0c1a14' : '#2d4a1e'}" opacity=".28"/></g>
<g class="x"><g class="r"${night ? ' filter="url(#n)"' : ''}><g class="q"><svg ${box}><g class="c">${strip}${worn}</g></svg></g></g></g>
${visitor}<image class="t" x="${n(-tailX)}" y="${-tailY}" width="${sayWidth}" height="${sayHeight}" href="${webp(`bubble/${state}.webp`)}"/>
</g>
</svg>
`;
}
