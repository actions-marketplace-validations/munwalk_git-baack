# git-baack

English | [한국어](README.ko.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./sheep-dark.svg">
  <img src="./sheep.svg" alt="munwalk's sheep today" width="100%">
</picture>

A felt sheep that lives in your GitHub profile README. Commit and it stays fluffy. Stop and it gets grubby, then turns its back on you. **Git baa-ck to work!**

It is a GitHub Action, so there is no server and no sign-up. It redraws the sheep once a day from your contribution graph.

## Moods

| Days since your last contribution | Your sheep |
|---|---|
| 0–1 | **Fluffy**<br><img src="docs/images/fluffy.svg" alt="A fluffy sheep saying: Freshly committed!" width="420"> |
| 2–3 | **Dusty**<br><img src="docs/images/dusty.svg" alt="A dusty sheep saying: Where'd ewe go?" width="420"> |
| 4–6 | **Dirty**<br><img src="docs/images/dirty.svg" alt="A dirty sheep saying: I need a commit..." width="420"> |
| 7 or more | **Sulky**<br><img src="docs/images/sulky.svg" alt="A sulky sheep with its back turned, saying: Git baa-ck to work!" width="420"> |
| 0–1, if your last contribution day made a ball of wool | **Freshly shorn**<br><img src="docs/images/shorn.svg" alt="A freshly shorn sheep saying: Fresh cut!" width="420"> |

One commit is enough to make a sulky sheep fluffy again.

## How your sheep grows

Contribute and your sheep eats grass. The more it eats, the more wool it grows. Pull requests, issues and reviews count too.

### 1. Contributions feed your sheep

| Contributions in a day | Grass eaten |
|---|---|
| 1–3 | 1 mouthful |
| 4–9 | 2 mouthfuls |
| 10 or more | 3 mouthfuls |

### 2. Every 7 mouthfuls make a ball of wool

| Wool | Grass | What you get |
|---|---|---|
| 1 ball | 7 mouthfuls | A hat |
| 3 balls | 21 mouthfuls | Socks |
| Every 4 balls | Every 28 mouthfuls | A new sheep |
| 26 balls | 182 mouthfuls | Everything in rainbow |

Wool is never used up, and each new sheep wears the clothes you already have. The days don't have to be in a row, and taking a break never costs your sheep its clothes.

### 3. Each new sheep is one of 15

| | Milky | Smudgy | Toasty | Dusty | Inky |
|---|---|---|---|---|---|
| **Lump** (round) | 24% | 15% | 9% | 9% | 3% 📦 |
| **Loaf** (square) | 10% | 6% | 4% | 4% | 1% 🛸 |
| **Noodle** (long-necked) | 6% | 4% | 2% 📦 | 2% 📦 | 1% 🛸 |

- 📦 and 🛸 mark the rare ones. On the [grass](#grass) they arrive in a crate or by UFO.
- Every sheep you meet is yours to keep. In `pixel` and `felt` you can choose [which one to show](#favorite-sheep).
- A sheep you have met won't be drawn again, so the odds of the others go up. Once you have met all 15, old friends come back to visit.
- Your username decides the order, so it is the same in `pixel`, `felt` and the grass picture.
- Your sheep never leaves, however long you rest.
- `classic` has only one kind of sheep, so a new one looks the same.

### 4. Counting starts 4 weeks before you install

Your sheep starts with the last 4 weeks of contributions already eaten. From then on, grass, wool, clothes and the sheep you have met all carry over from year to year.

The start date is kept inside the sheep picture files. If you delete them, counting starts over, and restoring them brings everything back. When you change `output`, move the picture files too.

## Styles

Choose a sheep with `style`. The rules are the same in all of them.

| `style` | Your sheep |
|---|---|
| `classic` | One sheep standing in a meadow, with your name on its tag. This is the default |
| `pixel` | One of 15 dot-drawn sheep. What it does depends on the background: it climbs the hay, rolls down the hill or gets startled by a fish |
| `felt` | One of 15 cut-and-stitched felt sheep that walk around, graze and play |

`pixel` and `felt` have the same four backgrounds. Choose one with `background`, or leave it out to get a new one every day.

`pixel`

<table>
<tr>
<td width="50%"><code>field</code> (meadow)<br><img src="docs/images/pixel-field.svg" alt="A square brown pixel sheep in a meadow" width="100%"></td>
<td width="50%"><code>ranch</code> (ranch)<br><img src="docs/images/pixel-ranch.svg" alt="A round pixel sheep with a dark face on a ranch" width="100%"></td>
</tr>
<tr>
<td width="50%"><code>hill</code> (hill)<br><img src="docs/images/pixel-hill.svg" alt="A long-necked pixel sheep in front of a hill" width="100%"></td>
<td width="50%"><code>pond</code> (pond)<br><img src="docs/images/pixel-pond.svg" alt="A round black pixel sheep by a pond" width="100%"></td>
</tr>
</table>

`felt`

<table>
<tr>
<td width="50%"><code>field</code> (meadow)<br><img src="docs/images/felt-field.svg" alt="A square brown felt sheep in a meadow" width="100%"></td>
<td width="50%"><code>ranch</code> (ranch)<br><img src="docs/images/felt-ranch.svg" alt="A round felt sheep with a dark face on a ranch" width="100%"></td>
</tr>
<tr>
<td width="50%"><code>hill</code> (hill)<br><img src="docs/images/felt-hill.svg" alt="A long-necked felt sheep in front of a hill" width="100%"></td>
<td width="50%"><code>pond</code> (pond)<br><img src="docs/images/felt-pond.svg" alt="A round black felt sheep by a pond" width="100%"></td>
</tr>
</table>

```yaml
- uses: munwalk/git-baack@v1
  with:
    style: felt
    background: ranch
```

### Favorite sheep

The newest sheep you met is the one in the picture. To show another one, put its name in `favorite`. This works in `pixel` and `felt`.

```yaml
- uses: munwalk/git-baack@v1
  with:
    style: pixel
    favorite: toasty loaf
```

These are the 15 names.

| Lump (round) | Loaf (square) | Noodle (long-necked) |
|---|---|---|
| `milky lump` | `milky loaf` | `milky noodle` |
| `smudgy lump` | `smudgy loaf` | `smudgy noodle` |
| `toasty lump` | `toasty loaf` | `toasty noodle` |
| `dusty lump` | `dusty loaf` | `dusty noodle` |
| `inky lump` | `inky loaf` | `inky noodle` |

To see which ones you have met, open the latest run in the Actions tab. Each sheep there has a line you can copy. With `favorite: random`, the sheep you have met take turns, a different one every day. If you name one you haven't met yet, the newest sheep stays until it arrives.

## Grass

There is also a picture of a pixel sheep eating the last 26 weeks of your contribution graph.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/grass-dark.svg">
  <img src="docs/images/grass.svg" alt="A pixel sheep eating a contribution graph, with other sheep on the hill" width="100%">
</picture>

- The more you contributed that day, the taller the grass.
- After four balls of wool, your sheep climbs the hill and a new one arrives. A Lump pops out of the wool, a Loaf rolls in and a Noodle comes by parachute.
- When you rest, the whole flock gets grubby, even the sheep on the hill. Rest too long and they all sulk.

Choose with `picture`: `sheep` draws only the sheep, `grass` only the grass, and `both` draws the two. The default is `sheep`.

```yaml
- uses: munwalk/git-baack@v1
  with:
    picture: both
```

The grass is saved in its own files. Add this to your profile `README.md`:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./sheep-grass-dark.svg">
  <img src="./sheep-grass.svg" alt="git-baack grass" width="100%">
</picture>
```

## Install

1. Open your profile repository, the public one named after your username (`you/you`). [Create it](https://docs.github.com/en/account-and-profile/how-tos/profile-customization/managing-your-profile-readme) if you don't have one.
2. Add `.github/workflows/sheep.yml`:

   ```yaml
   name: git-baack
   on:
     schedule:
       - cron: "17 8 * * *" # in UTC. Pick a time soon after your midnight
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
             timezone: America/New_York # your time zone
   ```

3. Add this to the repository's `README.md`:

   ```html
   <picture>
     <source media="(prefers-color-scheme: dark)" srcset="./sheep-dark.svg">
     <img src="./sheep.svg" alt="git-baack" width="100%">
   </picture>
   ```

4. Go to **Actions → git-baack → Run workflow** to get your first sheep. After that it updates by itself.

## Settings

All of them are optional. Put them under `with:`.

| Name | Default | What it does |
|---|---|---|
| `username` | Repository owner | Whose contributions to look at |
| `picture` | `sheep` | What to draw: `sheep`, `grass` or `both` |
| `style` | `classic` | Which sheep to draw: `classic`, `pixel` or `felt` |
| `background` | `random` | Background for `pixel` and `felt`: `random` (a new one every day), `field`, `ranch`, `hill` or `pond` |
| `favorite` | The newest sheep | Which sheep you have met to show in `pixel` and `felt`, such as `toasty loaf`, or `random` for a different one every day |
| `name` | `username` | Name on the tag, only in `classic`. Long names wrap to two lines, and from 25 characters they are cut short |
| `timezone` | `UTC` | Time zone that decides what "today" is |
| `color` | `navy` | Color of the clothes: `green`, `mustard`, `navy`, `pink`, `purple` or `sky` |
| `output` | `sheep.svg` | Where to save the day picture. The night picture gets `-dark` before the extension, and the grass gets `-grass` and `-grass-dark` |
| `token` | `${{ github.token }}` | Token used to read contributions |

## Troubleshooting

- **I committed but nothing changed.** The sheep updates once a day, and GitHub can start scheduled runs late. To update it now, run the workflow from the Actions tab.
- **My private commits don't count.** Turn on [private contributions](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings/manage-visibility-settings-for-private-contributions-and-achievements) on your profile.
- **My sheep ate less than it should have.** The default token doesn't always get every contribution your graph shows, so the count can be slightly lower. The Actions run page shows how much grass and wool the sheep has.
- **My sheep started over.** Counting starts over when the picture files are deleted or `output` changes. Restore the old picture files.
- **The sheep stopped updating after a long break.** GitHub turns off scheduled workflows in public repositories after 60 days without activity. Turn it back on in the Actions tab.
- **The push fails.** Check that the workflow has `contents: write`.

## License

The code is [MIT](LICENSE). The Gaegu font is under the [SIL Open Font License](assets/font/OFL.txt).
