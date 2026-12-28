// 새 양이 오는 다섯 가지 방법. 모양마다 다르고, 귀한 양은 택배나 UFO로 온다
import { type Breed, ODDS, type Shape } from '../flock.ts';

export type Kind = 'wool' | 'roll' | 'chute' | 'crate' | 'ufo';

/** 언제, 어디에, 어떤 자세로, 털이 자란 정도(0–2), 왼쪽을 보는지 */
export type SheepFrame = [at: number, x: number, y: number, pose: string, size: number, left: 0 | 1];

export type PropName = 'ball' | 'blob' | 'fluff' | 'ufo' | 'beam' | 'crate' | 'puff' | 'chute' | 'shade';

/** 양과 함께 나오는 물건. 자리가 null이면 안 보인다 */
export interface Prop {
  name: PropName;
  /** 양보다 앞에 그리는지 */
  front: boolean;
  frames: [at: number, x: number | null, y: number, cut: number][];
  /** UFO의 빛이 땅에 닿는 길이 */
  long?: number;
}

export interface Arrival {
  sheep: SheepFrame[];
  props: Prop[];
  /** 다 왔을 때의 시각과 자리 */
  end: number;
  x: number;
}

const BY_SHAPE: Record<Shape, Kind> = { lump: 'wool', loaf: 'roll', noodle: 'chute' };

export function kindOf({ shape, wool }: Breed): Kind {
  const odds = ODDS[shape][wool];
  if (odds <= 1) return 'ufo';
  return odds <= 3 ? 'crate' : BY_SHAPE[shape];
}

/** 한 컷의 ms와, 방법마다 걸리는 컷 */
const TICK = 60;
const LENGTH: Record<Kind, number> = { wool: 68, roll: 76, chute: 78, crate: 84, ufo: 78 };

const mix = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
const ease = (t: number) => t * t * (3 - 2 * t);
/** 그림자 그림은 컷마다 두 칸씩 넓어진다 */
const shadeCut = (width: number) => Math.min(7, width >> 1);

/** [이 컷까지, 자세]를 차례로 본다 */
function poseAt(cut: number, list: [until: number, pose: string][]): string {
  return list.find(([until]) => cut < until)?.[1] ?? 'stand';
}

