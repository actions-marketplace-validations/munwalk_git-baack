// npm run preview: 모든 그림을 preview/index.html 한 페이지로 만들고 연다. --no-open이면 열지 않는다
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadAssets } from '../src/styles/classic/assets.ts';
import { COLORS, type Scene, render } from '../src/styles/classic/render.ts';
import { MEADOWS } from '../src/meadow.ts';
import { CLOTHES, STATES, type State } from '../src/sheep.ts';

const root = join(import.meta.dirname, '..');
const out = join(root, 'preview');
const assets = loadAssets(join(root, 'assets'));
mkdirSync(out, { recursive: true });

const LABEL: Record<State, string> = {
  fluffy: '뽀송',
  dusty: '먼지',
  dirty: '꼬질',
  shorn: '털 깎음',
  sulky: '삐짐',
};
const NAMES = [
  'munwalk',
  'twelve-chars',
  'kim-developer',
  'abcdefghijklmnopqrstuvwx',
  'abcdefghijklmnopqrstuvwxy',
  'a-very-long-github-username-of-39-chars',
];

let count = 0;
function img(over: Partial<Scene>): string {
  const scene: Scene = { meadow: 'cloud', state: 'fluffy', clothes: [], color: 'navy', name: 'munwalk', night: false, ...over };
  const file = `${String(++count).padStart(2, '0')}.svg`;
  writeFileSync(join(out, file), render(scene, assets));
  return `<img src="${file}" alt="">`;
}
const card = (label: string, body: string, kind = '') =>
  `<figure class="${kind}">${body}<figcaption>${label}</figcaption></figure>`;
const section = (id: string, title: string, kind: string, cards: string[]) =>
  `<section id="${id}"><h2>${title}</h2><div class="${kind}">${cards.join('\n')}</div></section>`;

const dayAndNight = (clothes: Scene['clothes']) =>
  STATES.flatMap((state) => [
    card(`${LABEL[state]}, 낮`, img({ state, clothes })),
    card(`${LABEL[state]}, 밤`, img({ state, clothes, night: true }), 'dark'),
  ]);

const sections = [
  section('bare', '옷 없이', 'two', dayAndNight([])),
  section('dressed', '옷 다 입고', 'two', dayAndNight(CLOTHES)),
  section('meadows', '들판', 'two', MEADOWS.flatMap((meadow) => [
    card(`${meadow}, 낮`, img({ meadow, clothes: CLOTHES })),
    card(`${meadow}, 밤`, img({ meadow, clothes: CLOTHES, night: true }), 'dark'),
  ])),
  section('colors', '옷 색 7개', 'two', COLORS.map((color) => card(color, img({ color, clothes: CLOTHES })))),
  section(
    'names',
    '이름표 (크게 본 모습)',
    'three',
    NAMES.flatMap((name) =>
      (['fluffy', 'dirty', 'shorn'] as const).map((state) =>
        card(`${name.length}자, ${LABEL[state]}: ${name}`, `<div class="zoom">${img({ name, state })}</div>`),
      ),
    ),
  ),
  section('phone', '폰 너비 350px', 'phone', [
    card('뽀송, 낮', img({})),
    card('뽀송, 밤', img({ night: true }), 'dark'),
  ]),
];

const page = join(out, 'index.html');
writeFileSync(
  page,
  `<!doctype html>
<html lang="ko">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>git-baack 미리보기</title>
<style>
body{margin:0 auto;max-width:1400px;padding:24px;font:15px/1.5 system-ui,sans-serif;color:#1f2328;background:#fff}
h2{margin:40px 0 12px}
.two,.three{display:grid;gap:16px;grid-template-columns:repeat(2,minmax(0,1fr))}
.three{grid-template-columns:repeat(3,minmax(0,1fr))}
.phone{display:flex;flex-wrap:wrap;gap:16px}
.phone img{width:350px}
figure{margin:0;padding:12px;border:1px solid #d1d9e0;border-radius:8px}
figure.dark{color:#f0f6fc;background:#0d1117}
figcaption{margin-top:6px;overflow-wrap:anywhere}
img{display:block;width:100%}
.zoom{overflow:hidden;aspect-ratio:16/10}
.zoom img{width:600%;transform:translate(-37.5%,-57%)}
</style>
<h1>git-baack 미리보기</h1>
${sections.join('\n')}
</html>
`,
);
console.log(`그림 ${count}개: ${page}`);

if (!process.argv.includes('--no-open')) {
  const [command, args]: [string, string[]] =
    process.platform === 'win32'
      ? ['explorer.exe', [page]]
      : [process.platform === 'darwin' ? 'open' : 'xdg-open', [page]];
  const child = spawn(command, args, { detached: true, stdio: 'ignore' });
  child.on('error', () => console.log('브라우저를 못 열었어요. 위 파일을 직접 열어 주세요.'));
  child.unref();
}
