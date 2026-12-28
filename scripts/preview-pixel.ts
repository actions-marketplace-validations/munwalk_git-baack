// npm run preview:pixel: 도트 양 그림을 preview/pixel.html 한 페이지로 만든다
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FLOCK, ODDS, breedName } from '../src/flock.ts';
import { loadAssets } from '../src/styles/pixel/assets.ts';
import { BACKGROUNDS, type Scene, render } from '../src/styles/pixel/render.ts';

const root = join(import.meta.dirname, '..');
const out = join(root, 'preview');
const assets = loadAssets(join(root, 'assets'));
mkdirSync(join(out, 'pixel'), { recursive: true });

const BACKGROUND = { field: '들판', ranch: '목장', hill: '언덕', pond: '연못가' };

let count = 0;
function card(scene: Scene): string {
  const { breed, background } = scene;
  const file = `pixel/${String(++count).padStart(3, '0')}.svg`;
  writeFileSync(join(out, file), render(scene, assets));
  const label = `${breedName(breed)} ${ODDS[breed.shape][breed.wool]}%: ${BACKGROUND[background]}`;
  return `<figure><img src="${file}" alt="" loading="lazy"><figcaption>${label}</figcaption></figure>`;
}

const flock = [false, true].map((night) => {
  const cards = FLOCK.flatMap((breed) => BACKGROUNDS.map((background) => card({ breed, background, night })));
  return `<h2>15마리, ${night ? '밤' : '낮'}</h2><div>${cards.join('\n')}</div>`;
});

const page = join(out, 'pixel.html');
writeFileSync(
  page,
  `<!doctype html>
<html lang="ko">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>도트 양 미리보기</title>
<style>
body{margin:0 auto;max-width:1700px;padding:24px;font:15px/1.5 system-ui,sans-serif;color:#1f2328;background:#fff}
div{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr))}
figure{margin:0}
img{display:block;width:100%}
figcaption{margin-top:6px}
</style>
<h1>도트 양 미리보기</h1>
${flock.join('\n')}
</html>
`,
);
console.log(`그림 ${count}개: ${page}`);
