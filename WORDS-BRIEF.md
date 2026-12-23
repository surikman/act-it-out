# Word list brief

Party game like Activity: one player picks a word and mimes or describes it, the others guess.
Players are Slovak, English and Russian speakers, so every entry is the SAME concept in three languages.

File `js/words/<category>.js`, UTF-8, one entry per line:

```js
GAME.addWords("animals", [
["elephant","slon","слон",1],
["to milk a cow","dojiť kravu","доить корову",2],
]);
```

Order: English, Slovak, Russian, level.

Rules
- 250 entries. Every one must be realistically showable with the body or gestures by an ordinary adult in 1-2 minutes. If you cannot picture how to mime it, leave it out. No filler such as 15 near-identical species or synonyms.
- Known to ordinary people in all three languages. No brands, no real people, nothing vulgar.
- Same meaning in all three. Where a word is ambiguous (bat, crane, bow), pick wording that is clear in each language, or skip it.
- Natural, idiomatic, correctly spelled words that native speakers use, not literal translations. Slovak with full diacritics, and Slovak rather than Czech (raňajky not snídaně, uhorka not okurka). Russian in Cyrillic only, no Latin lookalike letters.
- Lowercase unless grammar requires otherwise. Nouns in nominative singular (plural if natural: glasses). Verbs in the infinitive, English with "to". No articles.
- Only letters, digits, spaces, hyphens, and apostrophes in English/Slovak. No parentheses, slashes or commas. Max 34 characters, ideally 1-3 words.
- No duplicates within the file in any of the languages. Stay in your category's scope so other files do not collide.

Level = how hard it is to get others to guess it:
1 instantly mimed (elephant, to sleep) · 2 easy with a little thought (barber, to iron) · 3 needs several clues (lighthouse, jealousy) · 4 hard (hibernation, tax inspector) · 5 very hard or abstract, still possible (gravity, deja vu)
Target split about 20% / 25% / 25% / 18% / 12%. Rate honestly; levels drive points and time.

Finish: run `node scripts/check-words.mjs <category>` until it reports 0 problems, then reread your whole file once as a native-speaker proofreader of Slovak and Russian and fix mistakes.
