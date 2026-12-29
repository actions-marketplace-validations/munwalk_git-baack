<h1 align="center"><picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="docs/images/title-still-dark.webp"><source media="(prefers-reduced-motion: reduce)" srcset="docs/images/title-still.webp"><source media="(prefers-color-scheme: dark)" srcset="docs/images/title-dark.webp"><img src="docs/images/title.webp" alt="git-baack" width="490"></picture></h1>

[English](README.md) | 한국어

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./sheep-dark.svg">
  <img src="./sheep.svg" alt="munwalk의 오늘 양" width="100%">
</picture>

GitHub 프로필 README에 사는 양이에요. 커밋하면 풀을 먹고 털이 자라요.<br>
쉬면 꼬질꼬질해지고, 오래 쉬면 등을 돌리고 삐져요. **Git baa-ck to work!**

GitHub Action이라 서버도 가입도 필요 없어요. 하루에 한 번 내 기여를 보고 그림을 다시 그려요.

## 그림 고르기

**오늘의 양**과 **잔디밭**은 서로 다른 기능이에요.<br>
하나만 써도 되고, 둘 다 써도 돼요. 그림을 누르면 자세한 설명으로 가요.

<table>
<tr>
<td width="50%"><a href="#오늘의-양"><picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="docs/images/button-sheep-still-dark.webp"><source media="(prefers-reduced-motion: reduce)" srcset="docs/images/button-sheep-still.webp"><source media="(prefers-color-scheme: dark)" srcset="docs/images/button-sheep-dark.webp"><img src="docs/images/button-sheep.webp" alt="classic, pixel, felt로 그린 오늘의 양" width="100%"></picture></a></td>
<td width="50%"><a href="#잔디밭"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/button-grass-dark.svg"><img src="docs/images/button-grass.svg" alt="기여 그래프에 난 풀을 뜯는 도트 양" width="100%"></picture></a></td>
</tr>
<tr>
<td align="center"><a href="#오늘의-양"><b>오늘의 양 보기</b></a><br>양 한 마리의 오늘 모습이에요.<br>그림 세 가지와 배경을 골라요.<br><code>picture: sheep</code> (기본)</td>
<td align="center"><a href="#잔디밭"><b>잔디밭 보기</b></a><br>양이 내 잔디를 뜯어 먹어요.<br>늘 도트 그림이에요.<br><code>picture: grass</code></td>
</tr>
</table>

둘 다 쓰려면 `picture: both`라고 적어요.

### 낮과 밤

보는 사람의 GitHub 테마가 밝으면 낮, 어두우면 밤 그림이 나와요.<br>
실제 시각과는 상관없고, 두 그림 모두 저절로 만들어져서 따로 설정할 것은 없어요.

<table>
<tr>
<th width="50%">밝은 테마: 낮</th>
<th width="50%">어두운 테마: 밤</th>
</tr>
<tr>
<td width="50%"><img src="docs/images/classic-day.svg" alt="낮 들판에 서 있는 펠트 양" width="100%"></td>
<td width="50%"><img src="docs/images/classic-night.svg" alt="밤 들판에 서 있는 펠트 양" width="100%"></td>
</tr>
</table>

