# git-baack

> 커밋 안 하면 양이 삐져요. **Git baa-ck to work!**

GitHub 프로필 README에 사는 펠트 양. 커밋하면 뽀송하고, 쉬면 꼬질꼬질해지고, 오래 쉬면 등 돌리고 삐진다. 꾸준히 커밋하면 털이 자라서 깎고, 그 털로 뜬 옷을 입는다.

이름은 "Git back"과 양 울음소리 "baa"를 섞은 말장난이다. **a가 두 개다.**

## 1. 한눈에 보기

- **형태:** GitHub Action (JavaScript). 웹사이트도, 서버도, DB도 없다
- **쓰는 사람:** 프로필 README를 꾸미는 개발자
- **비용:** 0원. 공개 저장소의 GitHub Actions에서 돈다
- **원칙**
  - 기여 기록만 있으면 언제든 같은 결과가 나온다. 따로 저장하는 상태가 없다
  - 결과 그림은 낮 `sheep.svg`와 밤 `sheep-dark.svg` 두 개다
  - 순위, 점수, 남과 비교하는 기능은 넣지 않는다

## 2. 돌아가는 순서

1. 하루 한 번 사용자의 프로필 저장소에서 워크플로가 켜진다
2. GitHub GraphQL API로 최근 1년의 날짜별 기여 수를 가져온다
3. 쉰 날, 올해 커밋한 날을 세서 양 상태와 옷을 정한다
4. 들판에 선 양을 낮과 밤 SVG 두 개로 만든다
5. 내용이 바뀌었을 때만 봇 이름으로 커밋하고 푸시한다
6. README는 늘 같은 두 파일 중 테마에 맞는 것을 보여주므로 양만 바뀐다

## 3. 양 규칙

이 문서의 "커밋한 날"은 **기여 수가 1 이상인 날**이다. GitHub 잔디 기준이라 PR, 이슈, 리뷰도 포함된다.

### 3-1. 상태

`쉰 날 = 오늘 - 마지막으로 커밋한 날` (날짜 차이, 최소 0)

| 쉰 날 | 상태 | 그림 |
|---|---|---|
| 0~1 | 뽀송 | `fluffy` |
| 2~3 | 먼지 | `dusty` |
| 4~6 | 꼬질 | `dirty` |
| 7 이상 | 삐짐 | `sulky` |

- 최근 1년에 기여가 하나도 없으면 삐짐
- 아무리 오래 삐졌어도 **한 번 커밋하면 바로 뽀송**해진다
- 새벽에 돌기 때문에 어제 커밋했으면 뽀송이어야 한다. 그래서 1일까지 봐준다

### 3-2. 털 깎기

- `올해 커밋한 날` = 1월 1일부터 오늘까지 커밋한 날의 수. 연속이 아니어도 된다
- `양털 뭉치 = 내림(올해 커밋한 날 / 7)`
- 올해 커밋한 날이 7의 배수(0은 제외)이고 상태가 뽀송이면, 털 깎은 모습(`shorn`)으로 보여준다
- 다음에 커밋하면 다시 뽀송한 모습으로 돌아온다
- **해가 바뀌면 털과 옷은 0부터 다시 시작한다.** 새해에 새 털

### 3-3. 옷

양털이 모이면 저절로 하나씩 생긴다. 쉬어도 뺏지 않는다. 삐진 양도 옷은 입고 있다.

| 양털 뭉치 | 올해 커밋한 날 | 생기는 옷 |
|---|---|---|
| 1 | 7 | 모자 `hat` |
| 3 | 21 | 양말 `socks` |
| 26 | 182 | 전부 무지개색 `rainbow` |

182일이 되기 전에는 `color` 설정으로 고른 색을 입는다.

### 3-4. 날짜

- 오늘은 `timezone` 설정으로 정한다. 기본값은 `UTC`
- 날짜는 `YYYY-MM-DD` 문자열로 다루고, 차이는 UTC 자정 기준으로 계산한다. 실행하는 컴퓨터의 시간대에 따라 달라지면 안 된다
- API가 오늘보다 뒤 날짜를 주면 쉰 날은 0으로 본다

