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
  /** 이날부터 뜯는다. 그전의 풀은 이미 뜯겨 있다 */
  since: string;
  /** 만난 양을 만난 순서대로 */
  flock: readonly Breed[];
  state: State;
  color: Color;
  night: boolean;
}

const SCALE = 4.6;
const AWAY = 'translate(-99px,0)';
/** 말풍선의 한 칸은 양의 도트보다 작다 */
const SAY = 0.8;
const SAY_HEIGHT = 9;
/** 파리 두 마리가 돈다. 23컷이면 처음 자리로 온다 */
const FLY_CUTS = 23;
const FLY = { day: '#222', night: '#c9c9b8' };
const HERE = 'translate(0,0)';
/** UFO의 빛은 자라는 동안 이만큼씩 길어진다 */
const BEAM_STEPS = 5;

const n = (value: number) => String(Number(value.toFixed(3)));
type Mark = [at: number, transform: string];

export function render(scene: Scene, assets: Assets): string {
  const { days, today, since, flock, state, color, night } = scene;
  const { layout, colors } = assets;
  const { width, height, pitch, left, top, gap } = layout;
  const [cellWidth, cellHeight] = layout.cell;
  const sulky = state === 'sulky';
  const poses = sulky ? assets.sulkyPoses : assets.poses;
  const time = night ? 'night' : 'day';
  const show = play(days, today, since, flock, sulky, layout);
  const ink = layout.ink[time];
  const png = (path: string) => `data:image/png;base64,${assets.image(`${path}.png`)}`;

  const css: string[] = [];
  /** 컷마다 뚝뚝 바뀌는 애니메이션. 움직임을 줄이면 마지막 모습으로 멈춘다 */
  const animate = (marks: Mark[], still = marks.at(-1)![1]): string => {
    let last = '';
    let body = '';
    for (const [at, transform] of marks) {
      if (transform !== last) body += `${n((at / show.total) * 100)}%{transform:${transform}}`;
      last = transform;
    }
    if (marks.every(([, transform]) => transform === last)) return `transform="${last.replaceAll('px', '')}"`;
    const name = `a${css.length}`;
    css.push(`@keyframes ${name}{${body}}`);
    return `class="a" style="animation-name:${name};transform:${still}"`;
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
  // 쉬면 언덕의 양까지 같이 더러워져서 언제 봐도 쉰 게 보인다
  const look = state === 'dusty' || state === 'dirty' ? state : 'fluffy';
  const flies = state === 'dirty' || sulky;
  const swarm = flies
    ? [0, 1].map((i) => `<rect class="f${i}" width="1" height="1" fill="${FLY[time]}"/>`).join('')
    : '';
  const drawSheep = ({ breed, frames, worn }: Actor): string => {
    // 처음부터 언덕에 있던 양에게는 파리가 없다
    const resting = frames[0]![0] === 0 && frames[0]![1] > 0 && frames[0]![2] < 12;
    // 늦게 오는 양은 올 때까지 밖에 있다
    const wait: Mark[] = frames[0]![0] > 0 ? [[0, AWAY]] : [];
    const body = `${breed.shape}_${breed.wool}`;
    const picture = sulky
      ? sheet(`${body}s`, `pixel/sheep/${body}/sulky`, poses.length, cellWidth, cellHeight)
      : `<g ${animate(frames.map(([at, , , , size]) => [at, `translate(0,${-size * (cellHeight + gap)}px)`]))}>${sheet(body, `grass/sheep/${body}/${look}`, poses.length, cellWidth, 3 * (cellHeight + gap))}</g>`;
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
    return `<g ${animate([...wait, ...frames.map(place)])}><svg width="${cellWidth}" height="${cellHeight}"><g ${cut}>${picture}${clothes}</g></svg>${resting ? '' : swarm}</g>\n`;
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

  /** 머리 위에 떠서 양을 따라다닌다. 화면 끝에서는 꼬리만 머리를 따라간다 */
  const speech = (): string => {
    const wide = assets.bubble[state];
    const spot = ([, x, y, , , flip]: SheepFrame) => {
      // 모자를 쓰면 그만큼 위에 뜬다
      const head = y + (show.actors.at(-1)!.worn.hat ? 0 : 4);
      const tail = Math.round((x + (sulky ? 8 : flip ? 3 : 13)) / SAY);
      const last = Math.floor(width / SAY) - 2 - wide;
      const box = Math.max(2, Math.min(last, tail - (wide >> 1)));
      return { box, tail: Math.max(box + 3, Math.min(box + wide - 5, tail)), y: Math.max(1, Math.round(head / SAY) - SAY_HEIGHT - 2) };
    };
    const put = (x: number, y: number) => `translate(${n(x * SAY)}px,${n(y * SAY)}px)`;
    const boxes: Mark[] = [[0, AWAY]];
    const tails: Mark[] = [[0, AWAY]];
    for (const { actor: { frames }, from, to } of show.talks) {
      const start = frames.findLast(([when]) => when <= from) ?? frames[0]!;
      for (const frame of [start, ...frames.filter(([when]) => when > from && when < to)]) {
        const { box, tail, y } = spot(frame);
        boxes.push([Math.max(from, frame[0]), put(box, y)]);
        tails.push([Math.max(from, frame[0]), put(tail - 1, y + SAY_HEIGHT)]);
      }
      boxes.push([to, AWAY]);
      tails.push([to, AWAY]);
    }
    const still = spot(show.actors.at(-1)!.frames.at(-1)!);
    return (
      `<g ${animate(boxes, put(still.box, still.y))}><image width="${n(wide * SAY)}" height="${n(SAY_HEIGHT * SAY)}" href="${png(`pixel/bubble/${state}`)}"/></g>` +
      `<g ${animate(tails, put(still.tail - 1, still.y + SAY_HEIGHT))}><path transform="scale(${SAY})" d="M0 0h3v1h-1v1h-1v-1h-1z" fill="#fff"/></g>\n`
    );
  };

  const behind = show.props.filter((p) => !p.front).map(drawProp).join('');
  const sheep = show.actors.map(drawSheep).join('');
  const front = [...show.props.filter((p) => p.front), ...show.balls].map(drawProp).join('') + speech();
  const flyAt = (fly: number, cut: number) => {
    const turn = (2 * Math.PI * cut) / FLY_CUTS;
    return `translate(${Math.round(7 + fly * 2 + 6 * Math.cos(2 * turn + fly * 2))}px,${Math.round(4 + 2.4 * Math.sin(3 * turn + fly * 4))}px)`;
  };
  const swarmCss = flies
    ? [0, 1].map((i) => `.f${i}{transform:${flyAt(i, 0)};animation:f${i} 3.45s step-end infinite}@keyframes f${i}{${Array.from({ length: FLY_CUTS }, (_, cut) => `${n((cut / FLY_CUTS) * 100)}%{transform:${flyAt(i, cut)}}`).join('')}}`).join('\n')
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(width * SCALE)}" height="${Math.round(height * SCALE)}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="t" shape-rendering="crispEdges">
<title id="t">git-baack: ${breedName(flock.at(-1)!)} ${sulky ? 'sulking' : 'grazing'} on the contribution graph (${time})</title>
<style>
image{image-rendering:pixelated}
.a{animation:${n(show.total / 1000)}s step-end infinite}
${css.join('\n')}
${swarmCss}
@media (prefers-reduced-motion:reduce){.a,.f0,.f1{animation:none}}
</style>
<defs><clipPath id="r"><rect width="${width}" height="${height}" rx="3.5"/></clipPath>${[...defs].map(([id, body]) => `<g id="${id}">${body}</g>`).join('')}</defs>
<g clip-path="url(#r)">
<image width="${width}" height="${height}" href="${png(`grass/background_${time}`)}"/>
${stubs}${grass}
${behind}${sheep}${front}</g>
</svg>
`;
}
