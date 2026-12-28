/** 씨앗이 같으면 늘 같은 순서로 나오는 0–1의 수. 같은 입력이면 같은 SVG가 나와야 해서 Math.random은 쓰지 않는다 */
export function randomFrom(seed: number): (low: number, high: number) => number {
  let state = seed;
  return (low, high) => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return low + (((t ^ (t >>> 14)) >>> 0) / 2 ** 32) * (high - low);
  };
}

/** 소수 자리를 줄여 짧게 적는다 */
export const short = (n: number, digits = 1) => String(Number(n.toFixed(digits)));
