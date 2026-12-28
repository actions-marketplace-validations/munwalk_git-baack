// 들판에 날리는 것과 구름. ewe-did-it의 모양과 색을 그대로 쓰고, 개수와 속도는 이 그림 크기에 맞췄다
import { type Meadow, seasonOf } from '../../meadow.ts';
import type { State } from '../../sheep.ts';
import { butterflies, flapCss } from './butterfly.ts';
import { randomFrom, short } from './random.ts';

const WIDTH = 840;
const HEIGHT = 303;
/** 크기가 이보다 크면 양 앞에, 작으면 양 뒤에 날린다 */
const NEAR = 0.95;

export interface Air {
  css: string;
  defs: string;
  /** 들판 바로 위, 양보다 뒤 */
  back: string;
  /** 양보다 앞, 말풍선보다 뒤 */
  front: string;
}

const PETALS = ['#f9c4d2', '#fbdde5', '#f4a9bf'];
const LEAVES: Partial<Record<Meadow, string[]>> = {
  colorful: ['#d9553a', '#e8923a', '#efc04a'],
  maple: ['#c8433a', '#de6a45', '#b5383a'],
  ginkgo: ['#f3cf4f', '#e9b93a', '#f8df80'],
  brown: ['#b9683c', '#d39550', '#9a5238'],
};

const NONE: Air = { css: '', defs: '', back: '', front: '' };

/** 처음부터 여기저기 떠 있게 at초 지난 것처럼 시작한다 */
const move = (name: string, seconds: number, at: number, how = 'linear infinite') =>
  `style="animation:${name} ${short(seconds)}s ${how} ${short(-at)}s"`;
const BACK_AND_FORTH = 'ease-in-out infinite alternate';

/** 0부터 1까지 고르게 흩어진 자리 */
const spread = (i: number, first: number) => (i * 0.618 + first) % 1;

function layers() {
  const all = { back: '', front: '' };
  const put = (size: number, shape: string) => {
    all[size > NEAR ? 'front' : 'back'] += shape;
  };
  return { all, put };
}

type Between = (low: number, high: number) => number;
const sizeOf = (i: number, between: Between, smallest: number, biggest = 1.25) =>
  i % 2 ? between(NEAR + 0.01, biggest) : between(smallest, NEAR);

/** 꽃잎, 낙엽, 눈 */
function falling(kind: 'petal' | 'leaf' | 'snow', colors: readonly string[]): Air {
  const between = randomFrom(7);
  const { all, put } = layers();
  const snow = kind === 'snow';
  const { count, seconds, wind, sway, spin } = {
    petal: { count: 15, seconds: 13, wind: 10, sway: 13, spin: 0.7 },
    leaf: { count: 13, seconds: 11, wind: 10, sway: 13, spin: 0.9 },
    snow: { count: 30, seconds: 15, wind: 3, sway: 4.7, spin: 0 },
  }[kind];
  for (let i = 0; i < count; i++) {
    const size = sizeOf(i, between, 0.6);
    const pace = between(0.5, 1.4);
    const time = seconds / size;
    const x = spread(i, 0.05) * (WIDTH + 60) - 60;
    const at = between(0, time);
    let shape = '<use href="#b"/>';
    if (!snow) {
      shape = `<use href="#b" ${move('flip', 1.2 / pace, between(0, 3), BACK_AND_FORTH)}/>`;
      shape = `<g ${move('turn', (Math.PI * 2) / (spin * pace), between(0, 9))}>${shape}</g>`;
    }
    const half = Math.PI / pace;
    const swaying = move('sway', half, between(0, half * 2), BACK_AND_FORTH).replace('"', `"--s:${short(sway / pace)}px;`);
    const down = move('fall', time, at).replace('"', `"--d:${short(wind * size * time)}px;`);
    const fill = snow ? '' : ` fill="${colors[i % colors.length]}"`;
    put(size, `<g transform="translate(${short(x)})"${fill}><g ${down}><g ${swaying}><g transform="scale(${short(size, 2)})">${shape}</g></g></g></g>`);
  }
  const css =
    '@keyframes fall{0%{transform:translate(0,-15px);opacity:0}8%,90%{opacity:1}to{transform:translate(var(--d),312px);opacity:0}}' +
    '@keyframes sway{from{transform:translateX(calc(var(--s)*-1))}to{transform:translateX(var(--s))}}' +
    (snow ? '' : '@keyframes turn{to{transform:rotate(360deg)}}@keyframes flip{from{transform:scaleY(1)}to{transform:scaleY(.45)}}');
  const defs = {
    petal: '<path id="b" d="M0 5C-6 1-4.5-5-1.2-5L0-3.6L1.2-5C4.5-5 6 1 0 5"/>',
    leaf: '<g id="b"><path d="M0-7.5C5.5-3 4.5 4 0 6.5C-4.5 4-5.5-3 0-7.5"/><path d="M0-5V9" fill="none" stroke="#5a2a18" stroke-opacity=".4" stroke-width=".8"/></g>',
    snow: '<g id="b"><circle r="2.9" fill="#6f8fb0" opacity=".22"/><circle r="2.3" fill="#fff"/></g>',
  }[kind];
  return { css, defs, ...all };
}

