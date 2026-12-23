// Game rules and the word registry. Works in the browser and in Node (scripts/check-words.mjs).
// Words store only a difficulty level; points and time come from the tables below.
globalThis.GAME = {
  categories: [
    { id: "animals",    name: "Animals",            icon: "🐾" },
    { id: "food",       name: "Food & Drink",       icon: "🍕" },
    { id: "home",       name: "Home & Clothes",     icon: "🛋️" },
    { id: "jobs",       name: "Jobs & Characters",  icon: "🧑‍🚒" },
    { id: "sports",     name: "Sports & Hobbies",   icon: "⚽" },
    { id: "actions",    name: "Actions",            icon: "🏃" },
    { id: "places",     name: "Places & Nature",    icon: "🏔️" },
    { id: "transport",  name: "Transport & Tech",   icon: "🚀" },
    { id: "feelings",   name: "Body & Feelings",    icon: "😱" },
    { id: "situations", name: "Situations & Ideas", icon: "🎬" }
  ],
  // index = difficulty level 1..5 (index 0 unused)
  levels: [null, "Easy", "Medium", "Tricky", "Hard", "Insane"],
  points: [0, 5, 8, 11, 15, 20],
  bonusSeconds: [0, 0, 15, 30, 45, 60],
  defaults: { goal: 100, baseSeconds: 60, players: 4, choices: 10 },
  words: [],
  // rows: [english, slovak, russian, level]
  addWords(cat, rows) {
    for (const [en, sk, ru, d] of rows) this.words.push({ cat, en, sk, ru, d });
  }
};
