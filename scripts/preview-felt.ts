// npm run preview:felt: 펠트 양 그림을 preview/felt.html 한 페이지로 만든다
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BACKGROUNDS } from '../src/background.ts';
import { ODDS, SHAPES, WOOLS, breedName } from '../src/flock.ts';
import { CLOTHES, STATES } from '../src/sheep.ts';
import { COLORS } from '../src/styles/classic/render.ts';
import { loadAssets } from '../src/styles/felt/assets.ts';
import { COMMON, type Scene, render } from '../src/styles/felt/render.ts';

const root = join(import.meta.dirname, '..');
const out = join(root, 'preview');
const assets = loadAssets(join(root, 'assets'));
mkdirSync(join(out, 'felt'), { recursive: true });

const BACKGROUND = { field: '들판', ranch: '목장', hill: '언덕', pond: '연못가' };
const DOES = { graze: '풀 뜯기', run: '뛰어다니기', jump: '점프하기' };

let count = 0;
function card(label: string, over: Partial<Scene> & Pick<Scene, 'breed'>): string {
  const scene: Scene = { background: 'field', common: 'graze', night: false, state: 'fluffy', clothes: [], color: 'navy', ...over };
  const file = `felt/${String(++count).padStart(2, '0')}.svg`;
  writeFileSync(join(out, file), render(scene, assets));
  return `<figure><img src="${file}" alt=""><figcaption>${label}</figcaption></figure>`;
}

const flock = [false, true].map((night) => {
  const cards = SHAPES.flatMap((shape, i) =>
    WOOLS.map((wool, j) => {
      const background = BACKGROUNDS[(i + j) % 4]!;
      const common = COMMON[(i + j) % 3]!;
      const breed = { shape, wool };
      return card(`${breedName(breed)} ${ODDS[shape][wool]}%: ${BACKGROUND[background]}, ${DOES[common]}`, { breed, background, common, night });
    }),
  );
  return `<h2>15마리, ${night ? '밤' : '낮'}</h2><div>${cards.join('\n')}</div>`;
});

const STATE = { fluffy: '뽀송', dusty: '먼지', dirty: '꼬질', shorn: '털 깎음', sulky: '삐짐' };
const states = STATES.map((state, i) => {
  const cards = SHAPES.flatMap((shape, j) =>
    [false, true].map((night) => {
      const breed = { shape, wool: WOOLS[(i + j * 2) % 5]! };
      const color = COLORS[(i * 3 + j) % 7]!;
      return card(`${breedName(breed)}, ${DOES[COMMON[(i + j) % 3]!]}, 옷 ${color}`, {
        breed, state, night, color, clothes: CLOTHES, background: BACKGROUNDS[(i + j) % 4]!, common: COMMON[(i + j) % 3]!,
      });
    }),
  );
  return `<h2>${STATE[state]}</h2><div>${cards.join('\n')}</div>`;
});

const page = join(out, 'felt.html');
writeFileSync(
  page,
  `<!doctype html>
<html lang="ko">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>펠트 양 미리보기</title>
<style>
body{margin:0 auto;max-width:1400px;padding:24px;font:15px/1.5 system-ui,sans-serif;color:#1f2328;background:#fff}
div{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))}
figure{margin:0}
img{display:block;width:100%}
figcaption{margin-top:6px}
</style>
<h1>펠트 양 미리보기</h1>
${flock.join('\n')}
${states.join('\n')}
</html>
`,
);
console.log(`그림 ${count}개: ${page}`);