/** 여름밤의 반딧불이 */
function fireflies(): Air {
  const between = randomFrom(7);
  const { all, put } = layers();
  for (let i = 0; i < 18; i++) {
    const size = sizeOf(i, between, 0.7);
    const [x, y] = [spread(i, 0.03) * WIDTH - 22, between(0.36, 0.86) * HEIGHT];
    const across = move('across', between(7, 11), between(0, 20), BACK_AND_FORTH);
    const down = move('down', between(9, 13), between(0, 20), BACK_AND_FORTH);
    const glow = move('glow', between(2.6, 4.6), between(0, 5), 'ease-in-out infinite');
    put(size, `<g transform="translate(${short(x)} ${short(y)})"><g ${across}><g ${down}><g ${glow}><use href="#b" transform="scale(${short(size, 2)})"/></g></g></g></g>`);
  }
  return {
    css: '@keyframes across{to{transform:translateX(44px)}}@keyframes down{to{transform:translateY(34px)}}@keyframes glow{0%,50%,to{opacity:.12}25%{opacity:1}}',
    defs: '<radialGradient id="h"><stop stop-color="#fffabe"/><stop offset=".22" stop-color="#f0f078" stop-opacity=".75"/><stop offset="1" stop-color="#d7eb5a" stop-opacity="0"/></radialGradient><circle id="b" r="11" fill="url(#h)"/>',
    ...all,
  };
}

/** 여름 낮의 민들레 씨와 나비 두 마리 */
function summerDay(state: State, hat: boolean, webp: (path: string) => string): Air {
  const between = randomFrom(7);
  const { all, put } = layers();
  const count = 9;
  for (let i = 0; i < count; i++) {
    const size = sizeOf(i, between, 0.7, 1.2);
    const time = 72 / size;
    const y = between(0.4, 0.95) * HEIGHT;
    const go = move('go', time, ((i + 0.5) / count) * time).replace('"', `"--d:${short(-between(30, 90))}px;`);
    const bob = move('bob', between(3.5, 6), between(0, 8), BACK_AND_FORTH);
    put(size, `<g transform="translate(0 ${short(y)})"><g ${go}><g ${bob}><use href="#b" transform="scale(${short(size * 1.15, 2)})"/></g></g></g>`);
  }
  const tuft = [-3, -2, -1, 0, 1, 2, 3]
    .map((i) => `M0 0L${short(Math.sin(i * 0.38) * 5.6)} ${short(-Math.cos(i * 0.38) * 5.6)}`)
    .join('');
  const flying = butterflies(state, hat, { yellow: webp('fx/butterfly_yellow.webp'), sky: webp('fx/butterfly_sky.webp') });
  const join = (part: (one: (typeof flying)[number]) => string) => flying.map(part).join('');
  return {
    css:
      '@keyframes go{0%{transform:translate(-20px,0);opacity:0}6%,94%{opacity:.9}to{transform:translate(860px,var(--d));opacity:0}}' +
      '@keyframes bob{from{transform:translate(-5px,-7px) rotate(3deg)}to{transform:translate(5px,7px) rotate(37deg)}}' +
      flapCss() +
      join((one) => one.css),
    defs: `<g id="b" fill="none" stroke-width=".75"><path d="${tuft}" stroke="#fff"/><path d="M0 0V6.5" stroke="#a98f62"/></g>${join((one) => one.defs)}`,
    back: all.back + join((one) => one.shadow),
    front: all.front + join((one) => one.body),
  };
}