## 4. 그림

### 4-1. 가져올 파일

`ewe-did-it` 저장소의 `web/public`에서 아래만 `assets/classic`으로 복사한다. **원본 저장소는 고치지 않는다.**

| 원본 | 개수 | 용도 |
|---|---|---|
| `sheep/idle_{상태}.webp` | 5 | 양. 1536x512, 가로 3컷 |
| `items/{상태}/{옷}_{색}.webp` | 70 | 옷. 512x512, 1컷 |
| `sheep/tag.json` | 1 | 이름표 자리. `stand` 부분만 쓴다 |
| `meadow/summer_a_day_wide.webp` | 1 | 낮 들판. 1680x606, webp 품질 60으로 줄여 넣는다 |
| `meadow/summer_a_night_wide.webp` | 1 | 밤 들판. 1680x606, webp 품질 60으로 줄여 넣는다 |

- 상태: `fluffy` `dusty` `dirty` `shorn` `sulky`
- 옷: `hat` `socks`
- 색: `green` `mustard` `navy` `pink` `purple` `sky` `rainbow`
- `solid-`, `stripe-`, `snow-`가 붙은 무늬는 이번에 안 쓴다
- 새 양을 그리거나 다른 그림으로 바꾸지 않는다

### 4-2. SVG 만들기

- README에서는 SVG 안에서 바깥 파일을 못 불러온다. **그림은 전부 base64로 SVG 안에 넣는다**
- 스크립트와 바깥 폰트, 바깥 링크는 쓰지 않는다
- 크기는 840x303, 모서리 둥글기 16. 모서리 바깥은 투명
- 배경은 들판. 낮 `sheep.svg`와 밤 `sheep-dark.svg`를 같이 만들고, 배경과 아래의 밝기만 다르다
- 양은 360x360이고 왼쪽 위가 (250, 5). 옷과 이름도 같은 자리에 맞춘다
- 밤에는 양, 이름, 옷을 `brightness(.82)`만큼 어둡게 한다. 말풍선은 그대로 둔다. Safari에서도 보이도록 CSS `filter` 함수 대신 같은 값의 SVG `<filter>`로 넣는다
- 겹치는 순서: 들판 → 양 → 이름 → 양말 → 모자 → 말풍선
- 이미지는 실제로 쓰는 것만 넣는다. 파일 크기 목표는 파일마다 **200KB 이하**
- 같은 입력이면 글자 하나까지 같은 SVG가 나와야 한다. 만든 시각이나 랜덤 값을 넣지 않는다
- `role="img"`와 `<title>`에 상태를 영어로 적는다

### 4-3. 움직임

`idle` 3컷을 잘라 보여준다. CSS만 쓰고, `ewe-did-it`의 `web/src/styles.css`에 있는 `@keyframes look`과 같은 순서로 한다.

- 평소 1번 컷
- 40%와 46% 지점에 2번 컷
- 76%와 82% 지점에 3번 컷
- 컷 사이는 부드럽게 밀지 말고 딱딱 바꾼다
- 옷은 움직이지 않고 그대로 겹친다
- `prefers-reduced-motion: reduce`면 1번 컷에서 멈춘다

### 4-4. 이름표

