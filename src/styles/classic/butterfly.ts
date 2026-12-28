// 여름 낮의 나비. ewe-did-it의 나비를 미리 날려 보고 지나간 자리를 CSS로 받아 적는다
import type { State } from '../../sheep.ts';
import { randomFrom, short } from './random.ts';

interface Spot {
  x: number;
  y: number;
}

/** 나비가 앉는 자리. 그림 안의 [모자를 썼을 때, 안 썼을 때] */
export const PERCH: Record<State, readonly [Spot, Spot]> = {
  fluffy: [{ x: 411, y: 39 }, { x: 408, y: 89 }],
  dusty: [{ x: 410, y: 41 }, { x: 410, y: 89 }],
  dirty: [{ x: 394, y: 45 }, { x: 392, y: 95 }],
  shorn: [{ x: 395, y: 61 }, { x: 397, y: 96 }],
  sulky: [{ x: 521, y: 89 }, { x: 516, y: 125 }],
};

const CELL = 64; // 날개 그림 한 컷의 크기
const SIZE = 40; // 그리는 크기
const SIT = 6; // 앉아 있는 시간(초)
const WING_ANGLES = [-18, 2, 22, 42, 60, 76, 88]; // 날개를 내린 것부터 접은 것까지
const FRAME = 1 / 60;
const EVERY = 18; // 자리는 이만큼의 프레임마다 하나씩 적는다

interface Moment extends Spot {
  time: number;
  lean: number;
  face: number;
  cell: number;
  sitting: boolean;
}

const cellOf = (wing: number) =>
  WING_ANGLES.reduce((best, angle, i) => (Math.abs(angle - wing) < Math.abs(WING_ANGLES[best]! - wing) ? i : best), 0);

/** from에서 들어와 spots를 차례로 들른다. perch에서는 앉았다가 다시 난다. 숫자는 ewe-did-it의 falling.js와 같다 */
export function flight(seed: number, from: Spot, spots: readonly Spot[], perch?: Spot): Moment[] {
  const between = randomFrom(seed);
  const moments: Moment[] = [];
  let { x, y } = from;
  let [vx, vy] = [0, 0];
  let [beat, drift, wing] = [0, 2, 40];
  let face = from.x < 0 ? 1 : -1;
  let [glide, flapping, sit] = [0, 1.2, 0];
  let next = 0;
  let time = 0;
  while (next < spots.length && time < 90) {
    const to = spots[next]!;
    const landing = to === perch;
    const [dx, dy] = [to.x - x, to.y - y];
    const far = Math.hypot(dx, dy) || 1;
    if (sit === 0 && landing && far < 4) sit = SIT;
    if (sit === 0 && !landing && far < 28) {
      next++;
      continue;
    }
    time += FRAME;
    drift += FRAME;
    const sitting = sit > 0;
    if (sitting) {
      sit = Math.max(0, sit - FRAME);
      x += dx * FRAME * 12;
      y += dy * FRAME * 12;
      [vx, vy] = [0, 0];
      // 날개를 접고 있다가 천천히 한 번씩 폈다 접는다
      const breath = Math.sin(drift * 1.5);
      const rest = breath > 0.2 ? 84 - 52 * ((breath - 0.2) / 0.8) : 84;
      wing += (rest - wing) * FRAME * 7;
      if (sit === 0) {
        next++;
        vy = -70;
        glide = 0;
      }
    } else {
      // 곧장 가지 않고 흔들리며 간다. 앉을 때는 점점 느려지고 덜 흔들린다
      const near = landing ? Math.min(1, far / 90) : 1;
      const speed = 14 + 34 * near;
      const sway = near * 46;
      const wantX = (dx / far) * speed + Math.sin(drift * 1.9) * sway * 0.6 + Math.sin(drift * 4.3 + 1) * sway * 0.5;
      const wantY = (dy / far) * speed + Math.sin(drift * 2.7 + 2) * sway * 0.6 + Math.sin(drift * 5.9) * sway * 0.45;
      vx += (wantX - vx) * FRAME * 4;
      vy += (wantY - vy) * FRAME * 5;
      // 몇 번 팔락이고 잠깐 미끄러진다
      glide -= FRAME;
      if (glide < -flapping && near === 1) {
        glide = between(0.18, 0.42);
        flapping = between(0.7, 2.2);
      }
      if (glide > 0) {
        wing += (24 - wing) * FRAME * 14;
        vy += 34 * FRAME;
      } else {
        beat += FRAME * (40 + 7 * Math.sin(drift * 3.1));
        wing = 33 + 51 * Math.sin(beat);
      }
      x += vx * FRAME;
      y += vy * FRAME;
      if (Math.abs(vx) > 7) face += (Math.sign(vx) - face) * FRAME * 9;
    }
    const lean = sitting ? 0 : Math.max(-26, Math.min(23, (vy / 130) * 57));
    moments.push({ time, x, y, lean, face, cell: cellOf(wing), sitting });
  }
  return moments;
}