const PAST = 80; // 구름이 화면 밖에서 나타나고 사라지는 거리
const CLOUDS = [
  { image: 1, width: 70, x: 50, y: -1, seconds: 260 },
  { image: 2, width: 54, x: 205, y: 1, seconds: 320 },
  { image: 1, width: 38, x: 330, y: 3, seconds: 380 },
  { image: 1, width: 66, x: 480, y: -2, seconds: 260 },
  { image: 2, width: 50, x: 610, y: 0, seconds: 320 },
  { image: 1, width: 40, x: 745, y: 2, seconds: 380 },
];

/** 하늘을 천천히 지나가는 구름. 나무 꼭대기에 닿지 않게 위쪽에만 둔다. 움직임을 줄이면 제자리에 떠 있다 */
function clouds(night: boolean, webp: (path: string) => string): Pick<Air, 'css' | 'defs' | 'back'> {
  const drifting = CLOUDS.map(({ image, width, x, y, seconds }) => {
    const at = short((-seconds * (x + PAST)) / (WIDTH + PAST));
    return `<g class="cloud" style="--x:${x}px;animation-duration:${seconds}s;animation-delay:${at}s"><use href="#c${image}" transform="translate(0 ${y}) scale(${width / 100})"/></g>`;
  });
  return {
    css:
      `.cloud{animation:drift linear infinite}@keyframes drift{from{transform:translateX(-${PAST}px)}to{transform:translateX(${WIDTH}px)}}` +
      '@media (prefers-reduced-motion:reduce){.cloud{animation:none;transform:translateX(var(--x))}}',
    defs: [1, 2].map((n) => `<image id="c${n}" width="100" height="53" href="${webp(`fx/cloud${n}.webp`)}"/>`).join(''),
    back: `<g${night ? ' opacity=".16"' : ''}>${drifting.join('')}</g>`,
  };
}

/** 그 들판의 하늘과 바람. webp는 assets/classic 기준 경로를 그림 주소로 바꾼다 */
export function airOf(meadow: Meadow, night: boolean, state: State, hat: boolean, webp: (path: string) => string): Air {
  const season = seasonOf(meadow);
  const air = {
    spring: () => falling('petal', PETALS),
    summer: () => (night ? fireflies() : summerDay(state, hat, webp)),
    autumn: () => falling('leaf', LEAVES[meadow] ?? PETALS),
    winter: () => falling('snow', []),
  }[season]();
  const dim = night && season !== 'summer' ? ' opacity=".72"' : '';
  const group = (shapes: string) => `<g class="air"${dim}>${shapes}</g>\n`;
  const sky = meadow === 'cloud' ? clouds(night, webp) : NONE;
  return {
    css: `${sky.css}${air.css}@media (prefers-reduced-motion:reduce){.air{display:none}}`,
    defs: sky.defs + air.defs,
    back: (sky.back && `${sky.back}\n`) + group(air.back),
    front: group(air.front),
  };
}
