// SVG 만들기 (SPEC 4). 같은 입력이면 글자 하나까지 같은 SVG가 나온다
import type { Font, PathCommand } from 'opentype.js';
import type { Meadow } from '../../meadow.ts';
import type { Clothing, State } from '../../sheep.ts';
import { airOf } from './air.ts';

export const COLORS = ['green', 'mustard', 'navy', 'pink', 'purple', 'sky', 'rainbow'] as const;
export type Color = (typeof COLORS)[number];

export interface TagSpot {
  x: number;
  y: number;
  scaleX: number;
  skew?: number;
  rotate?: number;
}

export interface Assets {
  font: Font;
  tagSpots: Record<State, TagSpot | null>;
  /** assets/classic 폴더 기준 경로의 webp를 base64로 */
  image(path: string): string;
}

export interface Scene {
  meadow: Meadow;
  state: State;
  clothes: readonly Clothing[];
  color: Color;
  name: string;
  night: boolean;
}

const WIDTH = 840;
const HEIGHT = 303;
const SHEEP = { x: 250, y: 5, size: 360 };
const INK = '#4A2A1C';

export const SAY: Record<State, string> = {
  fluffy: 'Freshly committed!',
  shorn: 'Fresh cut!',
  dusty: "Where'd ewe go?",
  dirty: 'I need a commit...',
  sulky: 'Git baa-ck to work!',
};

const TITLE: Record<State, string> = {
  fluffy: 'a fluffy sheep',
  shorn: 'a freshly shorn sheep',
  dusty: 'a dusty sheep',
  dirty: 'a dirty sheep',
  sulky: 'a sulky sheep',
};

const round = (n: number) => Number(n.toFixed(2));

const LINE_MAX = 12;
const NAME_MAX = LINE_MAX * 2;
const segmenter = new Intl.Segmenter('ko', { granularity: 'grapheme' });

/** 이름을 이름표에 적을 한 줄이나 두 줄로 나눈다 (SPEC 4-4) */
export function nameLines(name: string): string[] {
  let chars = [...segmenter.segment(name)].map((s) => s.segment);
  if (chars.length > NAME_MAX) chars = [...chars.slice(0, NAME_MAX - 3), '.', '.', '.'];
  if (chars.length <= LINE_MAX) return [chars.join('')];

  const middle = chars.length / 2;
  let cut = Math.ceil(middle);
  let nearest = Infinity;
  chars.forEach((char, i) => {
    const front = i + 1;
    const fits = front <= LINE_MAX && chars.length - front <= LINE_MAX;
    const distance = Math.abs(front - middle);
    if (char === '-' && fits && distance < nearest) {
      cut = front;
      nearest = distance;
    }
  });
  return [chars.slice(0, cut).join(''), chars.slice(cut).join('')];
}

/** 가장 긴 줄이 이름표 폭에 들어가는 글자 크기 */
export function nameFontSize(font: Font, lines: string[]): number {
  const longest = Math.max(...lines.map((line) => font.getAdvanceWidth(line, 1000)));
  const largest = SHEEP.size * (lines.length === 1 ? 0.07 : 0.036);
  return Math.min(largest, ((SHEEP.size * 0.165) / longest) * 1000);
}

/**
 * path의 d를 짧게 적는다. 손글씨 폰트라 점이 많아서 그대로 적으면 SVG가 200KB를 넘는다.
 * 소수 둘째 자리로 반올림한 자리를 앞 점과의 차이로 적으므로 오차가 쌓이지 않는다
 */
