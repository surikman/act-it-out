# Act It Out!

A party game for 2-12 players and one phone. Pick a word, act it out, and collect points when the others guess it. The faster the guess, the more points: the time is split into 5 equal parts worth 5/5, 4/5, 3/5, 2/5 and 1/5 of the word's points. Each "Next 10 words" takes 1/5 off the points for that turn. A word that was acted out never comes up again on that phone, unless it is brought back on the setup screen. The first player to reach the goal wins.

Play: https://surikman.github.io/act-it-out/

The interface is in English. Every word is shown in English, Slovak and Russian. The game is a PWA: add it to the home screen (iPhone: Share, then Add to Home Screen) and it also works offline.

There is no build and no server, only static files.

## Files

| Path | Content |
|---|---|
| `index.html`, `css/styles.css` | Page shell and look, including dark mode |
| `js/config.js` | Categories, points and extra time per level, default settings |
| `js/words/*.js` | Words, one file per category |
| `js/engine.js` | Rules: drawing words, scores, ranking, undo |
| `js/figure.js` | The mime figure (SVG) |
| `js/app.js` | Screens, timer, sound, saving |
| `sw.js`, `manifest.webmanifest`, `icons/`, `fonts/` | PWA and the Rubik font (OFL) |

## Words

One entry is `["english","slovak","russian",level]`, with level 1 (easy) to 5 (insane). Check the files with:

```sh
node scripts/check-words.mjs
```

A new category needs an entry in `js/config.js`, a `<script>` in `index.html` and its id in `WORDS` in `sw.js`.

## Release

Before every deploy that changes files, run:

```sh
scripts/bump-version.sh
```

It raises `VERSION` and updates `index.html` and `sw.js`, so phones download the new files and drop the old cache.

## Shared origin

Other games run on the same origin. Every `localStorage` key and cache name starts with `actitout-`, and the service worker deletes only caches with that prefix.
