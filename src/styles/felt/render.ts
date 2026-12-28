// 펠트 양 SVG 만들기. 걷기 → 공통행동 → 걷기 → 고유행동 → 걷기를 되풀이한다. 그림과 움직임은 scripts/felt.py가 만든다
import { type Breed, type Shape, breedName } from '../../flock.ts';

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

type Sheet = 'base' | Common | 'own';

export interface Moves {
  cell: [width: number, height: number];
  /** 걸을 때 한 컷에 나아가는 거리 */
  walk: number;
  shapes: Record<
    Shape,
    { sheets: Record<Sheet, string[]>; moves: Record<Common | 'own', Move> & { own_night?: Move } }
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
const WALK_CUTS = 8;
/** 빈 들판부터 보이지 않게 조금 걸어온 때부터 시작한다 */
const HEAD_START = 2.5;
const BUG = 44;
const TRAIL = [4, 3, 2, 1];
const DIM = ['R', 'G', 'B'].map((c) => `<feFunc${c} type="linear" slope=".86"/>`).join('');

/** 날짜마다 공통행동이 돌아가며 나온다 */
export function commonOn(today: string): Common {
  const day = Date.parse(`${today}T00:00:00Z`) / 86_400_000;
  return COMMON[day % COMMON.length]!;
}

/** 걷기와 행동을 이어 붙인다. x와 y는 그림 안의 자리다 */
export function timeline({ breed, common, night }: Scene, { walk, shapes }: Moves): { sheep: Frame[]; bug: FlyFrame[] } {
  const { moves } = shapes[breed.shape];
  const sheep: Frame[] = [];
  const bug: FlyFrame[] = [];
  let x = ENTER;
  let now = 0;
  const add = ([ms, dx, dy, turn, pose, up]: Frame) => {
    sheep.push([ms, x + dx, STAND + dy, turn, pose, up]);
    now += ms;
  };
  const walkTo = (end: number) => {
    for (let i = 0; x < end; i++, x += walk) add([STEP_MS, 0, 0, 0, `walk${i % WALK_CUTS}`, 0]);
  };
  const act = ({ frames, fly, advance }: Move) => {
    if (fly) {
      bug.push([now, -100, -100, 0, 0, 1]);
      for (const [ms, dx, dy, ...rest] of fly) bug.push([ms, x + dx, STAND + dy, ...rest]);
      bug.push([0, -100, -100, 0, 0, 1]);
    }
    frames.forEach(add);
    x += advance;
  };

  walkTo(COMMON_AT);
  act(moves[common]);
  walkTo(OWN_AT[breed.shape]);
  act((night && moves.own_night) || moves.own);
  walkTo(LEAVE);
  return { sheep, bug };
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

export function render(scene: Scene, assets: Assets): string {
  const { breed, background, common, night } = scene;
  const { cell, shapes } = assets.moves;
  const [cellWidth, cellHeight] = cell;
  const time = night ? 'night' : 'day';
  const webp = (path: string) => `data:image/webp;base64,${assets.image(path)}`;

  // 쓰는 그림만 옆으로 이어 붙이고, 보일 컷이 창에 오도록 민다
  const folder = `sheep/${breed.shape}_${breed.wool}${night && breed.wool === 'inky' ? '-night' : ''}`;
  const { sheets } = shapes[breed.shape];
  const cuts = new Map<string, number>();
  let strip = '';
  let width = 0;
  for (const sheet of ['base', common, 'own'] as const) {
    const poses = sheets[sheet];
    if (poses.length === 0) continue;
    poses.forEach((pose, i) => cuts.has(pose) || cuts.set(pose, width + i));
    strip += `<image x="${width * cellWidth}" width="${poses.length * cellWidth}" height="${cellHeight}" href="${webp(`${folder}/${sheet}.webp`)}"/>`;
    width += poses.length;
  }
  const cut = (pose: string) => {
    const at = cuts.get(pose);
    if (at === undefined) throw new Error(`felt: no picture of ${breed.shape} for ${pose}.`);
    return `translateX(${-at * cellWidth}px)`;
  };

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
<title id="t">git-baack: ${breedName(breed)} (${time})</title>
<style>
.x{transform:translate(${REST_AT}px,${n(STAND)}px)}.c{transform:${cut('stand')}}.s{transform:${shadow(REST_AT, 0)}}.b{transform:translate(-100px,-100px)}
.x,.r,.c,.s,.b,.w{animation:x ${n(seconds, 2)}s ${-HEAD_START}s step-end infinite}.r{animation-name:r}.c{animation-name:c}.s{animation-name:s}.b{animation-name:b}.w{animation-name:w}
${css.join('\n')}
@media (prefers-reduced-motion:reduce){.x,.r,.c,.s,.b,.w{animation:none}}
</style>
<defs><clipPath id="o"><rect width="${WIDTH}" height="${HEIGHT}" rx="16"/></clipPath>${dim}</defs>
<g clip-path="url(#o)">
<image width="${WIDTH}" height="${HEIGHT}" href="${webp(`background/${background}_${time}.webp`)}"/>
<g class="s"><ellipse rx="56" ry="5" fill="${night ? '#0c1a14' : '#2d4a1e'}" opacity=".28"/></g>
<g class="x"><g class="r"${night ? ' filter="url(#n)"' : ''}><svg ${box}><g class="c">${strip}</g></svg></g></g>
${visitor}</g>
</svg>
`;
}
