// 도트 양 SVG 만들기. 행동은 양이 아니라 배경이 정하고, 삐지면 어디서든 돌아앉는다. 그림과 움직임은 scripts/pixel.py가 만든다
import { type Breed, type Shape, breedName } from '../../flock.ts';
import type { Clothing, State } from '../../sheep.ts';
import type { Color } from '../classic/render.ts';

export const BACKGROUNDS = ['field', 'ranch', 'hill', 'pond'] as const;
export type Background = (typeof BACKGROUNDS)[number];

/** 몇 컷, x, 땅에서 뜬 높이, 그림, 왼쪽을 보는지, 그림자가 있는지, 연못의 물, 말하는지 */
export type Cut = [count: number, x: number, up: number, pose: string, left: 0 | 1, shadow: 0 | 1, water: string, talk: 0 | 1];

export interface Moves {
  /** 한 컷의 ms */
  tick: number;
  cell: [width: number, height: number];
  /** 그림에서 칸 사이의 빈틈 */
  gap: number;
  poses: string[];
  sulky_poses: string[];
  /** 옷 그림에 위에서부터 놓인 색. 그 아래 두 줄은 낮과 밤 그림자다 */
  colors: string[];
  /** 맨머리와 모자의 맨 윗줄 */
  tops: Record<Shape, Record<State, [bare: number, hat: number]>>;
  /** 말풍선 그림의 너비 */
  bubble: Record<State, number>;
  water: { box: [x: number, y: number, width: number, height: number]; cuts: string[] };
  /** 서 있는 양의 등이 오는 줄 */
  ground: Record<Background, number>;
  sulk: Cut[];
  scenes: Record<Background, Cut[]>;
}

export interface Assets {
  moves: Moves;
  /** assets/pixel 폴더 기준 경로의 png를 base64로 */
  image(path: string): string;
}

export interface Scene {
  breed: Breed;
  background: Background;
  night: boolean;
  state: State;
  clothes: readonly Clothing[];
  color: Color;
}

/** 그림은 120x44칸이고 한 칸을 7픽셀로 키운다 */
const WIDTH = 120;
const HEIGHT = 44;
const SCALE = 7;
/** 서 있는 양의 등에서 칸 위까지, 발까지 */
const CELL_ABOVE = 7;
const FEET = 9;
/** 움직이지 않을 때 서 있는 자리 */
const REST_AT = 52;
/** 빈 들판부터 보이지 않게 조금 걸어온 때부터 시작한다 */
const HEAD_START = 2.7;
const AWAY = 'translate(-99px,0)';
/** 말풍선의 한 칸. 양의 도트는 7픽셀, 말풍선은 4픽셀이다 */
const SAY = 4 / SCALE;
const SAY_HEIGHT = 9;
const SAY_MARGIN = 2;
/** 파리 두 마리가 양을 따라 돈다. 23컷이면 처음 자리로 온다 */
const FLY_CUTS = 23;
const FLY = { day: '#222', night: '#c9c9b8' };
/** 뒤집히면 모자와 양말이 겹쳐서 모자를 위에 그린다 */
const WEAR_ORDER = ['socks', 'hat'] as const;
const TITLE: Record<State, string> = {
  fluffy: 'fluffy',
  dusty: 'a little dusty',
  dirty: 'dirty',
  shorn: 'freshly shorn',
  sulky: 'sulking',
};
const GRASS_DARK = { day: '#69984f', night: '#203829' };

const n = (value: number) => String(Number(value.toFixed(3)));

function flyAt(fly: number, cut: number): string {
  const turn = (2 * Math.PI * cut) / FLY_CUTS;
  const x = 7 + fly * 2 + 6 * Math.cos(2 * turn + fly * 2);
  const y = 4 + 2.4 * Math.sin(3 * turn + fly * 4);
  return `translate(${Math.round(x)}px,${Math.round(y)}px)`;
}

