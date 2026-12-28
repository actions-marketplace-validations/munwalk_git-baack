# git-baack

[English](README.md) | 한국어

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./sheep-dark.svg">
  <img src="./sheep.svg" alt="munwalk의 오늘 양" width="100%">
</picture>

GitHub 프로필 README에 사는 펠트 양이에요. 커밋하면 뽀송하고, 쉬면 꼬질꼬질해지고, 오래 쉬면 등을 돌리고 삐져요. **Git baa-ck to work!**

GitHub Action이라 서버도 가입도 필요 없어요. 하루에 한 번 잔디를 보고 양을 다시 그려요.

## 양의 상태

| 마지막 기여 뒤 지난 날 | 양 |
|---|---|
| 0–1일 | **뽀송**<br><img src="docs/images/fluffy.svg" alt="Freshly committed!라고 말하는 뽀송한 양" width="420"> |
| 2–3일 | **먼지**<br><img src="docs/images/dusty.svg" alt="Where'd ewe go?라고 말하는 먼지 묻은 양" width="420"> |
| 4–6일 | **꼬질**<br><img src="docs/images/dirty.svg" alt="I need a commit...이라고 말하는 꼬질꼬질한 양" width="420"> |
| 7일 이상 | **삐짐**<br><img src="docs/images/sulky.svg" alt="등을 돌리고 Git baa-ck to work!라고 말하는 삐진 양" width="420"> |
| 0–1일이고, 마지막으로 기여한 날에 양털이 생김 | **털 깎음**<br><img src="docs/images/shorn.svg" alt="Fresh cut!이라고 말하는 털 깎은 양" width="420"> |

아무리 삐졌어도 한 번만 커밋하면 다시 뽀송해져요.

## 양이 자라는 법

기여하면 양이 풀을 먹고, 풀을 먹으면 털이 자라요. PR, 이슈, 리뷰도 기여로 쳐요.

### 1. 기여하면 풀을 먹어요

| 하루 기여 | 먹는 풀 |
|---|---|
| 1–3번 | 1입 |
| 4–9번 | 2입 |
| 10번 이상 | 3입 |

### 2. 풀 7입마다 양털이 1뭉치 생겨요

| 모은 양털 | 먹은 풀 | 생기는 것 |
|---|---|---|
| 1뭉치 | 7입 | 모자 |
| 3뭉치 | 21입 | 양말 |
| 4뭉치마다 | 28입마다 | 새 양 |
| 26뭉치 | 182입 | 전부 무지개색 |

양털은 써도 줄지 않고, 옷은 새 양이 물려 입어요. 매일 기여하지 않아도 되고, 쉬어도 옷은 뺏지 않아요.

### 3. 새 양은 15마리 중에서 뽑혀요

| | Milky | Smudgy | Toasty | Dusty | Inky |
|---|---|---|---|---|---|
| **Lump** (동글양) | 24% | 15% | 9% | 9% | 3% 📦 |
| **Loaf** (네모양) | 10% | 6% | 4% | 4% | 1% 🛸 |
| **Noodle** (목긴양) | 6% | 4% | 2% 📦 | 2% 📦 | 1% 🛸 |

