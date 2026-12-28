// 잔디밭 SVG 만들기. 기여한 날의 풀을 도트 양이 뜯는다. 그림은 scripts/grass.py와 scripts/pixel.py가 만든다
import { type Breed, breedName } from '../flock.ts';
import type { Clothing, ContributionDay, State } from '../sheep.ts';
import type { Color } from '../styles/classic/render.ts';
import type { Prop, SheepFrame } from './arrive.ts';
import type { Assets } from './assets.ts';
import { type Actor, play } from './play.ts';

export interface Scene {
  days: ContributionDay[];
  today: string;
  /** 올해 만난 양을 만난 순서대로 */
  flock: readonly Breed[];
  state: State;
  color: Color;
  night: boolean;
}

const SCALE = 4.6;
const AWAY = 'translate(-99px,0)';
const HERE = 'translate(0,0)';
/** UFO의 빛은 자라는 동안 이만큼씩 길어진다 */
const BEAM_STEPS = 5;

const n = (value: number) => String(Number(value.toFixed(3)));
type Mark = [at: number, transform: string];

export function render(scene: Scene, assets: Assets): string {
  const { days, today, flock, state, color, night } = scene;
  const { layout, colors } = assets;
  const { width, height, pitch, left, top, gap } = layout;
  const [cellWidth, cellHeight] = layout.cell;
  const sulky = state === 'sulky';
  const poses = sulky ? assets.sulkyPoses : assets.poses;
  const time = night ? 'night' : 'day';
  const show = play(days, today, flock, sulky, layout);
  const ink = layout.ink[time];
  const png = (path: string) => `data:image/png;base64,${assets.image(`${path}.png`)}`;

  const css: string[] = [];
  /** 컷마다 뚝뚝 바뀌는 애니메이션. 움직임을 줄이면 마지막 모습으로 멈춘다 */
  const animate = (marks: Mark[]): string => {
    let last = '';
    let body = '';
    for (const [at, transform] of marks) {
      if (transform !== last) body += `${n((at / show.total) * 100)}%{transform:${transform}}`;
      last = transform;
    }
    if (marks.every(([, transform]) => transform === last)) return `transform="${last.replaceAll('px', '')}"`;
    const name = `a${css.length}`;
    css.push(`@keyframes ${name}{${body}}`);
    return `class="a" style="animation-name:${name};transform:${last}"`;
  };

  const box = (x: number, y: number, w: number, h: number, fill: string) => `<path fill="${fill}" d="M${x} ${y}h${w}v${h}h${-w}z"/>`;
  const defs = new Map<string, string>();
  const TIPS = [[1, 3], [0, 2, 4], [0, 1, 3, 4]];
  defs.set('stub', box(0, 0, 5, 5, ink.stub) + [[1, 1], [3, 2], [0, 3], [2, 4], [4, 4]].map(([x, y]) => box(x!, y!, 1, 1, ink.stub2)).join(''));
  TIPS.forEach((tips, i) => {
    const tall = i === 2 ? [1, 3].map((x) => box(x, -2, 1, 1, ink.grass[i]!)).join('') : '';
    const blades = tips.map((x) => box(x, -1, 1, 1, ink.grass[i]!)).join('');
    defs.set(`g${i + 1}`, box(0, 0, 5, 5, ink.grass[i]!) + blades + tall + box(1, 1, 1, 2, ink.light[i]!) + box(3, 2, 1, 2, ink.light[i]!));
  });
  const stubs = show.stubs.map(([week, day]) => `<use href="#stub" x="${left + week * pitch}" y="${top + day * pitch}"/>`).join('');
  const grass = [...show.grass]
    .sort((a, b) => a.day - b.day || a.week - b.week || a.bites - b.bites)
    .map(({ week, day, bites, until }) => {
      const [x, y] = [left + week * pitch, top + day * pitch];
      return `<g ${animate([[0, HERE], [until, 'translate(-300px,0)']])}><use href="#g${bites}" x="${x}" y="${y}"/></g>`;
    })
    .join('');

  /** 옆으로 이어 붙인 그림. 한 번만 넣고 여러 번 쓴다 */
  const sheet = (id: string, path: string, cuts: number, cellW: number, sheetHeight: number) => {
    if (!defs.has(id)) defs.set(id, `<image width="${cuts * (cellW + gap)}" height="${sheetHeight}" href="${png(path)}"/>`);
    return `<use href="#${id}"/>`;
  };

  const cutOf = (pose: string) => {
    const cut = poses.indexOf(pose);
    if (cut < 0) throw new Error(`grass: no picture for ${pose}.`);
    return cut;
  };
  const place = ([at, x, y, , , flip]: SheepFrame): Mark => [
    at,
    flip ? `translate(${x + cellWidth}px,${y}px) scale(-1,1)` : `translate(${x}px,${y}px)`,
  ];
  const drawSheep = ({ breed, frames, worn }: Actor): string => {
    // 늦게 오는 양은 올 때까지 밖에 있다
    const wait: Mark[] = frames[0]![0] > 0 ? [[0, AWAY]] : [];
    const body = `${breed.shape}_${breed.wool}`;
    const picture = sulky
      ? sheet(`${body}s`, `pixel/sheep/${body}/sulky`, poses.length, cellWidth, cellHeight)
      : `<g ${animate(frames.map(([at, , , , size]) => [at, `translate(0,${-size * (cellHeight + gap)}px)`]))}>${sheet(body, `grass/sheep/${body}/fluffy`, poses.length, cellWidth, 3 * (cellHeight + gap))}</g>`;
    const clothes = (['socks', 'hat'] satisfies Clothing[])
      .map((item) => {
        const when = worn[item];
        if (!when) return '';
        const [from, to] = when;
        const marks: Mark[] = [...(from > 0 ? [[0, AWAY] as Mark] : []), [from, HERE], ...(to < Infinity ? [[to, 'translate(-999px,0)'] as Mark] : [])];
        const file = `${breed.shape}_${sulky ? 'sulky' : 'fluffy'}_${item}`;
        const row = colors.indexOf(color) * (cellHeight + gap);
        const image = sheet(file, `pixel/clothes/${file}`, poses.length, cellWidth, (colors.length + 2) * (cellHeight + gap));
        return `<g ${animate(marks.map(([at, t]) => [at, t === AWAY ? 'translate(-999px,0)' : t]))}><g transform="translate(0 ${-row})">${image}</g></g>`;
      })
      .join('');
    const cut = animate(frames.map(([at, , , pose]) => [at, `translate(${-cutOf(pose) * (cellWidth + gap)}px,0)`]));
    return `<g ${animate([...wait, ...frames.map(place)])}><svg width="${cellWidth}" height="${cellHeight}"><g ${cut}>${picture}${clothes}</g></svg></g>\n`;
  };

  const drawProp = ({ name, frames, long = 0 }: Prop): string => {
    const marks = frames[0]![0] > 0 ? [[0, null, 0, 0] as Prop['frames'][number], ...frames] : frames;
    if (name === 'beam') {
      const grow = marks.map(([at, x, y, cut]): Mark => [at, x === null ? AWAY : `translate(${x}px,${y}px) scale(1,${n(cut / BEAM_STEPS)})`]);
      const foot = n(4 + long * 0.17);
      return `<path ${animate(grow)} fill="#fff4aa" opacity=".5" d="M-4 0H4L${foot} ${long}H-${foot}z"/>\n`;
    }
    const [w, h, cuts] = layout.props[name];
    const image = sheet(name, `grass/props/${name}_${time}`, cuts, w, h);
    const at = animate(marks.map(([when, x, y]) => [when, x === null ? AWAY : `translate(${x}px,${y}px)`]));
    const cut = animate(marks.map(([when, , , i]) => [when, `translate(${-i * (w + gap)}px,0)`]));
    return `<g ${at}><svg width="${w}" height="${h}"><g ${cut}>${image}</g></svg></g>\n`;
  };

  const behind = show.props.filter((p) => !p.front).map(drawProp).join('');
  const sheep = show.actors.map(drawSheep).join('');
  const front = [...show.props.filter((p) => p.front), ...show.balls].map(drawProp).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(width * SCALE)}" height="${Math.round(height * SCALE)}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="t" shape-rendering="crispEdges">
<title id="t">git-baack: ${breedName(flock.at(-1)!)} ${sulky ? 'sulking' : 'grazing'} on the contribution graph (${time})</title>
<style>
image{image-rendering:pixelated}
.a{animation:${n(show.total / 1000)}s step-end infinite}
${css.join('\n')}
@media (prefers-reduced-motion:reduce){.a{animation:none}}
</style>
<defs><clipPath id="r"><rect width="${width}" height="${height}" rx="3.5"/></clipPath>${[...defs].map(([id, body]) => `<g id="${id}">${body}</g>`).join('')}</defs>
<g clip-path="url(#r)">
<image width="${width}" height="${height}" href="${png(`grass/background_${time}`)}"/>
${stubs}${grass}
${behind}${sheep}${front}</g>
</svg>
`;
}