function pathData(commands: PathCommand[]): string {
  let d = '';
  let previous = '';
  let [x, y] = [0, 0]; // 지금 자리, 1/100 단위
  let [startX, startY] = [0, 0];
  for (const c of commands) {
    if (c.type === 'Z') {
      d += 'z';
      previous = 'z';
      [x, y] = [startX, startY];
      continue;
    }
    const steps: number[] = [];
    let end: [number, number] = [x, y];
    for (const [px, py] of [[c.x1, c.y1], [c.x2, c.y2], [c.x, c.y]]) {
      if (px === undefined || py === undefined) continue;
      end = [Math.round(px * 100), Math.round(py * 100)];
      steps.push(end[0] - x, end[1] - y);
    }
    const letter = c.type.toLowerCase();
    if (letter !== 'm' && steps.every((n) => n === 0)) continue;
    const numbers = steps.map((n) => String(n / 100).replace(/^(-?)0\./, '$1.'));
    if (letter !== previous) d += letter;
    else if (!numbers[0]?.startsWith('-')) d += ' ';
    d += numbers.reduce((all, n) => all + (n.startsWith('-') ? n : ` ${n}`));
    previous = letter === 'm' ? '' : letter;
    [x, y] = end;
    if (letter === 'm') [startX, startY] = end;
  }
  return d;
}

/** 줄 상자의 가운데에서 글자 밑선까지의 거리 */
function baseline(font: Font, size: number): number {
  return ((font.ascender + font.descender) / 2 / font.unitsPerEm) * size;
}

/**
 * 이름표에서 턱에 가려지지 않은 높이. 이름표 자리에서 위아래로 잰 거리다.
 * 꼬질 양은 고개를 숙여서 위쪽이 많이 가려진다
 */
export const TAG_ROOM: Record<State, { top: number; bottom: number }> = {
  fluffy: { top: -13.2, bottom: 12.6 },
  dusty: { top: -11.2, bottom: 12.6 },
  dirty: { top: -4.6, bottom: 11.6 },
  shorn: { top: -8.2, bottom: 13 },
  sulky: { top: 0, bottom: 0 },
};

function drawLines(font: Font, lines: string[], size: number, shift: number): PathCommand[] {
  return lines.flatMap((line, i) => {
    const x = -font.getAdvanceWidth(line, size) / 2;
    const y = baseline(font, size) + (i - (lines.length - 1) / 2) * size * 0.95 + shift;
    return font.getPath(line, x, y, size).commands;
  });
}

