// Game rules without any UI: word pool, drawing 10 words, scores and ranking.
// Works in the browser and in Node (globalThis.Engine).
(function(){
"use strict";
var G = globalThis.GAME;

// Short stable id of a word (FNV-1a, 5 base36 characters). It depends on the English text only,
// so ids survive edits and reordering of the word files.
function id(w){
  var s = w.en.toLowerCase(), h = 2166136261;
  for(var i=0;i<s.length;i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ("0000" + ((h>>>0) % 60466176).toString(36)).slice(-5);
}
function valid(w){
  return !!w && typeof w.en==="string" && !!w.en && !!w.sk && !!w.ru && w.d>=1 && w.d<=5 && w.d%1===0;
}
// Words of the selected categories, each word only once.
function pool(cats){
  var seen = {}, out = [];
  (G.words || []).forEach(function(w){
    if(!valid(w) || cats.indexOf(w.cat)<0) return;
    var k = id(w);
    if(seen[k]) return;
    seen[k] = 1; out.push(w);
  });
  return out;
}
function fresh(cats, played){ var gone = new Set(played||[]); return pool(cats).filter(function(w){ return !gone.has(id(w)); }); }
function shuffle(a){
  for(var i=a.length-1;i>0;i--){ var j = Math.floor(Math.random()*(i+1)), t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}

/* Adds up to n words from cands to out: always the level that has the fewest words so far,
   inside it words not seen in recent games, and among those the least used category. */
function pick(cands, n, out, seenAt){
  var levels = {1:[],2:[],3:[],4:[],5:[]};
  shuffle(cands.slice()).forEach(function(w){ levels[w.d].push(w); });
  var count = function(f){ return out.filter(f).length; };
  while(out.length < n){
    var open = shuffle([1,2,3,4,5].filter(function(d){ return levels[d].length; }));
    if(!open.length) return;
    var d = open.map(function(l){ return [count(function(w){ return w.d===l; }), l]; })
                .sort(function(a,b){ return a[0]-b[0]; })[0][1];
    var list = levels[d];
    var best = list.filter(function(w){ return !(id(w) in seenAt); });
    if(!best.length){ // all seen before: choose from the half seen longest ago
      best = list.slice().sort(function(a,b){ return seenAt[id(a)]-seenAt[id(b)]; }).slice(0, Math.max(5, Math.ceil(list.length/2)));
    }
    var perCat = {};
    out.forEach(function(w){ perCat[w.cat] = (perCat[w.cat]||0)+1; });
    var w = best.reduce(function(a,b){ return (perCat[b.cat]||0) < (perCat[a.cat]||0) ? b : a; });
    list.splice(list.indexOf(w), 1);
    out.push(w);
  }
}

// Draws the next words for the game and marks them as used. seen = ids from recent games, oldest first.
// played = ids of words somebody already acted out: they never come back, even if that means fewer than
// 10 words. Only when nothing else is left at all, the played ones are used again.
function draw(game, seen, played){
  var n = G.defaults.choices, all = fresh(game.cats, played), out = [];
  if(!all.length) all = pool(game.cats);
  var seenAt = {}; (seen||[]).forEach(function(k,i){ seenAt[k] = i; });
  var used = new Set(game.used), prev = new Set((game.offer||[]).map(id));
  var has = function(w){ return out.indexOf(w)>=0; };
  pick(all.filter(function(w){ return !used.has(id(w)); }), n, out, seenAt);
  if(out.length < n){ // everything was shown: start over, but not with the words just on screen
    game.used = [];
    pick(all.filter(function(w){ return !has(w) && !prev.has(id(w)); }), n, out, seenAt);
    pick(all.filter(function(w){ return !has(w); }), n, out, seenAt);
  }
  out.sort(function(a,b){ return a.d-b.d; });
  game.used = game.used.concat(out.map(id));
  // copies, so a saved game does not depend on the word files
  game.offer = out.map(function(w){ return {cat:w.cat, en:w.en, sk:w.sk, ru:w.ru, d:w.d}; });
  return game.offer;
}

function create(s, first){
  return {v:1, names:s.names.slice(), goal:s.goal, base:s.base, cats:s.cats.slice(),
          first:first||0, cur:first||0, phase:"pass", offer:[], word:null, deadline:0, total:0, used:[], log:[]};
}
function points(w){ return G.points[w.d]; }
// The faster the guess, the more points: the time is split into 5 equal parts worth 5/5, 4/5, 3/5, 2/5
// and 1/5 of the word's points. A guess at the very last moment (left = 0) still gets 1/5.
var STEPS = 5;
// Every "Next 10 words" in a turn takes another 1/5 off the word's points, down to 1/5.
function worth(game, w){ return Math.max(1, Math.round(points(w)*(STEPS-Math.min(game.skips||0, STEPS-1))/STEPS)); }
function skip(game){ game.skips = (game.skips||0)+1; }
function earned(game, w, left){
  var total = game.total;
  var part = total>0 ? Math.ceil(STEPS*Math.min(left,total)/total) : STEPS;
  return Math.max(1, Math.round(worth(game,w)*Math.max(1,part)/STEPS));
}
function seconds(game, w){ return game.base + G.bonusSeconds[w.d]; }

// Sound to play when s seconds are left. Long turns (90 s+) get a cue at 30 s, all others only
// at 10 s, then 3, 2, 1. Nothing in between, so the clock does not distract the performer.
function cue(total, s){
  if(s===30 && total>=90) return "half";
  if(s===10 && total>=20) return "ten";
  return s>=1 && s<=3 ? "tick" : null;
}

// Scores come only from the log, so undo = remove the last entry.
function scores(game, log){
  var s = game.names.map(function(){ return 0; });
  (log||game.log).forEach(function(r){ s[r.p] += r.pts; });
  return s;
}
// Ranking, ties share a rank (1, 1, 3). move: places gained (+) or lost (-) in the last turn.
function ranking(game){
  var now = scores(game), before = scores(game, game.log.slice(0,-1)), last = game.log[game.log.length-1];
  var rank = function(list, p){ return 1 + list.filter(function(x){ return x>list[p]; }).length; };
  var started = before.some(function(x){ return x>0; });
  return now.map(function(score, p){
    var turns = game.log.filter(function(r){ return r.p===p; });
    return {p:p, score:score, rank:rank(now,p), move: started ? rank(before,p)-rank(now,p) : 0,
            gain: last && last.p===p ? last.pts : 0, before: before[p],
            turns:turns.length, ok:turns.filter(function(r){ return r.ok; }).length};
  }).sort(function(a,b){ return a.rank-b.rank || a.p-b.p; });
}
// Closes the turn. left = milliseconds left on the clock (kept for undo).
function finish(game, ok, left){
  game.log.push({p:game.cur, w:game.word, ok:ok, pts: ok ? earned(game, game.word, left) : 0, left:Math.max(0,left), total:game.total, skips:game.skips||0});
  game.offer = []; game.word = null; game.deadline = 0;
  game.phase = scores(game)[game.cur] >= game.goal ? "win" : "result";
}
function next(game){ game.cur = (game.cur+1) % game.names.length; game.skips = 0; game.phase = "pass"; }
// Back to the moment before the last result: the clock continues with the time that was left.
function undo(game, now){
  var r = game.log.pop();
  if(!r) return;
  game.cur = r.p; game.word = r.w; game.total = r.total; game.skips = r.skips||0; game.offer = [];
  game.deadline = now + r.left;
  game.phase = r.left>0 ? "act" : "ask";
}

globalThis.Engine = {id:id, pool:pool, fresh:fresh, draw:draw, create:create, points:points, earned:earned, worth:worth, skip:skip, STEPS:STEPS, seconds:seconds, cue:cue,
  scores:scores, ranking:ranking, finish:finish, next:next, undo:undo};
})();
