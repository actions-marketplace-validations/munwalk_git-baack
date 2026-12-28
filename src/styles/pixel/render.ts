// 도트 양 SVG 만들기. 행동은 양이 아니라 배경이 정한다. 그림과 움직임은 scripts/pixel.py가 만든다
import { type Breed, breedName } from '../../flock.ts';

export const BACKGROUNDS = ['field', 'ranch', 'hill', 'pond'] as const;
export type Background = (typeof BACKGROUNDS)[number];

/** 몇 컷, x, 땅에서 뜬 높이, 그림, 왼쪽을 보는지, 그림자가 있는지, 연못의 물 */
export type Cut = [count: number, x: number, up: number, pose: string, left: 0 | 1, shadow: 0 | 1, water: string];

export interface Moves {
  /** 한 컷의 ms */
  tick: number;
  cell: [width: number, height: number];
  /** 그림에서 칸 사이의 빈틈 */
  gap: number;
  poses: string[];
  water: { box: [x: number, y: number, width: number, height: number]; cuts: string[] };
  /** 서 있는 양의 등이 오는 줄 */
  ground: Record<Background, number>;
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
const GRASS_DARK = { day: '#69984f', night: '#203829' };

/** 앞 컷과 같은 값은 빼고 적는다 */
function keyframes(name: string, cuts: readonly Cut[], total: number, transform: (cut: Cut) => string): string {
  let now = 0;
  let last = '';
  let body = '';
  for (const cut of cuts) {
    const value = transform(cut);
    if (value !== last) body += `${Number(((now / total) * 100).toFixed(3))}%{transform:${value}}`;
    last = value;
    now += cut[0];
  }
  return `@keyframes ${name}{${body}}`;
}

export function render({ breed, background, night }: Scene, assets: Assets): string {
  const { tick, cell, gap, poses, water, ground, scenes } = assets.moves;
  const [cellWidth, cellHeight] = cell;
  const [waterX, waterY, waterWidth, waterHeight] = water.box;
  const back = ground[background];
  const cuts = scenes[background];
  const time = night ? 'night' : 'day';
  const png = (path: string) => `data:image/png;base64,${assets.image(`${path}.png`)}`;

  const total = cuts.reduce((sum, [count]) => sum + count, 0);
  const seconds = (total * tick) / 1000;
  const place = (x: number, y: number, left: 0 | 1) =>
    left ? `translate(${x + cellWidth}px,${y}px) scale(-1,1)` : `translate(${x}px,${y}px)`;
  const pose = (name: string) => `translateX(${-poses.indexOf(name) * (cellWidth + gap)}px)`;
  const rest: Cut = [1, REST_AT, 0, 'stand', 0, 1, 'none'];

  // 애니메이션 이름은 클래스 이름과 같다
  const parts: Record<string, (cut: Cut) => string> = {
    x: ([, x, up, , left]) => place(x, back - CELL_ABOVE - up, left),
    c: ([, , , name]) => pose(name),
    // 땅에 있으면 몸 모양 그림자, 뛰어오르면 발밑의 납작한 그림자
    s: ([, x, up, , left, shadow]) => (shadow && up === 0 ? place(x - 1, back - CELL_ABOVE + 1, left) : AWAY),
    o: ([, x, up, , , shadow]) => (shadow && up > 0 ? `translate(${x + 2}px,${back + FEET}px)` : AWAY),
  };
  const hasWater = cuts.some((cut) => cut[6] !== 'none');
  if (hasWater) parts.w = (cut) => `translateX(${-water.cuts.indexOf(cut[6]) * (waterWidth + gap)}px)`;
  const names = Object.keys(parts);
  const all = names.map((name) => `.${name}`).join();

  const strip = (path: string, count: number, width: number, height: number) =>
    `<image width="${count * (width + gap)}" height="${height}" href="${png(path)}"/>`;
  const sheet = (path: string) =>
    `<svg width="${cellWidth}" height="${cellHeight}"><g class="c">${strip(path, poses.length, cellWidth, cellHeight)}</g></svg>`;
  const pond = hasWater
    ? `<svg x="${waterX}" y="${waterY}" width="${waterWidth}" height="${waterHeight}"><g class="w">${strip(`water/${breed.wool}_${time}`, water.cuts.length, waterWidth, waterHeight)}</g></svg>\n`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH * SCALE}" height="${HEIGHT * SCALE}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-labelledby="t">
<title id="t">git-baack: ${breedName(breed)} (${time})</title>
<style>
image{image-rendering:pixelated}
${names.map((name) => `.${name}{transform:${parts[name]!(rest)};animation-name:${name}}`).join('')}
${all}{animation-duration:${seconds}s;animation-delay:${-HEAD_START}s;animation-timing-function:step-end;animation-iteration-count:infinite}
${names.map((name) => keyframes(name, cuts, total, parts[name]!)).join('\n')}
@media (prefers-reduced-motion:reduce){${all}{animation:none}}
</style>
<defs><clipPath id="r"><rect width="${WIDTH}" height="${HEIGHT}" rx="2.3"/></clipPath></defs>
<g clip-path="url(#r)">
<image width="${WIDTH}" height="${HEIGHT}" href="${png(`background/${background}_${time}`)}"/>
<g class="s">${sheet(`sheep/${breed.shape}_shadow_${time}`)}</g>
<rect class="o" width="12" height="2" fill="${GRASS_DARK[time]}" shape-rendering="crispEdges"/>
<g class="x">${sheet(`sheep/${breed.shape}_${breed.wool}`)}</g>
${pond}</g>
</svg>
`;
}