/** 앞 컷과 같은 값은 빼고 적는다 */
function keyframes(name: string, cuts: readonly Cut[], total: number, transform: (cut: Cut) => string): string {
  let now = 0;
  let last = '';
  let body = '';
  for (const cut of cuts) {
    const value = transform(cut);
    if (value !== last) body += `${n((now / total) * 100)}%{transform:${value}}`;
    last = value;
    now += cut[0];
  }
  return `@keyframes ${name}{${body}}`;
}

export function render({ breed, background, night, state, clothes, color }: Scene, assets: Assets): string {
  const { tick, cell, gap, water, ground, colors, tops, bubble } = assets.moves;
  const sulky = state === 'sulky';
  const poses = sulky ? assets.moves.sulky_poses : assets.moves.poses;
  const [cellWidth, cellHeight] = cell;
  const [waterX, waterY, waterWidth, waterHeight] = water.box;
  const back = ground[background];
  const cuts = sulky ? assets.moves.sulk : assets.moves.scenes[background];
  const time = night ? 'night' : 'day';
  const png = (path: string) => `data:image/png;base64,${assets.image(`${path}.png`)}`;

  const total = cuts.reduce((sum, [count]) => sum + count, 0);
  const seconds = (total * tick) / 1000;
  const place = (x: number, y: number, left: 0 | 1) =>
    left ? `translate(${x + cellWidth}px,${y}px) scale(-1,1)` : `translate(${x}px,${y}px)`;
  const pose = (name: string) => `translateX(${-poses.indexOf(name) * (cellWidth + gap)}px)`;
  const rest: Cut = [1, REST_AT, 0, sulky ? 'rear' : 'stand', 0, 1, 'none', 1];

  // 말풍선은 머리 위에 뜨고, 화면 끝에서는 꼬리만 머리를 따라간다. 자리는 말풍선의 칸으로 센다
  const wide = bubble[state];
  const head = back - CELL_ABOVE + tops[breed.shape][state][clothes.length > 0 ? 1 : 0] - 1;
  const sayY = Math.max(1, Math.round(head / SAY) - SAY_HEIGHT - 2);
  const say = ([, x, , , left]: Cut) => {
    const tail = Math.round((x + (sulky ? 8 : left ? 3 : 13)) / SAY);
    const last = Math.floor(WIDTH / SAY) - SAY_MARGIN - wide;
    const box = Math.max(SAY_MARGIN, Math.min(last, tail - (wide >> 1)));
    return { box, tail: Math.max(box + 3, Math.min(box + wide - 5, tail)) };
  };
  const sayAt = (x: number, y: number) => `translate(${n(x * SAY)}px,${n(y * SAY)}px)`;
  const flies = state === 'dirty' || sulky;

  // 애니메이션 이름은 클래스 이름과 같다
  const parts: Record<string, (cut: Cut) => string> = {
    x: ([, x, up, , left]) => place(x, back - CELL_ABOVE - up, left),
    c: ([, , , name]) => pose(name),
    // 땅에 있으면 몸 모양 그림자, 뛰어오르면 발밑의 납작한 그림자
    s: ([, x, up, , left, shadow]) => (shadow && up === 0 ? place(x - 1, back - CELL_ABOVE + 1, left) : AWAY),
    o: ([, x, up, , , shadow]) => (shadow && up > 0 ? `translate(${x + 2}px,${back + FEET}px)` : AWAY),
    b: (cut) => (cut[7] ? sayAt(say(cut).box, sayY) : AWAY),
    t: (cut) => (cut[7] ? sayAt(say(cut).tail - 1, sayY + SAY_HEIGHT) : AWAY),
  };
  if (flies) parts.f = ([, x, up]) => `translate(${x}px,${back - CELL_ABOVE - up}px)`;
  const hasWater = cuts.some((cut) => cut[6] !== 'none');
  if (hasWater) parts.w = (cut) => `translateX(${-water.cuts.indexOf(cut[6]) * (waterWidth + gap)}px)`;
  const names = Object.keys(parts);
  const all = names.map((name) => `.${name}`).join();

  const strip = (path: string, count: number, width: number, height: number) =>
    `<image width="${count * (width + gap)}" height="${height}" href="${png(path)}"/>`;
  // 옷 그림은 한 장에 색마다 한 줄씩 있어서, 고른 색의 줄이 창에 오도록 올린다
  const wears = state === 'dusty' || state === 'dirty' ? 'fluffy' : state;
  const lines = colors.length + 2;
  const worn = WEAR_ORDER.filter((item) => clothes.includes(item));
  const wardrobe = worn
    .map((item) => strip(`clothes/${breed.shape}_${wears}_${item}`, poses.length, cellWidth, lines * (cellHeight + gap)))
    .map((image, i) => image.replace('<image', `<image id="k${i}"`))
    .join('');
  const wear = (line: number) => worn.map((_, i) => `<use href="#k${i}" y="${-line * (cellHeight + gap)}"/>`).join('');
  const sheet = (path: string, line: number) =>
    `<svg width="${cellWidth}" height="${cellHeight}"><g class="c">${strip(path, poses.length, cellWidth, cellHeight)}${wear(line)}</g></svg>`;
  const pond = hasWater
    ? `<svg x="${waterX}" y="${waterY}" width="${waterWidth}" height="${waterHeight}"><g class="w">${strip(`water/${breed.wool}_${time}`, water.cuts.length, waterWidth, waterHeight)}</g></svg>\n`
    : '';

  const swarm = flies
    ? `<g class="f">${[0, 1].map((i) => `<rect class="f${i}" width="1" height="1" fill="${FLY[time]}" shape-rendering="crispEdges"/>`).join('')}</g>\n`
    : '';
  const swarmCss = flies
    ? [0, 1]
        .map((i) => {
          const steps = Array.from({ length: FLY_CUTS }, (_, cut) => `${n((cut / FLY_CUTS) * 100)}%{transform:${flyAt(i, cut)}}`);
          return `.f${i}{transform:${flyAt(i, 0)};animation:f${i} ${n((FLY_CUTS * tick) / 1000)}s step-end infinite}@keyframes f${i}{${steps.join('')}}\n`;
        })
        .join('')
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH * SCALE}" height="${HEIGHT * SCALE}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-labelledby="t">
<title id="t">git-baack: ${breedName(breed)}, ${TITLE[state]} (${time})</title>
<style>
image{image-rendering:pixelated}
${names.map((name) => `.${name}{transform:${parts[name]!(rest)};animation-name:${name}}`).join('')}
${all}{animation-duration:${seconds}s;animation-delay:${-HEAD_START}s;animation-timing-function:step-end;animation-iteration-count:infinite}
${names.map((name) => keyframes(name, cuts, total, parts[name]!)).join('\n')}
${swarmCss}@media (prefers-reduced-motion:reduce){${all}${flies ? ',.f0,.f1' : ''}{animation:none}}
</style>
<defs><clipPath id="r"><rect width="${WIDTH}" height="${HEIGHT}" rx="2.3"/></clipPath>${wardrobe}</defs>
<g clip-path="url(#r)">
<image width="${WIDTH}" height="${HEIGHT}" href="${png(`background/${background}_${time}`)}"/>
<g class="s">${sheet(`sheep/${breed.shape}_shadow/${state}_${time}`, colors.length + (night ? 1 : 0))}</g>
<rect class="o" width="12" height="2" fill="${GRASS_DARK[time]}" shape-rendering="crispEdges"/>
<g class="x">${sheet(`sheep/${breed.shape}_${breed.wool}/${state}`, colors.indexOf(color))}</g>
${pond}${swarm}<g class="b"><image width="${n(wide * SAY)}" height="${n(SAY_HEIGHT * SAY)}" href="${png(`bubble/${state}`)}"/></g>
<g class="t"><path transform="scale(${n(SAY)})" d="M0 0h3v1h-1v1h-1v-1h-1z" fill="#fff" shape-rendering="crispEdges"/></g>
</g>
</svg>
`;
}
