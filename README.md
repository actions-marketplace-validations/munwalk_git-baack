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
| 0–1, on every 7th commit day of the year | **Freshly shorn**<br><img src="docs/images/shorn.svg" alt="A freshly shorn sheep saying: Fresh cut!" width="420"> |

One commit is enough to make a sulky sheep fluffy again.

## Clothes

A commit day is any day with at least one contribution. Pull requests, issues and reviews count too. Every 7 commit days give one ball of wool, and they don't have to be in a row.

| Balls of wool | Commit days this year | Your sheep gets |
|---|---|---|
| 1 | 7 | A hat |
| 3 | 21 | Socks |
| 26 | 182 | Everything in rainbow |

Taking a break never costs your sheep its clothes. **Wool and clothes start again from zero every January 1.**

## Styles

Choose a sheep with `style`. Moods and clothes work the same way in all of them.

| `style` | Your sheep |
|---|---|
| `classic` | One sheep standing in a meadow, with your name on its tag. This is the default |
| `pixel` | One of 15 dot-drawn sheep. What it does depends on the background: it climbs the hay, rolls down the hill or gets startled by a fish. Your username decides which one, so it is always the same sheep |
| `felt` | One of 15 cut-and-stitched felt sheep that walk around, graze and play. Your username decides which one, so it is always the same sheep |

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
| `style` | `classic` | Which sheep to draw: `classic`, `pixel` or `felt` |
| `background` | `random` | Background for `pixel` and `felt`: `random` (a new one every day), `field`, `ranch`, `hill` or `pond` |
| `name` | `username` | Name on the tag, only in `classic`. Long names wrap to two lines, and from 25 characters they are cut short |
| `timezone` | `UTC` | Time zone that decides what "today" is |
| `color` | `navy` | Color of the clothes: `green`, `mustard`, `navy`, `pink`, `purple` or `sky` |
| `output` | `sheep.svg` | Where to save the day picture. The night picture gets `-dark` before the extension |
| `token` | `${{ github.token }}` | Token used to read contributions |

## Troubleshooting

- **I committed but nothing changed.** The sheep updates once a day, and GitHub can start scheduled runs late. To update it now, run the workflow from the Actions tab.
- **My private commits don't count.** Turn on [private contributions](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings/manage-visibility-settings-for-private-contributions-and-achievements) on your profile.
- **The sheep counts fewer days than my graph.** The default token doesn't always get every contribution your graph shows, so the count can be slightly lower. The Actions run page shows the number the sheep used.
- **The sheep stopped updating after a long break.** GitHub turns off scheduled workflows in public repositories after 60 days without activity. Turn it back on in the Actions tab.
- **The push fails.** Check that the workflow has `contents: write`.

## License

The code is [MIT](LICENSE). The Gaegu font is under the [SIL Open Font License](assets/font/OFL.txt).
