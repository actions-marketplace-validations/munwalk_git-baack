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
| 0~1일 | **뽀송**<br><img src="docs/images/fluffy.svg" alt="Freshly committed!라고 말하는 뽀송한 양" width="420"> |
| 2~3일 | **먼지**<br><img src="docs/images/dusty.svg" alt="Where'd ewe go?라고 말하는 먼지 묻은 양" width="420"> |
| 4~6일 | **꼬질**<br><img src="docs/images/dirty.svg" alt="I need a commit...이라고 말하는 꼬질꼬질한 양" width="420"> |
| 7일 이상 | **삐짐**<br><img src="docs/images/sulky.svg" alt="등을 돌리고 Git baa-ck to work!라고 말하는 삐진 양" width="420"> |
| 0~1일이고, 올해 커밋한 날이 7의 배수 | **털 깎음**<br><img src="docs/images/shorn.svg" alt="Fresh cut!이라고 말하는 털 깎은 양" width="420"> |

아무리 삐졌어도 한 번만 커밋하면 다시 뽀송해져요.

## 옷 얻는 법

커밋한 날은 기여가 하나라도 있는 날이에요. PR, 이슈, 리뷰도 쳐요. 커밋한 날이 7일 모일 때마다 양털 한 뭉치가 생기고, 연속이 아니어도 돼요.

| 양털 뭉치 | 올해 커밋한 날 | 생기는 옷 |
|---|---|---|
| 1 | 7 | 모자 |
| 3 | 21 | 양말 |
| 26 | 182 | 전부 무지개색 |

쉬어도 옷은 뺏지 않아요. **털과 옷은 매년 1월 1일에 0부터 다시 시작해요.**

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
| `name` | `username` | 이름표에 적을 이름. 길면 두 줄로 나누고, 25자부터는 줄여요 |
| `timezone` | `UTC` | 오늘을 정하는 시간대 |
| `color` | `navy` | 옷 색. `green`, `mustard`, `navy`, `pink`, `purple`, `sky` 중 하나 |
| `output` | `sheep.svg` | 낮 그림을 저장할 위치. 밤 그림은 확장자 앞에 `-dark`가 붙어요 |
| `token` | `${{ github.token }}` | 기여를 읽을 때 쓰는 토큰 |

## 안 될 때

- **커밋했는데 그대로예요.** 양은 하루에 한 번 바뀌고, GitHub 예약 실행은 늦을 수 있어요. 급하면 Actions 탭에서 직접 실행해요.
- **비공개 저장소에 커밋한 건 안 쳐줘요.** 프로필에서 [비공개 기여 표시](https://docs.github.com/ko/account-and-profile/how-tos/contribution-settings/manage-visibility-settings-for-private-contributions-and-achievements)를 켜요.
- **잔디보다 날 수가 적어요.** 기본 토큰은 잔디에 보이는 기여를 다 받지 못할 때가 있어서 조금 적게 셀 수 있어요. 양이 센 날 수는 Actions 실행 화면에 나와요.
- **오래 쉬었더니 양이 멈췄어요.** 공개 저장소에 60일 동안 활동이 없으면 GitHub이 예약 실행을 꺼요. Actions 탭에서 다시 켜요.
- **푸시가 안 돼요.** 워크플로에 `contents: write`가 있는지 확인해요.

## 라이선스

코드는 [MIT](LICENSE), Gaegu 글꼴은 [SIL Open Font License](assets/font/OFL.txt)예요.