export function inkHeight(commands: PathCommand[]): { top: number; bottom: number } {
  let [top, bottom] = [Infinity, -Infinity];
  for (const { y } of commands) {
    if (y === undefined) continue;
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  return { top, bottom };
}

/** 이름 글자. 보이는 높이를 넘칠 때만 옮기고, 그래도 안 들어가면 줄인다 */
export function nameLetters(name: string, state: State, font: Font): PathCommand[] {
  const lines = nameLines(name);
  const room = TAG_ROOM[state];
  let size = nameFontSize(font, lines);
  let ink = inkHeight(drawLines(font, lines, size, 0));
  if (ink.top === Infinity) return []; // 빈칸뿐인 이름
  const scale = (room.bottom - room.top) / (ink.bottom - ink.top);
  if (scale < 1) {
    size *= scale;
    ink = { top: ink.top * scale, bottom: ink.bottom * scale };
  }
  const shift = Math.max(0, room.top - ink.top) + Math.min(0, room.bottom - ink.bottom);
  return drawLines(font, lines, size, shift);
}

function nameTag(name: string, state: State, spot: TagSpot | null, font: Font): string {
  if (!spot || name === '') return '';
  const letters = nameLetters(name, state, font);
  const x = round(SHEEP.x + (SHEEP.size * spot.x) / 100);
  const y = round(SHEEP.y + (SHEEP.size * spot.y) / 100);
  const lean = spot.rotate ? `rotate(${spot.rotate})` : `skewY(${spot.skew ?? 0})`;
  return `<path transform="translate(${x} ${y}) ${lean} scale(${spot.scaleX} 1)" fill="${INK}" d="${pathData(letters)}"/>\n`;
}

const BUBBLE = { top: 92, bottom: 138, radius: 23, padding: 18, fontSize: 26, tail: 15 };
/** 얼굴 쪽 끝. 글이 길면 반대쪽으로 늘어난다 */
const BUBBLE_LEFT_OF_FACE = 299.5;
const BUBBLE_RIGHT_OF_FACE = 565.5;

/** 말풍선 몸통의 왼쪽과 오른쪽 끝. 삐졌을 때만 얼굴 오른쪽에 둔다 */
export function bubbleSpan(state: State, font: Font): { left: number; right: number } {
  const width = font.getAdvanceWidth(SAY[state], BUBBLE.fontSize) + BUBBLE.padding * 2;
  return state === 'sulky'
    ? { left: BUBBLE_RIGHT_OF_FACE, right: round(BUBBLE_RIGHT_OF_FACE + width) }
    : { left: round(BUBBLE_LEFT_OF_FACE - width), right: BUBBLE_LEFT_OF_FACE };
}

function bubble(state: State, font: Font): string {
  const { top, bottom, radius: r, padding, fontSize, tail } = BUBBLE;
  const { left, right } = bubbleSpan(state, font);
  const onRight = state === 'sulky';
  const [a, b] = [round(left + r), round(right - r)];
  const arc = `A${r} ${r} 0 0 1`;
  const shape = onRight
    ? `M${a} ${top}H${b}${arc} ${b} ${bottom}H${a}${arc} ${left + 1} 126L${left - tail} 117.5L${left + 1} 108${arc} ${a} ${top}Z`
    : `M${a} ${top}H${b}${arc} ${right - 1} 108L${right + tail} 117.5L${right - 1} 126${arc} ${b} ${bottom}H${a}${arc} ${a} ${top}Z`;
  const y = (top + bottom) / 2 + baseline(font, fontSize);
  const words = pathData(font.getPath(SAY[state], left + padding, y, fontSize).commands);
  return `<path fill="#fff" d="${shape}"/>\n<path fill="${INK}" d="${words}"/>`;
}

const DIM = ['R', 'G', 'B'].map((c) => `<feFunc${c} type="linear" slope=".82"/>`).join('');

export function render(scene: Scene, assets: Assets): string {
  const { meadow, state, clothes, color, name, night } = scene;
  const { x, y, size } = SHEEP;
  const box = `x="${x}" y="${y}" width="${size}" height="${size}"`;
  const time = night ? 'night' : 'day';
  const webp = (path: string) => `data:image/webp;base64,${assets.image(path)}`;

  const air = airOf(meadow, night, state, clothes.includes('hat'), webp);

  // 겹치는 순서: 양말 → 모자
  const worn = (['socks', 'hat'] as const)
    .filter((c) => clothes.includes(c))
    .map((c) => `<image ${box} href="${webp(`items/${state}/${c}_${color}.webp`)}"/>\n`)
    .join('');
  const dim = night
    ? `<filter id="n" filterUnits="userSpaceOnUse" ${box} color-interpolation-filters="sRGB"><feComponentTransfer>${DIM}</feComponentTransfer></filter>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-labelledby="t">
<title id="t">git-baack: ${TITLE[state]} (${time})</title>
<style>
.sheep{animation:look 6s step-end infinite}
@keyframes look{0%,43%,49%,79%,85%{transform:translateX(0)}40%,46%{transform:translateX(-512px)}76%,82%{transform:translateX(-1024px)}}
@media (prefers-reduced-motion:reduce){.sheep{animation:none}}
${air.css}
</style>
<defs><clipPath id="r"><rect width="${WIDTH}" height="${HEIGHT}" rx="16"/></clipPath>${dim}${air.defs}</defs>
<g clip-path="url(#r)">
<image width="${WIDTH}" height="${HEIGHT}" preserveAspectRatio="none" href="${webp(`meadow/${meadow === 'cloud' ? 'green' : meadow}_${time}.webp`)}"/>
${air.back}<g${night ? ' filter="url(#n)"' : ''}>
<svg ${box} viewBox="0 0 512 512"><image class="sheep" width="1536" height="512" href="${webp(`sheep/idle_${state}.webp`)}"/></svg>
${nameTag(name, state, assets.tagSpots[state], assets.font)}${worn}</g>
${air.front}${bubble(state, assets.font)}
</g>
</svg>
`;
}