/** 날 때의 날갯짓. 몇 번 팔락이고 잠깐 미끄러지기를 되풀이한다 */
export function flapCss(): string {
  const steps: [seconds: number, cell: number][] = [];
  for (const [beats, glide] of [[7, 0.34], [4, 0.24]] as const) {
    for (let i = 0; i < beats; i++) for (const cell of [3, 5, 6, 6, 5, 3, 1, 0, 0, 1]) steps.push([0.0157, cell]);
    steps.push([glide, 2]);
  }
  const length = steps.reduce((all, [seconds]) => all + seconds, 0);
  let at = 0;
  const frames = steps.map(([seconds, cell]) => {
    const frame = `${short((at / length) * 100, 2)}%{transform:translateX(${-CELL * cell}px)}`;
    at += seconds;
    return frame;
  });
  return `.wing{animation:flap ${short(length, 2)}s step-end infinite}@keyframes flap{${frames.join('')}}`;
}

interface Drawn {
  css: string;
  defs: string;
  /** 풀밭에 비친 그림자. 양 뒤에 그린다 */
  shadow: string;
  body: string;
}

function drawFlight(id: string, moments: readonly Moment[], away: number, wings: string): Drawn {
  const last = moments.at(-1)!;
  const total = last.time + away; // 나갔다가 이만큼 뒤에 다시 온다
  const percent = (time: number) => `${short((time / total) * 100, 2)}%`;
  const some = moments.filter((moment, i) => i % EVERY === 0 || moment === last);
  const moveTo = ({ x, y }: Spot) => `{transform:translate(${short(x)}px,${short(y)}px)}`;
  const path = some.map((m) => percent(m.time) + moveTo(m)).join('');
  // 돌아설 때 종잇장처럼 사라지지 않게 너비를 남긴다
  const wide = (face: number) => (Math.abs(face) < 0.3 ? 0.3 * (Math.sign(face) || 1) : face);
  const lean = some.map((m) => `${percent(m.time)}{transform:scaleX(${short(wide(m.face), 2)}) rotate(${short(m.lean, 0)}deg)}`).join('');
  const every = `${short(total)}s linear infinite`;
  let css =
    `.fly${id}{animation:fly${id} ${every}}.face${id}{animation:face${id} ${every}}` +
    `@keyframes fly${id}{0%${moveTo(moments[0]!)}${path}to${moveTo(last)}}@keyframes face${id}{${lean}}`;

  const sitting = moments.filter((m) => m.sitting);
  const sits = sitting.length > 0;
  if (sits) {
    // 앉은 동안에는 천천히 여닫는 날개로 바꿔 보여준다
    const [down, up] = [percent(sitting[0]!.time), percent(sitting.at(-1)!.time)];
    const rest = sitting
      .filter((m, i) => m.cell !== sitting[i - 1]?.cell)
      .map((m) => `${percent(m.time)}{transform:translateX(${-CELL * m.cell}px)}`)
      .join('');
    const step = `${short(total)}s step-end infinite`;
    css +=
      `.rest{animation:rest ${step}}.sit{animation:sit ${step}}.up{animation:up ${step}}@keyframes rest{${rest}}` +
      `@keyframes sit{0%{opacity:0}${down}{opacity:1}${up}{opacity:0}}@keyframes up{0%{opacity:1}${down}{opacity:0}${up}{opacity:1}}`;
  }
  // 몸의 발끝(47%, 54%)이 자리에 온다
  const box = `x="${short(-SIZE * 0.47)}" y="${short(-SIZE * 0.54)}" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${CELL} ${CELL}"`;
  const cut = (when: string, how: string) => `<svg${when} ${box}><use class="${how}" href="#w${id}"/></svg>`;
  const body = sits ? cut(' class="up"', 'wing') + cut(' class="sit"', 'rest') : cut('', 'wing');
  return {
    css,
    defs: `<image id="w${id}" width="${CELL * WING_ANGLES.length}" height="${CELL}" href="${wings}"/>`,
    shadow: `<g class="fly${id}"><ellipse${sits ? ' class="up"' : ''} cx="7" cy="40" rx="8" ry="2.6" fill="#283c14" fill-opacity=".13"/></g>`,
    body: `<g class="fly${id}"><g class="face${id}">${body}</g></g>`,
  };
}

/** 노란 나비는 양 머리에 앉았다 가고, 하늘색 나비는 풀밭을 돌아다닌다 */
export function butterflies(state: State, hat: boolean, wings: { yellow: string; sky: string }): Drawn[] {
  const perch = PERCH[state][hat ? 0 : 1];
  const yellow = flight(
    21,
    { x: -30, y: 150 },
    [{ x: 130, y: 190 }, { x: 230, y: 70 }, perch, { x: 560, y: 120 }, { x: 690, y: 210 }, { x: 640, y: 110 }, { x: 890, y: 150 }],
    perch,
  );
  const sky = flight(5, { x: 870, y: 120 }, [
    { x: 740, y: 200 }, { x: 610, y: 90 }, { x: 660, y: 230 }, { x: 790, y: 130 }, { x: 560, y: 240 },
    { x: 300, y: 255 }, { x: 140, y: 170 }, { x: 60, y: 230 }, { x: -50, y: 150 },
  ]);
  return [drawFlight('y', yellow, 6, wings.yellow), drawFlight('s', sky, 5, wings.sky)];
}