/** at에 시작해서 (x, y)에 내린다 */
export function arrive(kind: Kind, at: number, x: number, y: number, slots: [number, number][]): Arrival {
  const props = new Map<string, Prop>();
  const sheep: SheepFrame[] = [];
  const length = LENGTH[kind];
  let u = 0;
  /** 이번 컷에 물건을 놓는다. 안 놓은 컷에는 사라진다 */
  const put = (name: PropName, px: number, py: number, cut = 0, front = false, id = `${name}${front}`) => {
    let prop = props.get(id);
    if (!prop) props.set(id, (prop = { name, front, frames: [] }));
    if (name === 'beam') prop.long = y + 17 - py;
    prop.frames.push([u, Math.round(px), Math.round(py), cut]);
  };
  const stand = (pose: string, px = x, py = y) => sheep.push([at + u * TICK, Math.round(px), Math.round(py), pose, 1, 0]);

  const draw: Record<Kind, () => void> = {
    wool() {
      if (u < 16) {
        slots.forEach(([sx, sy], i) => {
          const t = ease(mix(0, 1, (u - i * 1.5) / 11));
          put('ball', mix(sx, x + 5, t), mix(sy, y + 11, t) - 12.8 * t * (1 - t), 0, true, `ball${i}`);
        });
      } else if (u < 44) {
        const shake = (u >= 28 && u < 36) || (u >= 39 && u < 44) ? [0, 1, 0, -1][(u >> 1) % 4]! : 0;
        put('blob', x - 1 + shake, y - 2, Math.min(9, u - 16));
      } else {
        if (u < 53) put('fluff', x - 4, y - 2, u - 44, true);
        stand(poseAt(u, [[47, 'lie'], [50, 'lie_blink'], [55, 'lie'], [60, 'stand'], [62, 'blink']]));
      }
    },
    roll() {
      if (u < 42) {
        const t = u / 42;
        const [px, py] = [mix(x + 54, x, t), mix(-7, y, t ** 1.25)];
        put('shade', px + 1, Math.round(py) + 17, 4);
        stand(`ball${(u >> 1) % 8}`, px, py);
      } else {
        stand(poseAt(u, [
          [48, 'back'], [50, 'back_kick'], [52, 'back'], [54, 'back_kick'], [57, 'back_blink'], [62, 'back'],
          [66, 'lie'], [70, 'stand'], [72, 'blink'],
        ]));
      }
    },
    chute() {
      const t = Math.min(1, u / 52);
      const [px, py] = [x + Math.round(4 * Math.sin(u / 8) * (1 - t)), Math.round(mix(-18, y, t))];
      if (u < 52) {
        put('shade', x + 1, y + 17, shadeCut(4 + Math.floor(u / 6)));
        put('chute', px - 8, py - 13);
        stand(u % 30 < 10 ? 'look' : 'stand', px, py);
      } else {
        const f = u - 52;
        if (f < 9) put('chute', x - 8, y - 13, 1 + f);
        else if (f < 17) put('chute', x - 8, y - 13, 1 + f, true);
        stand(poseAt(f, [[5, 'stand'], [9, 'blink'], [17, 'lie'], [19, 'lie_blink']]));
      }
    },
    crate() {
      const shake = (u >= 22 && u < 28) || (u >= 33 && u < 41) ? ((u >> 1) % 2 ? 1 : -1) : 0;
      if (u < 11) put('shade', x + 1, y + 17, shadeCut(6 + u));
      else if (u < 17) put('puff', x - 10, y + 16, u - 11);
      const cut = u < 43 ? 0 : u < 74 ? 1 : u - 73;
      if (cut < 7) put('crate', x - 6 + shake, mix(-16, y + 4, (u / 11) ** 2), cut, u < 62);
      if (u >= 62) stand(u < 72 ? `walk${u % 4}` : 'stand', x + Math.min(20, (u - 62) * 2), mix(y - 9, y, (u - 62) / 5));
      else if (u >= 43) stand(poseAt(u, [[51, 'stand'], [53, 'blink'], [57, 'stand'], [62, 'look']]), x, mix(y, y - 9, (u - 43) / 6));
    },
    ufo() {
      const gone = Math.max(0, u - 60) / 14;
      const hover = (u >> 2) % 4 >= 2 ? 1 : 0;
      if (u >= 20 && u < 56) put('beam', x + 8, 9, Math.min(5, u - 19, 56 - u));
      if (gone <= 1.3) put('ufo', mix(x + 70, x - 1, ease(Math.min(1, u / 16))) - 70 * gone * gone, 3 + hover - 12 * gone * gone, Math.floor(u / 3) % 2, true);
      if (u >= 26 && u < 52) {
        put('shade', x + 1, y + 17, 6);
        stand(`walk${(u >> 1) % 4}`, x, mix(6, y, (u - 26) / 26));
      } else if (u >= 52) stand(poseAt(u, [[60, 'stand'], [64, 'blink'], [70, 'stand'], [76, 'look']]));
    },
  };
  for (; u < length; u++) draw[kind]();

  // 물건이 사라지는 때를 적는다
  const timed = [...props.values()].map(({ frames, ...prop }) => {
    const out: Prop['frames'] = [];
    frames.forEach(([cut, ...rest], i) => {
      out.push([at + cut * TICK, ...rest]);
      if (frames[i + 1]?.[0] !== cut + 1) out.push([at + (cut + 1) * TICK, null, 0, 0]);
    });
    return { ...prop, frames: out };
  });
  return { sheep, props: timed, end: at + length * TICK, x: x + (kind === 'crate' ? 20 : 0) };
}