- 이름은 **양이 목에 건 이름표에만** 적는다. 따로 띄우지 않는다
- 자리와 기울기는 `tag.json`의 `stand`를 따른다. `fontSize` 식은 쓰지 않는다. `sulky`는 `null`이라 적지 않는다
- 글꼴은 Gaegu Bold. 폰트를 SVG에 넣지 말고, `opentype.js`로 글자를 `path`로 바꿔 넣는다. 폰트 파일과 라이선스(OFL)는 저장소에 같이 둔다
- 기본값은 GitHub 아이디. `name` 설정을 적으면 아이디 대신 그걸 같은 규칙으로 적는다. 글자 수 제한은 없다
- 12자까지는 한 줄, 13자부터는 두 줄
- 두 줄은 앞뒤가 모두 12자 이하가 되는 `-` 중 가운데에 가장 가까운 곳에서 나눈다. `-`는 앞줄 끝에 남긴다. 그런 `-`가 없으면 절반에서 나눈다
- 25자부터는 앞 21자 뒤에 `...`을 붙인 다음 두 줄로 나눈다. Gaegu에 `…` 글자가 없어서 점 세 개로 쓴다
- 글자 크기는 실제 폭을 재서 정한다. 가장 긴 줄이 양 너비의 16.5% 안에 들어가게 한다 (`scaleX`를 적용하기 전 폭). 최대 크기는 한 줄이면 양 너비의 7%, 두 줄이면 3.6%. 줄 간격은 글자 크기의 0.95배
- 글자가 턱에 가리거나 이름표 위아래로 넘칠 때만 이름표 안에서 옮기고, 그래도 안 들어가면 줄인다. 꼬질 양은 고개를 숙여서 두 줄 이름이 더 작다

### 4-5. 한마디

양 얼굴 옆에 작은 말풍선 하나. 테두리 없는 흰 바탕이다. 말은 영어로만 하고, 글자는 이름처럼 `path`로 바꾼다.

- 평소에는 얼굴 왼쪽, 삐졌을 때는 오른쪽. 꼬리는 양 얼굴을 향한다
- 글이 길어지면 얼굴 반대쪽으로 늘어난다. 얼굴과 모자를 가리지 않는다

| 상태 | 말 |
|---|---|
| 뽀송 | Freshly committed! |
| 털 깎음 | Fresh cut! |
| 먼지 | Where'd ewe go? |
| 꼬질 | I need a commit... |
| 삐짐 | Git baa-ck to work! |

**며칠 쉬었는지 숫자로 적지 않는다.** 매일 그림이 달라져서 매일 커밋이 생기기 때문이다.

## 5. 쓰는 방법

`아이디/아이디` 저장소에 파일 하나를 추가한다.

```yaml
# .github/workflows/sheep.yml
name: git-baack
on:
  schedule:
    - cron: "17 18 * * *" # UTC 기준. 한국 시간 새벽 3시 17분
  workflow_dispatch:
permissions:
  contents: write
concurrency: git-baack
jobs:
  sheep:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: munwalk/git-baack@v1
        with:
          timezone: Asia/Seoul
```

README에 아래를 추가한다. GitHub 테마가 밝으면 낮, 어두우면 밤이 보인다.

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./sheep-dark.svg">
  <img src="./sheep.svg" alt="git-baack" width="100%">
