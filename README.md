<h1 align="center"><picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="docs/images/title-still-dark.webp"><source media="(prefers-reduced-motion: reduce)" srcset="docs/images/title-still.webp"><source media="(prefers-color-scheme: dark)" srcset="docs/images/title-dark.webp"><img src="docs/images/title.webp" alt="git-baack" width="490"></picture></h1>

English | [한국어](README.ko.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./sheep-dark.svg">
  <img src="./sheep.svg" alt="munwalk's sheep today" width="100%">
</picture>

A sheep that lives in your GitHub profile README. When you commit, it eats grass and grows wool.<br>
When you stop, it gets grubby, and after a long break it turns its back on you. **Git baa-ck to work!**

It is a GitHub Action, so there is no server and no sign-up. It looks at your contributions once a day and redraws the picture.

## Pick a picture

**Today's sheep** and **the grass** are two separate features.<br>
Use one, or use both. Click a picture to read more.

<table>
<tr>
<td width="50%"><a href="#todays-sheep"><picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="docs/images/button-sheep-still-dark.webp"><source media="(prefers-reduced-motion: reduce)" srcset="docs/images/button-sheep-still.webp"><source media="(prefers-color-scheme: dark)" srcset="docs/images/button-sheep-dark.webp"><img src="docs/images/button-sheep.webp" alt="Today's sheep in the classic, pixel and felt styles" width="100%"></picture></a></td>
<td width="50%"><a href="#the-grass"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/button-grass-dark.svg"><img src="docs/images/button-grass.svg" alt="A pixel sheep eating the grass on a contribution graph" width="100%"></picture></a></td>
</tr>
<tr>
<td align="center"><a href="#todays-sheep"><b>Today's sheep</b></a><br>One sheep, as it is today.<br>Choose a style and a background.<br><code>picture: sheep</code> (default)</td>
<td align="center"><a href="#the-grass"><b>The grass</b></a><br>A sheep eats your contribution graph.<br>Always in pixel style.<br><code>picture: grass</code></td>
</tr>
</table>

To use both, write `picture: both`.

### Day and night

People using GitHub's light theme see the day picture, and people using the dark theme see the night one.<br>
It doesn't depend on the time of day. Both pictures are made for you, so there is nothing to set.

<table>
<tr>
<th width="50%">Light theme: day</th>
<th width="50%">Dark theme: night</th>
</tr>
<tr>
<td width="50%"><img src="docs/images/classic-day.svg" alt="A felt sheep standing in a meadow by day" width="100%"></td>
<td width="50%"><img src="docs/images/classic-night.svg" alt="A felt sheep standing in a meadow at night" width="100%"></td>
</tr>
</table>

**For both pictures:** [How your sheep grows](#how-your-sheep-grows) · [Install](#install) · [Settings](#settings) · [Troubleshooting](#troubleshooting)

---

## Today's sheep

A big picture of one sheep, as it is today. Choose how it looks with `style`.

| `style` | Look | Sheep | Backgrounds | Moves |
|---|---|---|---|---|
| `classic` (default) | A felt sheep with a name tag | One kind | Four for **each season** | Stands and looks around. On summer days a butterfly lands on its head |
| `pixel` | A pixel art sheep | 15 | Four | Depend on **the background** |
| `felt` | A cut-and-stitched felt sheep | 15 | Four | Depend on **the sheep's shape** |

Choose the background with `background`.<br>
Leave it out and it changes every day, never the same one two days in a row. `classic` only uses the meadows of the current season.

### Seasonal meadows in `classic`

There are four meadows for each season. Set `background` to one of these.

| `background` | Meadow |
|---|---|
| `random` (default) | A new meadow every day, within the season. `christmas` only appears in December |
| `season` | One meadow for each season, marked `season` below |
| A meadow name | That meadow all year |

<table>
<tr>
<th colspan="4" align="left">Spring (March–May)</th>
</tr>
<tr valign="top">
<td width="25%"><img src="docs/images/classic-wildflower.webp" alt="A felt sheep in a wildflower meadow" width="100%"><br><code>wildflower</code><br>Wildflowers (<code>season</code>)</td>
<td width="25%"><img src="docs/images/classic-cherry.webp" alt="A felt sheep in a meadow with cherry trees" width="100%"><br><code>cherry</code><br>Cherry blossoms</td>
<td width="25%"><img src="docs/images/classic-sprout.webp" alt="A felt sheep in a meadow with new leaves" width="100%"><br><code>sprout</code><br>New leaves</td>
<td width="25%"><img src="docs/images/classic-canola.webp" alt="A felt sheep in a canola meadow" width="100%"><br><code>canola</code><br>Canola flowers</td>
</tr>
<tr>
<th colspan="4" align="left">Summer (June–August)</th>
</tr>
<tr valign="top">
<td width="25%"><img src="docs/images/classic-cloud.webp" alt="A felt sheep in a meadow under fluffy clouds" width="100%"><br><code>cloud</code><br>Fluffy clouds (<code>season</code>)</td>
<td width="25%"><img src="docs/images/classic-green.webp" alt="A felt sheep in a green meadow" width="100%"><br><code>green</code><br>Green meadow</td>
<td width="25%"><img src="docs/images/classic-forest.webp" alt="A felt sheep in a deep green meadow" width="100%"><br><code>forest</code><br>Deep green woods</td>
<td width="25%"><img src="docs/images/classic-daisy.webp" alt="A felt sheep in a daisy meadow" width="100%"><br><code>daisy</code><br>White daisies</td>
</tr>
<tr>
<th colspan="4" align="left">Autumn (September–November)</th>
</tr>
<tr valign="top">
<td width="25%"><img src="docs/images/classic-colorful.webp" alt="A felt sheep in a meadow in mixed autumn colors" width="100%"><br><code>colorful</code><br>Mixed autumn colors (<code>season</code>)</td>
<td width="25%"><img src="docs/images/classic-maple.webp" alt="A felt sheep in a meadow with red maples" width="100%"><br><code>maple</code><br>Red maples</td>
<td width="25%"><img src="docs/images/classic-ginkgo.webp" alt="A felt sheep in a meadow with yellow ginkgos" width="100%"><br><code>ginkgo</code><br>Yellow ginkgos</td>
<td width="25%"><img src="docs/images/classic-brown.webp" alt="A felt sheep in a brown meadow" width="100%"><br><code>brown</code><br>Brown meadow</td>
</tr>
<tr>
<th colspan="4" align="left">Winter (December–February)</th>
</tr>
<tr valign="top">
<td width="25%"><img src="docs/images/classic-frost.webp" alt="A felt sheep in a frosty meadow" width="100%"><br><code>frost</code><br>Frost (<code>season</code>)</td>
<td width="25%"><img src="docs/images/classic-snow.webp" alt="A felt sheep in a snowy meadow" width="100%"><br><code>snow</code><br>Snow</td>
<td width="25%"><img src="docs/images/classic-christmas.webp" alt="A felt sheep in a snowy meadow with Christmas trees" width="100%"><br><code>christmas</code><br>Christmas trees</td>
<td width="25%"><img src="docs/images/classic-sunset.webp" alt="A felt sheep in a snowy meadow at sunset" width="100%"><br><code>sunset</code><br>Sunset</td>
</tr>
</table>

Petals fall in spring, leaves in autumn and snow in winter. In summer, butterflies come by day and fireflies by night.<br>
The season follows your `timezone`, so it is reversed in southern countries such as Australia.

### `pixel` and `felt` side by side

Both have the same 15 sheep with the same odds. A yellow tag marks a rare one.

<table>
<tr>
<th width="50%"><code>pixel</code></th>
<th width="50%"><code>felt</code></th>
</tr>
<tr valign="top">
<td width="50%"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/flock-pixel-dark.svg"><img src="docs/images/flock-pixel.svg" alt="The 15 pixel sheep and their odds. Lump: Milky 24%, Smudgy 15%, Toasty 9%, Dusty 9%, Inky 3%. Loaf: 10%, 6%, 4%, 4%, 1%. Noodle: 6%, 4%, 2%, 2%, 1%" width="100%"></picture></td>
<td width="50%"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/flock-felt-dark.svg"><img src="docs/images/flock-felt.svg" alt="The 15 felt sheep and their odds. Lump: Milky 24%, Smudgy 15%, Toasty 9%, Dusty 9%, Inky 3%. Loaf: 10%, 6%, 4%, 4%, 1%. Noodle: 6%, 4%, 2%, 2%, 1%" width="100%"></picture></td>
</tr>
<tr valign="top">
<td width="50%"><b>Moves depend on the background</b><ul><li><b>Meadow</b>: grazes, jumps, runs around, lies down</li><li><b>Ranch</b>: eats hay, jumps, climbs the hay, lies down</li><li><b>Hill</b>: grazes, watches the far-off sheep, rolls down the hill, wriggles on its back</li><li><b>Pond</b>: looks at its reflection, drinks, gets startled by a fish, lies down</li></ul></td>
<td width="50%"><b>Moves depend on the shape</b><ul><li><b>Lump</b> (round): stares into space</li><li><b>Loaf</b> (square): flops onto its back</li><li><b>Noodle</b> (long-necked): gets a butterfly on its head, or a firefly at night</li><li><b>All of them</b>: graze, run around or jump, one of the three each day</li></ul></td>
</tr>
<tr valign="top">
<td width="50%"><code>field</code><br><img src="docs/images/pixel-field.svg" alt="A pixel sheep in a meadow" width="100%"></td>
<td width="50%"><code>field</code><br><img src="docs/images/felt-field.svg" alt="A felt sheep in a meadow" width="100%"></td>
</tr>
<tr valign="top">
<td width="50%"><code>ranch</code><br><img src="docs/images/pixel-ranch.svg" alt="A pixel sheep on a ranch" width="100%"></td>
<td width="50%"><code>ranch</code><br><img src="docs/images/felt-ranch.svg" alt="A felt sheep on a ranch" width="100%"></td>
</tr>
<tr valign="top">
<td width="50%"><code>hill</code><br><img src="docs/images/pixel-hill.svg" alt="A pixel sheep by a hill" width="100%"></td>
<td width="50%"><code>hill</code><br><img src="docs/images/felt-hill.svg" alt="A felt sheep by a hill" width="100%"></td>
</tr>
<tr valign="top">
<td width="50%"><code>pond</code><br><img src="docs/images/pixel-pond.svg" alt="A pixel sheep by a pond" width="100%"></td>
<td width="50%"><code>pond</code><br><img src="docs/images/felt-pond.svg" alt="A felt sheep by a pond" width="100%"></td>
</tr>
</table>

A sulky sheep sits with its back turned on any background and only peeks over its shoulder now and then.<br>
A `felt` Noodle lies down with its neck stretched out on the ground.

### Choose a favorite

The newest sheep you met is the one in the picture.<br>
In `pixel` and `felt`, you can show another one you have met by putting its name in `favorite`.

```yaml
style: pixel
favorite: toasty loaf
```

| Lump (round) | Loaf (square) | Noodle (long-necked) |
|---|---|---|
| `milky lump` | `milky loaf` | `milky noodle` |
| `smudgy lump` | `smudgy loaf` | `smudgy noodle` |
| `toasty lump` | `toasty loaf` | `toasty noodle` |
| `dusty lump` | `dusty loaf` | `dusty noodle` |
| `inky lump` | `inky loaf` | `inky noodle` |

- With `favorite: random`, the sheep you have met take turns, a different one every day.
- If you name one you haven't met yet, the newest sheep stays until it arrives.
- To see which ones you have met, open the latest run in the Actions tab. Each sheep there has a line you can copy.

### Add today's sheep

Under `with:` in your workflow:

```yaml
picture: sheep # optional, this is the default
style: felt
background: ranch
```

In your profile `README.md`:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./sheep-dark.svg">
  <img src="./sheep.svg" alt="git-baack today's sheep" width="100%">
</picture>
```

[↑ Back to the two pictures](#pick-a-picture)

---

## The grass

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/grass-dark.svg"><img src="docs/images/grass.svg" alt="A pixel sheep eating the grass on a contribution graph" width="100%"></picture>

The last six months of your contribution graph become a field, and a sheep wanders around eating it.

1. Grass grows on the days you contributed. The more you did, the darker the grass and the longer the sheep eats.
2. After 7 mouthfuls, a ball of wool flies to the boxes at the top right.
3. When all four boxes are full, that sheep climbs the hill and a new one arrives.
4. When the grass is gone, the sheep wanders around, flops onto its back and takes a nap.

When you rest, the whole flock gets grubby, even the sheep on the hill. After 7 days they all sit with their backs turned.

If you commit a lot, the sheep eats only the latest 56 mouthfuls, and older grass is shown as already eaten. So is grass from before [the day counting starts](#5-counting-starts-4-weeks-before-you-install). The picture covers six months, but the boxes hold all the wool you have saved up so far.

The sheep appear in the order you met them. Your favorite doesn't change the grass.

### How new sheep arrive

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/rule-arrive-en-dark.svg"><img src="docs/images/rule-arrive-en.svg" alt="Sheep with 1% odds come by UFO and those with 2–3% come in a crate. At 4% or more, a Lump pops out of a ball of wool, a Loaf rolls down a hill and a Noodle comes by parachute" width="100%"></picture>

The odds are the ones in [the picture of all 15 sheep](#pixel-and-felt-side-by-side).

### Add the grass

Under `with:` in your workflow:

```yaml
picture: grass # or both, to keep today's sheep too
```

In your profile `README.md`:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./sheep-grass-dark.svg">
  <img src="./sheep-grass.svg" alt="git-baack grass" width="100%">
</picture>
```

[↑ Back to the two pictures](#pick-a-picture)

---

## How your sheep grows

The rules are the same for today's sheep and the grass, so if you use both you see the same sheep in the same clothes. If you [choose a favorite](#choose-a-favorite), only today's sheep changes. `classic` has only one kind of sheep, so a new one looks the same.

Pull requests, issues and reviews count as contributions too, not only commits.

### 1. It eats grass and grows wool

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/rule-grass-en-dark.svg"><img src="docs/images/rule-grass-en.svg" alt="In a day, 1–3 contributions make 1 mouthful of grass, 4–9 make 2, and 10 or more make 3. Every 7 mouthfuls make a ball of wool, and wool brings clothes and new sheep" width="100%"></picture>

It eats at most 3 mouthfuls a day. The days don't have to be in a row.

### 2. Wool turns into clothes

| Wool | Grass | What you get |
|---|---|---|
| 1 ball | 7 mouthfuls | A hat |
| 3 balls | 21 mouthfuls | Socks |
| Every 4 balls | Every 28 mouthfuls | A new sheep |
| 26 balls | 182 mouthfuls | Everything in rainbow |

Wool is never used up. Your sheep keeps its clothes when you rest, and each new sheep gets them next.

### 3. Every 4 balls of wool bring a new sheep

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/rule-flock-en-dark.svg"><img src="docs/images/rule-flock-en.svg" alt="You meet your first sheep when you install. Save up 4 balls of wool and one you haven't met is drawn. It arrives and gets the clothes, and it keeps going" width="100%"></picture>

There are 15 sheep: three shapes in five colors. The odds for the first draw are in [the picture of all 15 sheep](#pixel-and-felt-side-by-side).

- Every sheep you meet is yours to keep.
- Each sheep you meet leaves the draw, so the odds of the rest go up. The longer you keep going, the easier it is to meet a rare one.
- Once you have met all 15, old friends come back to visit.
- Your username decides the order. Running it again doesn't change it.

### 4. Its mood changes when you rest

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/rule-mood-en-dark.svg"><img src="docs/images/rule-mood-en.svg" alt="At 0–1 days since your last contribution the sheep is fluffy, or shorn if that day made a ball of wool. At 2–3 days it is dusty, at 4–6 dirty and at 7 or more sulky. One contribution makes it fluffy again" width="100%"></picture>

Your sheep never leaves, however long you rest.

### 5. Counting starts 4 weeks before you install

Your sheep starts with the last 4 weeks of contributions already eaten. From then on, grass, wool, clothes and the sheep you have met all carry over from year to year.

The start date is kept inside the picture files. If you delete them, counting starts over, and restoring them brings everything back. When you change `output`, move the picture files too.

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

3. Pick a picture and add it to that repository's `README.md`. You can copy the code from [Add today's sheep](#add-todays-sheep) or [Add the grass](#add-the-grass).
4. Go to **Actions → git-baack → Run workflow** to get your first sheep. After that it updates by itself.

## Settings

All of them are optional. Put them under `with:`.

```yaml
- uses: munwalk/git-baack@v1
  with:
    timezone: America/New_York
    picture: both
    style: felt
    background: ranch
    color: mustard
```

**For both pictures**

| Name | Default | What it does |
|---|---|---|
| `picture` | `sheep` | `sheep` (today's sheep), `grass` or `both` |
| `username` | Repository owner | Whose contributions to look at |
| `timezone` | `UTC` | Time zone that decides what "today" is and which season it is |
| `color` | `navy` | Color of the clothes: `green`, `mustard`, `navy`, `pink`, `purple` or `sky` |
| `output` | `sheep.svg` | Where to save the picture.<br>Before the extension, night pictures get `-dark` and the grass gets `-grass` |
| `token` | `${{ github.token }}` | Token used to read contributions |

**Only for today's sheep**

| Name | Default | What it does |
|---|---|---|
| `style` | `classic` | `classic`, `pixel` or `felt` |
| `background` | `random` | `random` changes every day.<br>`pixel` and `felt`: `random`, `field`, `ranch`, `hill` or `pond`<br>`classic`: `random`, `season` or [a meadow name](#seasonal-meadows-in-classic) |
| `favorite` | The newest sheep | Which sheep you have met to show in `pixel` and `felt`.<br>A name such as `toasty loaf`, or `random` for a different one every day |
| `name` | `username` | Name on the tag, only in `classic`.<br>Long names wrap to two lines, and from 25 characters they are cut short |

## Troubleshooting

- **I committed but nothing changed.**<br>
  The sheep updates once a day, and GitHub can start scheduled runs late. To update it now, run the workflow from the Actions tab.
- **My private commits don't count.**<br>
  Turn on [private contributions](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings/manage-visibility-settings-for-private-contributions-and-achievements) on your profile.
- **My sheep ate less than it should have.**<br>
  The default token doesn't always get every contribution your graph shows, so the count can be slightly lower. The Actions run page shows how much grass and wool the sheep has.
- **My sheep started over.**<br>
  Counting starts over when the picture files are deleted or `output` changes. Restore the old picture files.
- **The sheep stopped updating after a long break.**<br>
  GitHub turns off scheduled workflows in public repositories after 60 days without activity. Turn it back on in the Actions tab.
- **The push fails.**<br>
  Check that the workflow has `contents: write`.

## License

The code is [MIT](LICENSE). The Gaegu font is under the [SIL Open Font License](assets/font/OFL.txt).