- 📦와 🛸는 귀한 양이에요. [잔디밭](#잔디밭)에서 택배와 UFO로 와요.
- 한 번 만난 양은 계속 내 양이에요. `pixel`과 `felt`에서는 [대표 양](#대표-양)으로 고를 수 있어요.
- 이미 만난 양은 다시 안 나오고, 남은 양의 확률이 그만큼 올라가요. 15마리를 다 만나면 그때부터는 만났던 양이 다시 놀러 와요.
- 뽑히는 순서는 아이디로 정해져서, `pixel`, `felt`, 잔디밭에서 모두 같아요.
- 오래 쉬어도 양은 떠나지 않아요.
- `classic`은 양이 한 종류라서 새 양이 와도 모습이 같아요.

### 4. 설치하기 4주 전부터 세요

처음 설치하면 지난 4주의 기여까지 먹고 시작해요. 그 뒤로는 해가 바뀌어도 풀, 양털, 옷, 만난 양이 그대로 이어져요.

세기 시작한 날은 양 그림 파일 안에 적혀 있어요. 그림 파일을 지우면 처음부터 다시 세고, 지운 파일을 되돌리면 이어져요. `output`을 바꿀 때는 그림 파일도 같이 옮겨 주세요.

## 양 고르기

`style`로 양을 골라요. 규칙은 모두 같아요.

| `style` | 나오는 양 |
|---|---|
| `classic` | 이름표를 걸고 들판에 서 있는 양이에요. 안 적으면 이 양이 나와요 |
| `pixel` | 점으로 그린 도트 양 15마리 중 하나예요. 건초에 올라가고, 언덕을 구르고, 물고기에 놀라고, 배경마다 하는 행동이 달라요 |
| `felt` | 돌아다니며 풀을 뜯고 노는 펠트 양 15마리 중 하나예요 |

`pixel`과 `felt`는 배경이 네 가지예요. `background`로 고르고, 안 적으면 날마다 바뀌어요.

`pixel`

<table>
<tr>
<td width="50%"><code>field</code> (들판)<br><img src="docs/images/pixel-field.svg" alt="들판에 있는 네모난 갈색 도트 양" width="100%"></td>
<td width="50%"><code>ranch</code> (목장)<br><img src="docs/images/pixel-ranch.svg" alt="목장에 있는 얼굴이 까만 동그란 도트 양" width="100%"></td>
</tr>
<tr>
<td width="50%"><code>hill</code> (언덕)<br><img src="docs/images/pixel-hill.svg" alt="언덕 앞에 있는 목이 긴 도트 양" width="100%"></td>
<td width="50%"><code>pond</code> (연못가)<br><img src="docs/images/pixel-pond.svg" alt="연못가에 있는 까맣고 동그란 도트 양" width="100%"></td>
</tr>
</table>

`felt`

<table>
<tr>
<td width="50%"><code>field</code> (들판)<br><img src="docs/images/felt-field.svg" alt="들판에 있는 네모난 갈색 펠트 양" width="100%"></td>
<td width="50%"><code>ranch</code> (목장)<br><img src="docs/images/felt-ranch.svg" alt="목장에 있는 얼굴이 까만 동그란 펠트 양" width="100%"></td>
</tr>
<tr>
<td width="50%"><code>hill</code> (언덕)<br><img src="docs/images/felt-hill.svg" alt="언덕 앞에 있는 목이 긴 펠트 양" width="100%"></td>
<td width="50%"><code>pond</code> (연못가)<br><img src="docs/images/felt-pond.svg" alt="연못가에 있는 까맣고 동그란 펠트 양" width="100%"></td>
</tr>
</table>

```yaml
- uses: munwalk/git-baack@v1
  with:
    style: felt
    background: ranch
```

### 대표 양

목장에는 가장 나중에 만난 양이 나와요. 다른 양을 세우고 싶으면 `favorite`에 이름을 적어요. `pixel`과 `felt`에서 돼요.

```yaml
- uses: munwalk/git-baack@v1
  with:
    style: pixel
    favorite: toasty loaf
```

쓸 수 있는 이름은 15개예요.

| Lump (동글양) | Loaf (네모양) | Noodle (목긴양) |
|---|---|---|
| `milky lump` | `milky loaf` | `milky noodle` |
| `smudgy lump` | `smudgy loaf` | `smudgy noodle` |
| `toasty lump` | `toasty loaf` | `toasty noodle` |
| `dusty lump` | `dusty loaf` | `dusty noodle` |
| `inky lump` | `inky loaf` | `inky noodle` |

내가 만난 양은 Actions 탭에서 가장 최근 실행을 누르면 볼 수 있고, 거기 있는 줄을 그대로 복사해서 넣어도 돼요. `favorite: random`이라고 적으면 만난 양이 날마다 돌아가며 나와요. 아직 못 만난 양을 적으면, 만날 때까지 가장 나중에 만난 양이 나와요.

## 잔디밭

최근 26주의 기여 잔디를 도트 양이 뜯어 먹는 그림도 있어요.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/grass-dark.svg">
  <img src="docs/images/grass.svg" alt="언덕에서 다른 양들이 쉬는 동안 도트 양이 기여 잔디를 뜯는 그림" width="100%">
</picture>

- 많이 기여한 날일수록 풀이 높이 자라요.
- 양털 네 뭉치가 모이면 지금 양은 언덕으로 올라가고 새 양이 와요. Lump는 털뭉치에서 나오고, Loaf는 굴러서, Noodle은 낙하산을 타고 와요.
- 쉬면 언덕의 양까지 모두 꼬질꼬질해지고, 오래 쉬면 다 같이 삐져요.

`picture`로 골라요. `sheep`은 양 그림만, `grass`는 잔디밭만, `both`는 둘 다 만들어요. 안 적으면 `sheep`이에요.

```yaml
- uses: munwalk/git-baack@v1
  with:
    picture: both
```

잔디밭은 파일이 따로 생겨요. 프로필 `README.md`에 아래를 추가해요.

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./sheep-grass-dark.svg">
  <img src="./sheep-grass.svg" alt="git-baack 잔디밭" width="100%">
</picture>
```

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

3. 그 저장소의 `README.md`에 아래를 추가해요.

   ```html
   <picture>
     <source media="(prefers-color-scheme: dark)" srcset="./sheep-dark.svg">
     <img src="./sheep.svg" alt="git-baack" width="100%">
   </picture>
   ```

4. **Actions → git-baack → Run workflow**를 눌러 첫 양을 불러와요. 그다음부터는 알아서 바뀌어요.

## 설정

모두 안 적어도 돼요. 적을 때는 `with:` 아래에 넣어요.

| 이름 | 기본값 | 설명 |
|---|---|---|
| `username` | 저장소 주인 | 누구의 기여를 볼지 |
| `picture` | `sheep` | 만들 그림. `sheep`(양), `grass`(잔디밭), `both`(둘 다) 중 하나 |
| `style` | `classic` | 양 버전. `classic`, `pixel`, `felt` 중 하나 |
| `background` | `random` | 도트와 펠트의 배경. `random`(날마다 바뀜), `field`, `ranch`, `hill`, `pond` 중 하나 |
| `favorite` | 가장 나중에 만난 양 | 도트와 펠트에서 목장에 세울 양. `toasty loaf`처럼 만난 양의 이름을 적거나, `random`(날마다 바뀜)을 적어요 |
| `name` | `username` | 이름표에 적을 이름. `classic`에서만 보여요. 길면 두 줄로 나누고, 25자부터는 줄여요 |
| `timezone` | `UTC` | 오늘을 정하는 시간대 |
| `color` | `navy` | 옷 색. `green`, `mustard`, `navy`, `pink`, `purple`, `sky` 중 하나 |
| `output` | `sheep.svg` | 낮 그림을 저장할 위치. 밤 그림은 확장자 앞에 `-dark`가 붙고, 잔디밭은 `-grass`와 `-grass-dark`가 붙어요 |
| `token` | `${{ github.token }}` | 기여를 읽을 때 쓰는 토큰 |

## 안 될 때

- **커밋했는데 그대로예요.** 양은 하루에 한 번 바뀌고, GitHub 예약 실행은 늦을 수 있어요. 급하면 Actions 탭에서 직접 실행해요.
- **비공개 저장소에 커밋한 건 안 쳐줘요.** 프로필에서 [비공개 기여 표시](https://docs.github.com/ko/account-and-profile/how-tos/contribution-settings/manage-visibility-settings-for-private-contributions-and-achievements)를 켜요.
- **풀을 덜 먹은 것 같아요.** 기본 토큰은 잔디에 보이는 기여를 다 받지 못할 때가 있어서 조금 적게 셀 수 있어요. 먹은 풀과 양털은 Actions 실행 화면에 나와요.
- **양이 처음으로 돌아갔어요.** 그림 파일을 지웠거나 `output`을 바꾸면 처음부터 다시 세요. 예전 그림 파일을 되돌려요.
- **오래 쉬었더니 양이 멈췄어요.** 공개 저장소에 60일 동안 활동이 없으면 GitHub이 예약 실행을 꺼요. Actions 탭에서 다시 켜요.
- **푸시가 안 돼요.** 워크플로에 `contents: write`가 있는지 확인해요.

## 라이선스

코드는 [MIT](LICENSE), Gaegu 글꼴은 [SIL Open Font License](assets/font/OFL.txt)예요.
