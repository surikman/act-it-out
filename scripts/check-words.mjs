#!/usr/bin/env node
// Validates js/words/*.js. Usage: node scripts/check-words.mjs [category]
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const only = process.argv[2];
const ctx = vm.createContext({});
const load = f => vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx, { filename: f });
load("js/config.js");
const GAME = vm.runInContext("GAME", ctx);
const errors = [];
for (const { id } of GAME.categories) {
  if (only && id !== only) continue;
  const f = `js/words/${id}.js`;
  if (!fs.existsSync(path.join(root, f))) { errors.push(`missing ${f}`); continue; }
  const n = GAME.words.length;
  load(f);
  if (GAME.words.slice(n).some(w => w.cat !== id)) errors.push(`${f}: wrong category id`);
}
const norm = s => String(s).toLowerCase().replace(/ё/g, "е").trim();
const seen = { en: new Map(), sk: new Map(), ru: new Map() };
const stats = {};
for (const w of GAME.words) {
  const at = `${w.cat}: ${w.en} | ${w.sk} | ${w.ru}`;
  if (!/^[A-Za-zÀ-ÿ0-9' -]+$/.test(w.en || "")) errors.push(`bad en   ${at}`);
  if (!/^[A-Za-zÀ-ž0-9' -]+$/.test(w.sk || "")) errors.push(`bad sk   ${at}`);
  if (!/^[А-Яа-яЁё0-9 -]+$/.test(w.ru || "")) errors.push(`bad ru   ${at}`);
  for (const l of ["en", "sk", "ru"]) if ((w[l] || "").length > 34 || w[l] !== (w[l] || "").trim()) errors.push(`length/space ${l} ${at}`);
  if (![1, 2, 3, 4, 5].includes(w.d)) errors.push(`bad level ${at}`);
  for (const l of ["en", "sk", "ru"]) {
    const k = norm(w[l]);
    if (seen[l].has(k)) errors.push(`dup ${l}   ${at}   <-> ${seen[l].get(k)}`);
    else seen[l].set(k, at);
  }
  (stats[w.cat] ??= [0, 0, 0, 0, 0, 0])[w.d]++;
  stats[w.cat][0]++;
}
console.log("category     total   L1   L2   L3   L4   L5");
for (const [c, s] of Object.entries(stats)) console.log(c.padEnd(11), ...s.map(n => String(n).padStart(4)));
console.log(`total ${GAME.words.length}, problems ${errors.length}`);
errors.forEach(e => console.log(" -", e));
process.exit(errors.length ? 1 : 0);