</picture>
```

처음 한 번은 Actions 탭에서 직접 실행한다.

### 설정

| 이름 | 기본값 | 설명 |
|---|---|---|
| `username` | 저장소 주인 | 누구의 기여를 볼지 |
| `style` | `classic` | 양 버전. `classic`, `felt` |
| `background` | `random` | 펠트 배경. `random`, `field`, `ranch`, `hill`, `pond`. classic이면 쓰지 않고, 안 쓴다고 알려준다 |
| `name` | `username` | 이름표에 적을 이름. classic에서만 쓴다. 길면 두 줄로 나누고, 25자부터는 줄인다 |
| `timezone` | `UTC` | 오늘을 정하는 시간대 |
| `color` | `navy` | 옷 색. `rainbow`는 고를 수 없다 |
| `output` | `sheep.svg` | 낮 그림을 저장할 위치. 밤 그림은 확장자 앞에 `-dark`를 붙여 같은 곳에 저장한다 (`sheep-dark.svg`). 저장소 밖은 거절 |
| `token` | `${{ github.token }}` | API를 부를 토큰 |

잘못된 값이면 어떤 설정이 왜 틀렸는지 알려주고 실패로 끝낸다.

## 6. 만드는 방법

- TypeScript, `action.yml`의 `runs.using`은 **`node24`**. `node20`은 GitHub에서 더 이상 돌지 않는다
- 라이브러리는 꼭 필요한 것만: `@actions/core`, `@actions/exec`, `opentype.js`
- `npm run build`가 esbuild로 한 파일에 묶은 `dist/index.mjs`를 저장소에 같이 커밋한다. `src/`를 고치면 다시 묶는다. 최신이 아니면 `test.yml`이 실패한다. 쓰는 사람 쪽에서는 `npm install`이 돌지 않는다
- 그림과 폰트는 실행 위치가 아니라 **액션 폴더 기준**으로 찾는다
- 테스트는 Vitest

```
git-baack/
├ action.yml
├ assets/
│ ├ classic/     양, 옷, 들판, tag.json
│ ├ pixel/       도트 양과 배경. 아직 쓰지 않는다
│ ├ felt/        펠트 양 15마리의 다섯 상태, 옷, 말풍선, 배경, 움직임(moves.json)
│ └ font/        폰트
├ src/
│ ├ main.ts      전체 순서
│ ├ config.ts    설정 읽고 검사
│ ├ github.ts    기여 기록 가져오기
│ ├ sheep.ts     상태, 털, 옷 계산 (순수 함수)
│ ├ flock.ts     아이디로 양 15마리 중 하나 뽑기 (순수 함수)
│ ├ background.ts  배경 이름과 날마다 바뀌는 랜덤 (순수 함수)
│ ├ draw.ts      고른 스타일로 낮과 밤 그리기
│ ├ commit.ts    바뀌었으면 커밋, 푸시
│ └ styles/      classic, felt
│   ├ render.ts  SVG 만들기 (순수 함수)
│   └ assets.ts  그림과 폰트 읽기
├ dist/
├ test/
├ scripts/preview.ts   npm run preview. preview/index.html을 만들고 연다
├ scripts/preview-felt.ts   npm run preview:felt. preview/felt.html을 만든다
├ scripts/pixel.py     assets/pixel의 그림을 그린다
├ scripts/felt.py      assets/felt의 그림과 움직임을 만든다
└ .github/workflows/  test.yml, demo.yml
```

### 펠트 양

- 양은 3모양(Lump, Loaf, Noodle) × 5색(Milky, Smudgy, Toasty, Dusty, Inky). 확률은 `flock.ts`의 `ODDS`에 있다. **같은 아이디는 언제나 같은 양이다**
- 걷기 → 공통행동 → 걷기 → 고유행동 → 걷기를 되풀이한다. 공통행동(풀 뜯기, 뛰어다니기, 점프)은 날마다 돌아가며 하나씩 나온다
- 고유행동: Lump는 멍때리기, Loaf는 발라당 눕기, Noodle은 머리에 나비 앉히기(밤에는 반딧불이)
- 상태 다섯 가지와 옷 규칙은 classic과 같다(`sheep.ts`). 꼬질하면 천천히 걷는다
- 삐지면 가운데에서 등을 돌린다. Noodle은 엎드려 목을 바닥에 늘어뜨린다. 옮겨 다니지 않고 꼬리 치기, 슬쩍 보기, 한숨만 한다
- 모자와 양말은 따로 그려서 컷마다 얹는다. 자리는 `moves.json`의 `wear`에 있다
- 말풍선은 classic과 같은 말을 한다. 걸을 때 한두 번, 삐지면 쳐다볼 때 3초쯤만 나온다. 움직임을 줄이면 계속 보인다. **이름은 넣지 않는다**
- 랜덤 배경은 아이디와 날짜로 정한다. 나흘마다 네 배경이 한 번씩 나오고, 이틀 연속 같은 배경은 없다
- 배경은 들판, 목장, 언덕, 연못가. 움직임을 줄이는 설정이면 가만히 서 있는다

### 기여 기록

GraphQL `user(login:).contributionsCollection.contributionCalendar.weeks.contributionDays`에서 `date`와 `contributionCount`만 쓴다. API가 실패하면 **그림을 건드리지 않고** 실패로 끝낸다. 오류 때문에 양이 삐지면 안 된다.

### 커밋

- 이름은 `github-actions[bot]`, 메일은 `41898282+github-actions[bot]@users.noreply.github.com`. **사용자 이름으로 커밋하면 매일 기여한 게 되어 양이 영원히 뽀송해진다**
- `output`과 밤 파일, 두 개만 한 커밋에 담는다. 다른 파일은 건드리지 않는다
- 메시지: `chore: update sheep`
- 푸시가 밀리면 `git pull --rebase` 후 한 번만 다시 한다. 강제 푸시는 하지 않는다

### 꼭 테스트할 것

- 쉰 날 0, 1, 2, 3, 4, 6, 7일과 기여 없음
- 커밋한 날 0, 6, 7, 8, 21, 181, 182일
- 12월 31일 → 1월 1일: 옷은 초기화, 쉰 날은 이어서 계산
- 시간대에 따라 오늘이 달라지는 경우
- 같은 입력이면 같은 SVG
- 모든 상태에 옷을 다 입혀도 낮과 밤 모두 200KB 이하
- 이름에 `<`, `&`, 한글이 들어온 경우
- 이름 7자, 12자, 13자, 24자, 25자, 39자, `-`가 없는 긴 아이디

### 워크플로

- `test.yml`: 푸시와 PR마다 타입 검사, 테스트, `dist/` 확인
- `demo.yml`: 이 저장소에서 `uses: ./`로 돈다. 하루 한 번, 직접 실행, 액션이 바뀐 푸시 때

## 7. 만드는 순서

**단계마다 멈추고 보여준다. 확인을 받은 뒤 다음으로 간다.**

1. **README에 양 띄우기.** 들판에 선 뽀송한 양을 낮과 밤 SVG로 만들어 이 저장소 README에 넣고 푸시한다. GitHub 사이트에서 그림과 움직임이 실제로 보이는지 확인한다. 안 보이면 다음으로 가지 말고 원인부터 찾는다
2. **양 규칙.** `sheep.ts`와 테스트
3. **그림 전부.** 상태 5개, 옷, 이름표, 말풍선. `npm run preview`로 모든 조합을 한 페이지에서 볼 수 있게 한다. 낮과 밤 둘 다
4. **액션 연결.** 기여 가져오기, 커밋, `demo.yml`로 이 저장소에서 `uses: ./` 실행
5. **공개.** `README.md`(영어)와 `README.ko.md`(한국어)에 소개, 상태 그림, 옷 얻는 법, 설치 방법, 설정, 안 될 때. 상태 그림은 `docs/images/`에 따로 둔다. 코드 라이선스는 MIT. `v1.0.0`과 `v1` 태그

## 8. README의 "안 될 때"에 넣을 것

- **커밋했는데 그대로예요:** 하루 한 번 바뀐다. GitHub 예약 실행은 몇 시간 늦을 수도 있다. 급하면 Actions 탭에서 직접 실행
- **비공개 저장소에 커밋했는데 안 쳐줘요:** 프로필에서 비공개 기여 표시를 켜야 한다
- **오래 쉬었더니 양이 멈췄어요:** 공개 저장소에 60일 동안 활동이 없으면 GitHub이 예약 실행을 끈다. Actions 탭에서 다시 켜면 된다
- **잔디보다 날 수가 적어요:** 기본 토큰은 잔디에 보이는 기여를 다 받지 못할 때가 있다. 양이 센 날 수는 실행 화면에 나온다
- **푸시가 안 돼요:** 워크플로에 `contents: write`가 있는지 확인

## 9. 이번에 안 만드는 것

웹사이트, 로그인, 순위, 친구 양, 계절 배경, 무늬 옷, 클릭하는 기능. README 그림은 클릭에 반응할 수 없다.