**함께 보는 설명:** [양이 자라는 규칙](#양이-자라는-규칙) · [설치 방법](#설치-방법) · [설정](#설정) · [안 될 때](#안-될-때)

---

## 오늘의 양

양 한 마리의 오늘 모습을 크게 보여줘요. `style`로 그림을 골라요.

| `style` | 그림 | 양 | 배경 | 움직임 |
|---|---|---|---|---|
| `classic` (기본) | 이름표를 건 펠트 양 | 한 종류 | **계절마다** 네 가지 | 서서 두리번거려요. 여름 낮에는 머리에 나비가 앉아요 |
| `pixel` | 점으로 찍은 도트 양 | 15마리 | 네 가지 | **배경마다** 달라요 |
| `felt` | 오려서 꿰맨 펠트 양 | 15마리 | 네 가지 | **양의 모양마다** 달라요 |

배경은 `background`로 골라요.<br>
안 적으면 날마다 바뀌고, 이틀 연속 같은 배경은 안 나와요. `classic`은 그 계절의 들판 안에서만 바뀌어요.

### `classic`의 계절 들판

계절마다 들판이 네 가지씩 있어요. `background`에 아래처럼 적어요.

| `background` | 나오는 들판 |
|---|---|
| `random` (기본) | 그 계절의 들판이 날마다 바뀌어요. `christmas`는 12월에만 나와요 |
| `season` | 계절마다 한 들판만 나와요. 아래에서 `season`이라고 적힌 들판이에요 |
| 들판 이름 | 그 들판이 일 년 내내 나와요 |

<table>
<tr>
<th colspan="4" align="left">봄 (3–5월)</th>
</tr>
<tr valign="top">
<td width="25%"><img src="docs/images/classic-wildflower.webp" alt="들꽃 들판에 있는 펠트 양" width="100%"><br><code>wildflower</code><br>들꽃 (<code>season</code>)</td>
<td width="25%"><img src="docs/images/classic-cherry.webp" alt="벚꽃 들판에 있는 펠트 양" width="100%"><br><code>cherry</code><br>벚꽃</td>
<td width="25%"><img src="docs/images/classic-sprout.webp" alt="새싹 들판에 있는 펠트 양" width="100%"><br><code>sprout</code><br>새싹</td>
<td width="25%"><img src="docs/images/classic-canola.webp" alt="유채꽃 들판에 있는 펠트 양" width="100%"><br><code>canola</code><br>유채꽃</td>
</tr>
<tr>
<th colspan="4" align="left">여름 (6–8월)</th>
</tr>
<tr valign="top">
<td width="25%"><img src="docs/images/classic-cloud.webp" alt="뭉게구름 들판에 있는 펠트 양" width="100%"><br><code>cloud</code><br>뭉게구름 (<code>season</code>)</td>
<td width="25%"><img src="docs/images/classic-green.webp" alt="초록 들판 들판에 있는 펠트 양" width="100%"><br><code>green</code><br>초록 들판</td>
<td width="25%"><img src="docs/images/classic-forest.webp" alt="짙은 숲 들판에 있는 펠트 양" width="100%"><br><code>forest</code><br>짙은 숲</td>
<td width="25%"><img src="docs/images/classic-daisy.webp" alt="하얀 데이지 들판에 있는 펠트 양" width="100%"><br><code>daisy</code><br>하얀 데이지</td>
</tr>
<tr>
<th colspan="4" align="left">가을 (9–11월)</th>
</tr>
<tr valign="top">
<td width="25%"><img src="docs/images/classic-colorful.webp" alt="울긋불긋 들판에 있는 펠트 양" width="100%"><br><code>colorful</code><br>울긋불긋 (<code>season</code>)</td>
<td width="25%"><img src="docs/images/classic-maple.webp" alt="단풍 들판에 있는 펠트 양" width="100%"><br><code>maple</code><br>단풍</td>
<td width="25%"><img src="docs/images/classic-ginkgo.webp" alt="은행나무 들판에 있는 펠트 양" width="100%"><br><code>ginkgo</code><br>은행나무</td>
<td width="25%"><img src="docs/images/classic-brown.webp" alt="갈색 들판 들판에 있는 펠트 양" width="100%"><br><code>brown</code><br>갈색 들판</td>
</tr>
<tr>
<th colspan="4" align="left">겨울 (12–2월)</th>
</tr>
<tr valign="top">
<td width="25%"><img src="docs/images/classic-frost.webp" alt="서리 들판에 있는 펠트 양" width="100%"><br><code>frost</code><br>서리 (<code>season</code>)</td>
<td width="25%"><img src="docs/images/classic-snow.webp" alt="눈밭 들판에 있는 펠트 양" width="100%"><br><code>snow</code><br>눈밭</td>
<td width="25%"><img src="docs/images/classic-christmas.webp" alt="크리스마스 트리 들판에 있는 펠트 양" width="100%"><br><code>christmas</code><br>크리스마스 트리</td>
<td width="25%"><img src="docs/images/classic-sunset.webp" alt="노을 들판에 있는 펠트 양" width="100%"><br><code>sunset</code><br>노을</td>
</tr>
</table>

봄에는 꽃잎, 가을에는 낙엽, 겨울에는 눈이 날려요. 여름에는 낮에 나비, 밤에 반딧불이가 와요.<br>
계절은 `timezone`으로 정해요. 호주처럼 남쪽에 있는 나라는 계절이 반대로 나와요.

### `pixel`과 `felt` 비교

둘 다 같은 양 15마리가 같은 확률로 나와요. 노란 이름표는 귀한 양이에요.

<table>
<tr>
<th width="50%"><code>pixel</code> 도트</th>
<th width="50%"><code>felt</code> 펠트</th>
</tr>
<tr valign="top">
<td width="50%"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/flock-pixel-dark.svg"><img src="docs/images/flock-pixel.svg" alt="도트 양 15마리와 뽑힐 확률. Lump는 Milky 24%, Smudgy 15%, Toasty 9%, Dusty 9%, Inky 3%. Loaf는 10%, 6%, 4%, 4%, 1%. Noodle은 6%, 4%, 2%, 2%, 1%" width="100%"></picture></td>
<td width="50%"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/flock-felt-dark.svg"><img src="docs/images/flock-felt.svg" alt="펠트 양 15마리와 뽑힐 확률. Lump는 Milky 24%, Smudgy 15%, Toasty 9%, Dusty 9%, Inky 3%. Loaf는 10%, 6%, 4%, 4%, 1%. Noodle은 6%, 4%, 2%, 2%, 1%" width="100%"></picture></td>
</tr>
<tr valign="top">
<td width="50%"><b>배경마다 행동이 달라요</b><ul><li><b>들판</b>: 풀 뜯기, 점프, 뛰어다니기, 엎드리기</li><li><b>목장</b>: 건초 먹기, 점프, 건초에 올라가기, 엎드리기</li><li><b>언덕</b>: 풀 뜯기, 먼 양 쳐다보기, 언덕 구르기, 버둥거리기</li><li><b>연못가</b>: 물에 비친 얼굴 보기, 물 마시기, 물고기에 놀라기, 엎드리기</li></ul></td>
<td width="50%"><b>양의 모양마다 행동이 달라요</b><ul><li><b>Lump</b> (동글양): 멍때리기</li><li><b>Loaf</b> (네모양): 발라당 눕기</li><li><b>Noodle</b> (목긴양): 머리에 나비 앉히기. 밤에는 반딧불이가 와요</li><li><b>모두</b>: 풀 뜯기, 뛰어다니기, 점프가 날마다 하나씩 돌아가며 나와요</li></ul></td>
</tr>
<tr valign="top">
<td width="50%"><code>field</code> (들판)<br><img src="docs/images/pixel-field.svg" alt="들판에 있는 도트 양" width="100%"></td>
<td width="50%"><code>field</code> (들판)<br><img src="docs/images/felt-field.svg" alt="들판에 있는 펠트 양" width="100%"></td>
</tr>
<tr valign="top">
<td width="50%"><code>ranch</code> (목장)<br><img src="docs/images/pixel-ranch.svg" alt="목장에 있는 도트 양" width="100%"></td>
<td width="50%"><code>ranch</code> (목장)<br><img src="docs/images/felt-ranch.svg" alt="목장에 있는 펠트 양" width="100%"></td>
</tr>
<tr valign="top">
<td width="50%"><code>hill</code> (언덕)<br><img src="docs/images/pixel-hill.svg" alt="언덕에 있는 도트 양" width="100%"></td>
<td width="50%"><code>hill</code> (언덕)<br><img src="docs/images/felt-hill.svg" alt="언덕에 있는 펠트 양" width="100%"></td>
</tr>
<tr valign="top">
<td width="50%"><code>pond</code> (연못가)<br><img src="docs/images/pixel-pond.svg" alt="연못가에 있는 도트 양" width="100%"></td>
<td width="50%"><code>pond</code> (연못가)<br><img src="docs/images/felt-pond.svg" alt="연못가에 있는 펠트 양" width="100%"></td>
</tr>
</table>

삐지면 어떤 배경에서든 등을 돌리고 앉아서, 가끔 슬쩍 돌아보기만 해요.<br>
`felt`의 Noodle은 엎드려서 목을 바닥에 늘어뜨려요.

### 대표 양 고르기

가장 나중에 만난 양이 나와요.<br>
`pixel`과 `felt`에서는 `favorite`에 이름을 적어서 만난 양 중에 고를 수 있어요.

```yaml
style: pixel
favorite: toasty loaf
```

| Lump (동글양) | Loaf (네모양) | Noodle (목긴양) |
|---|---|---|
| `milky lump` | `milky loaf` | `milky noodle` |
| `smudgy lump` | `smudgy loaf` | `smudgy noodle` |
| `toasty lump` | `toasty loaf` | `toasty noodle` |
| `dusty lump` | `dusty loaf` | `dusty noodle` |
| `inky lump` | `inky loaf` | `inky noodle` |

- `favorite: random`이라고 적으면 만난 양이 날마다 돌아가며 나와요.
- 아직 못 만난 양을 적으면, 만날 때까지 가장 나중에 만난 양이 나와요.
- 내가 만난 양은 Actions 탭에서 가장 최근 실행을 누르면 볼 수 있어요. 거기 있는 줄을 그대로 복사해서 넣어도 돼요.

### 오늘의 양 넣기

워크플로의 `with:` 아래에 적어요.

```yaml
picture: sheep # 안 적어도 돼요
style: felt
background: ranch
```

프로필 `README.md`에는 이걸 넣어요.

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./sheep-dark.svg">
  <img src="./sheep.svg" alt="git-baack 오늘의 양" width="100%">
</picture>
```

[↑ 그림 고르기로 돌아가기](#그림-고르기)

---

## 잔디밭

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/grass-dark.svg"><img src="docs/images/grass.svg" alt="도트 양이 기여 그래프의 풀을 뜯어 먹는 잔디밭" width="100%"></picture>

최근 6개월의 기여 그래프가 풀밭이 되고, 양이 돌아다니며 풀을 뜯어요.

1. 기여한 날에 풀이 자라요. 많이 한 날은 풀이 진하고, 양이 더 오래 뜯어요.
2. 풀 7입을 먹으면 양털 한 뭉치가 오른쪽 위 칸으로 날아가요.
3. 네 칸이 다 차면 먹던 양은 언덕으로 올라가고 새 양이 와요.
4. 다 먹으면 돌아다니다가 발라당 눕고, 낮잠을 자요.

쉬면 언덕 위의 양까지 다 같이 꼬질해지고, 7일 이상 쉬면 모두 등을 돌리고 앉아요.

커밋이 아주 많으면 최근 56입만 뜯고, 그 전에 난 풀은 이미 뜯은 자리로 보여요. [세기 시작한 날](#5-설치하기-4주-전부터-세요)보다 먼저 난 풀도 마찬가지예요. 화면에는 6개월만 보이지만, 양털은 그동안 모은 만큼 채워져 있어요.

양은 만난 순서대로 나와요. 대표 양은 잔디밭에 적용되지 않아요.

### 새 양이 오는 방법

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/rule-arrive-dark.svg">
  <img src="docs/images/rule-arrive.svg" alt="확률이 1%인 양은 UFO가 내려주고 2–3%인 양은 택배로 와요. 4% 이상이면 Lump는 털뭉치에서 나오고, Loaf는 언덕에서 굴러 오고, Noodle은 낙하산을 타고 와요" width="100%">
</picture>

확률은 [양 15마리 그림](#pixel과-felt-비교)에 적힌 숫자예요.

### 잔디밭 넣기

워크플로의 `with:` 아래에 적어요.

```yaml
picture: grass # 오늘의 양도 쓰려면 both
```

프로필 `README.md`에는 이걸 넣어요.

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./sheep-grass-dark.svg">
  <img src="./sheep-grass.svg" alt="git-baack 잔디밭" width="100%">
</picture>
```

[↑ 그림 고르기로 돌아가기](#그림-고르기)

---

## 양이 자라는 규칙

오늘의 양과 잔디밭에 똑같이 적용돼요. 그래서 둘 다 쓰면 같은 옷을 입은 같은 양이 나와요. [대표 양](#대표-양-고르기)을 고르면 오늘의 양만 그 양으로 바뀌어요. `classic`은 양이 한 종류라서 새 양이 와도 모습이 같아요.

커밋뿐 아니라 PR, 이슈, 리뷰도 기여로 쳐요.

### 1. 풀을 먹고 털이 자라요

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/rule-grass-dark.svg">
  <img src="docs/images/rule-grass.svg" alt="하루에 1–3번 기여하면 풀 1입, 4–9번이면 2입, 10번 이상이면 3입을 먹어요. 풀 7입마다 양털 1뭉치가 생기고, 양털이 모이면 옷과 새 양이 생겨요" width="100%">
</picture>

하루에 많이 해도 3입까지만 먹어요. 연속으로 커밋하지 않아도 돼요.

### 2. 양털이 모이면 옷이 생겨요

| 모은 양털 | 먹은 풀 | 생기는 것 |
|---|---|---|
| 1뭉치 | 7입 | 모자 |
| 3뭉치 | 21입 | 양말 |
| 4뭉치마다 | 28입마다 | 새 양 |
| 26뭉치 | 182입 | 옷이 전부 무지개색 |

양털은 써도 줄지 않아요. 쉬어도 옷을 뺏지 않고, 새 양이 오면 옷을 물려 입어요.

### 3. 양털 4뭉치마다 새 양이 와요

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/rule-flock-dark.svg">
  <img src="docs/images/rule-flock.svg" alt="설치하면 첫 양을 만나고, 양털 4뭉치를 모으면 안 만난 양 중에서 새 양이 뽑혀 와서 옷을 물려 입어요. 계속 모으면 또 와요" width="100%">
</picture>

양은 세 모양과 다섯 털색을 합쳐 15마리예요. 처음 뽑을 때의 확률은 [양 15마리 그림](#pixel과-felt-비교)에 있어요.

- 한 번 만난 양은 계속 내 양이에요.
- 만난 양이 빠질 때마다 남은 양의 확률이 올라가요. 그래서 계속할수록 귀한 양을 만나기 쉬워져요.
- 15마리를 다 만나면 그때부터는 만났던 양이 다시 놀러 와요.
- 어떤 양이 어떤 순서로 올지는 아이디로 정해져요. 다시 실행해도 바뀌지 않아요.

### 4. 쉬면 기분이 달라져요

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/rule-mood-dark.svg">
  <img src="docs/images/rule-mood.svg" alt="마지막 기여 뒤 0–1일은 뽀송하고, 그날 양털이 생겼으면 털 깎은 모습이에요. 2–3일은 먼지, 4–6일은 꼬질, 7일 이상은 삐짐이고, 한 번만 기여하면 다시 뽀송해져요" width="100%">
</picture>

오래 쉬어도 양은 떠나지 않아요.

### 5. 설치하기 4주 전부터 세요

처음 설치하면 지난 4주의 기여까지 먹고 시작해요. 그 뒤로는 해가 바뀌어도 풀, 양털, 옷, 만난 양이 그대로 이어져요.

세기 시작한 날은 그림 파일 안에 적혀 있어요. 그림 파일을 지우면 처음부터 다시 세고, 지운 파일을 되돌리면 이어져요. `output`을 바꿀 때는 그림 파일도 같이 옮겨 주세요.

## 설치 방법

1. 내 아이디와 이름이 같은 공개 저장소(`아이디/아이디`)를 열어요. 없으면 [새로 만들어요](https://docs.github.com/ko/account-and-profile/how-tos/profile-customization/managing-your-profile-readme).
2. `.github/workflows/sheep.yml` 파일을 추가해요.

   ```yaml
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

3. 쓰고 싶은 그림을 골라 그 저장소의 `README.md`에 넣어요. 넣을 내용은 [오늘의 양 넣기](#오늘의-양-넣기)와 [잔디밭 넣기](#잔디밭-넣기)에 있어요.
4. **Actions → git-baack → Run workflow**를 눌러 첫 양을 불러와요. 그다음부터는 알아서 바뀌어요.

## 설정

모두 안 적어도 돼요. 적을 때는 `with:` 아래에 넣어요.

```yaml
- uses: munwalk/git-baack@v1
  with:
    timezone: Asia/Seoul
    picture: both
    style: felt
    background: ranch
    color: mustard
```

**두 그림에 모두 적용돼요**

| 이름 | 기본값 | 설명 |
|---|---|---|
| `picture` | `sheep` | `sheep`(오늘의 양), `grass`(잔디밭), `both`(둘 다) 중 하나 |
| `username` | 저장소 주인 | 누구의 기여를 볼지 |
| `timezone` | `UTC` | 오늘과 계절을 정하는 시간대 |
| `color` | `navy` | 옷 색. `green`, `mustard`, `navy`, `pink`, `purple`, `sky` 중 하나 |
| `output` | `sheep.svg` | 그림을 저장할 위치.<br>밤 그림에는 `-dark`, 잔디밭에는 `-grass`가 확장자 앞에 붙어요 |
| `token` | `${{ github.token }}` | 기여를 읽을 때 쓰는 토큰 |

**오늘의 양에만 적용돼요**

| 이름 | 기본값 | 설명 |
|---|---|---|
| `style` | `classic` | `classic`, `pixel`, `felt` 중 하나 |
| `background` | `random` | `random`은 날마다 바뀌어요.<br>`pixel`과 `felt`: `random`, `field`, `ranch`, `hill`, `pond` 중 하나<br>`classic`: `random`, `season`, [들판 이름](#classic의-계절-들판) 중 하나 |
| `favorite` | 가장 나중에 만난 양 | `pixel`과 `felt`에 나올 양.<br>`toasty loaf`처럼 만난 양의 이름이나 `random`(날마다 바뀜)을 적어요 |
| `name` | `username` | 이름표에 적을 이름.<br>`classic`에서만 보여요. 길면 두 줄로 나누고, 25자부터는 줄여요 |

## 안 될 때

- **커밋했는데 그대로예요.**<br>
  양은 하루에 한 번 바뀌고, GitHub 예약 실행은 늦을 수 있어요. 급하면 Actions 탭에서 직접 실행해요.
- **비공개 저장소에 커밋한 건 안 쳐줘요.**<br>
  프로필에서 [비공개 기여 표시](https://docs.github.com/ko/account-and-profile/how-tos/contribution-settings/manage-visibility-settings-for-private-contributions-and-achievements)를 켜요.
- **잔디보다 풀을 적게 먹었어요.**<br>
  기본 토큰은 잔디에 보이는 기여를 다 받지 못할 때가 있어서 조금 적게 셀 수 있어요. 먹은 풀과 양털은 Actions 실행 화면에 나와요.
- **양이 처음으로 돌아갔어요.**<br>
  그림 파일을 지웠거나 `output`을 바꾸면 처음부터 다시 세요. 예전 그림 파일을 되돌려요.
- **오래 쉬었더니 양이 멈췄어요.**<br>
  공개 저장소에 60일 동안 활동이 없으면 GitHub이 예약 실행을 꺼요. Actions 탭에서 다시 켜요.
- **푸시가 안 돼요.**<br>
  워크플로에 `contents: write`가 있는지 확인해요.

## 라이선스

코드는 [MIT](LICENSE), Gaegu 글꼴은 [SIL Open Font License](assets/font/OFL.txt)예요.
