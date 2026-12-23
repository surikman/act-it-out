// Act It Out! – screens, timer, sound and saving. Rules are in js/engine.js.
(function(){
"use strict";
var G = globalThis.GAME, E = globalThis.Engine;
var KEY = {settings:"actitout-settings", game:"actitout-game", seen:"actitout-seen", played:"actitout-played", tip:"actitout-install-tip"};
var MIN = 2, MAX = 12, NAME_MAX = 16, SEEN_MAX = 3000;
var COLORS = ["#c2255c","#1a5fb4","#22763a","#c2410c","#6d3bd1","#0b6f83","#a21caf","#8a5a00","#3b5bdb","#b42318","#4d7c0f","#52525b"];
var app = document.getElementById("app");

/* ---------- Storage ---------- */
function read(k){ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } }
function write(k, v){ try{ if(v===null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }

var settings = {n:G.defaults.players, names:[], goal:G.defaults.goal, base:G.defaults.baseSeconds,
                off:[], sound:true};   // off = switched-off categories, so new categories start on
(function(){
  var s = read(KEY.settings);
  if(!s || typeof s!=="object") return;
  var num = function(v, lo, hi, def){ return typeof v==="number" && v>=lo && v<=hi ? v : def; };
  settings.n = num(s.n, MIN, MAX, settings.n);
  settings.goal = num(s.goal, 20, 500, settings.goal);
  settings.base = num(s.base, 15, 300, settings.base);
  if(Array.isArray(s.names)) settings.names = s.names.slice(0,MAX).map(function(x){ return String(x||"").slice(0,NAME_MAX); });
  if(Array.isArray(s.off)) settings.off = s.off;
  settings.sound = s.sound!==false;
})();
function saveSettings(){ write(KEY.settings, settings); }

var PHASES = ["pass","pick","word","act","ask","result","win"];
var game = null;
(function(){
  var g = read(KEY.game);
  if(g && g.v===1 && Array.isArray(g.names) && g.names.length>=MIN && Array.isArray(g.log) && Array.isArray(g.used) &&
     PHASES.indexOf(g.phase)>=0 && (g.word || ["word","act","ask"].indexOf(g.phase)<0)) game = g;
})();
function saveGame(){ write(KEY.game, game); }

// Ids of words shown in recent games, 5 characters each, oldest first.
function readSeen(){ var s = read(KEY.seen); return typeof s==="string" ? (s.match(/.{5}/g) || []) : []; }
function markSeen(words){
  var ids = words.map(E.id);
  var list = readSeen().filter(function(k){ return ids.indexOf(k)<0; }).concat(ids).slice(-SEEN_MAX);
  write(KEY.seen, list.join(""));
}

// Ids of words somebody already acted out on this phone. They are never offered again, in any game.
function readPlayed(){ var s = read(KEY.played); return typeof s==="string" ? (s.match(/.{5}/g) || []) : []; }
function markPlayed(words){
  var list = readPlayed(), had = new Set(list);
  words.map(E.id).forEach(function(k){ if(!had.has(k)){ had.add(k); list.push(k); } });
  write(KEY.played, list.join(""));
}
if(game) markPlayed(game.log.map(function(r){ return r.w; }));   // games started before version 4

/* ---------- DOM helpers ---------- */
// Text always goes through text nodes, so names can contain anything.
function h(tag, props){
  var el = document.createElement(tag);
  Object.keys(props||{}).forEach(function(k){
    var v = props[k];
    if(v===null || v===undefined || v===false) return;
    if(k.slice(0,2)==="on") el.addEventListener(k.slice(2), v);
    else if(k==="style") Object.keys(v).forEach(function(p){ el.style.setProperty(p, v[p]); });
    else if(k==="value") el.value = v;
    else el.setAttribute(k, v===true ? "" : v);
  });
  (function add(list){ list.forEach(function(c){
    if(Array.isArray(c)) add(c);
    else if(c!==null && c!==undefined && c!==false) el.append(c);
  }); })([].slice.call(arguments, 2));
  return el;
}
function fig(pose){ var d = h("div", {class:"figure"}); d.innerHTML = globalThis.figureSVG(pose); return d; }
function btn(cls, label, fn, props){ return h("button", Object.assign({type:"button", class:"btn "+cls, onclick:fn}, props||{}), label); }
function name(p){ return game.names[p]; }
function color(p){ return COLORS[p % COLORS.length]; }
function cat(w){ return G.categories.find(function(c){ return c.id===w.cat; }) || {name:"", icon:""}; }
// Font size so that no part of a word breaks in the middle and long texts take about 2 lines (3 on tall phones).
function fit(text, max, min){
  var longest = Math.max.apply(null, text.split(/[\s-]+/).map(function(t){ return t.length; }));
  var width = Math.min(window.innerWidth, 520) - 56;
  var lines = window.innerHeight<700 ? 2 : 3;
  return Math.max(min, Math.min(max, Math.floor(width/(longest*0.66)), Math.floor(width*lines/((text.length+4*(lines-1))*0.62)))) + "px";
}

// Ignore taps right after the screen changed, so a double tap never presses the next screen's button.
var lockUntil = 0;
document.addEventListener("click", function(e){
  if(e.detail!==0 && performance.now()<lockUntil){ e.stopPropagation(); e.preventDefault(); }
}, true);

function show(screen, bg, nodes, focus){
  closeSheet();
  clearInterval(ticker);
  if(screen!=="act") letSleep();
  document.body.dataset.screen = screen;
  document.body.classList.remove("hurry", "peeking");
  document.body.style.setProperty("--screen", bg || "var(--bg)");
  app.replaceChildren.apply(app, nodes);
  window.scrollTo(0,0);
  lockUntil = performance.now() + 400;
  themeColor();
  if(focus!==false){ var t = app.querySelector("h1"); if(t){ t.tabIndex = -1; t.focus({preventScroll:true}); } }
}
function themeColor(){ document.getElementById("themeColor").content = getComputedStyle(document.body).backgroundColor; }
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", themeColor);

/* ---------- Dialogs ---------- */
var sheet = document.getElementById("sheet");
function openSheet(nodes){ sheet.replaceChildren.apply(sheet, nodes); if(!sheet.open) sheet.showModal(); sheet.scrollTop = 0; lockUntil = performance.now()+300; }
function closeSheet(){ if(sheet.open) sheet.close(); }
sheet.addEventListener("click", function(e){ if(e.target===sheet) closeSheet(); });
function confirmSheet(title, text, yes, fn){
  openSheet([h("h2",{},title), h("p",{class:"muted"},text),
    h("div",{class:"stack"}, btn("bad", yes, fn), btn("soft", "Cancel", closeSheet))]);
}
function scoreSheet(){
  var log = game.log.slice().reverse();
  openSheet([
    h("h2",{},"Scores"),
    h("p",{class:"muted"}, "First to " + game.goal + " points wins." + (game.phase==="act" ? " The clock is still running." : "")),
    board(false),
    log.length ? h("h3",{},"Turns so far") : null,
    log.length ? h("ul",{class:"log"}, log.map(function(r){
      return h("li",{}, h("span",{}, name(r.p)+": "+r.w.en), h("b",{}, r.ok ? "+"+r.pts : "0")); })) : null,
    h("div",{class:"stack sheetend"}, btn("main","Back to the game",closeSheet), btn("soft","Quit game",askQuit))
  ].filter(Boolean));
}
function askQuit(){
  confirmSheet("Quit this game?", "All scores will be lost. Names and settings stay saved.", "Quit game", function(){
    game = null; saveGame(); renderSetup();
  });
}

/* ---------- Sound, vibration, wake lock ---------- */
// iPhone, mainly as a Home Screen app: "playback" makes sound work in silent mode too, and an audio context
// that was in the background may stay silent for good, so the next tap replaces it with a new one.
var audio = null, stale = false;
function unlockAudio(){
  if(!settings.sound) return;
  unlockPlayer();
  try{
    if(navigator.audioSession) navigator.audioSession.type = "playback";
    var AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    if(audio && (stale || audio.state==="closed")){ var old = audio; audio = null; if(old.state!=="closed") old.close().catch(function(){}); }
    stale = false;
    if(!audio){
      audio = new AC();
      var src = audio.createBufferSource(); src.buffer = audio.createBuffer(1,1,22050); src.connect(audio.destination); src.start(0);
    }
    if(audio.state!=="running"){
      var ctx = audio;
      ctx.resume().catch(function(){});
      setTimeout(function(){ if(audio===ctx && ctx.state!=="running") stale = true; }, 700);
    }
  }catch(e){}
}
document.addEventListener("visibilitychange", function(){
  if(document.visibilityState!=="visible"){ stale = !!audio; playerReady = false; }
  else if(audio && audio.state!=="running") audio.resume().catch(function(){});
});
document.addEventListener("touchend", unlockAudio, true);
document.addEventListener("pointerup", unlockAudio, true);   // after a reload any tap unlocks sound again
document.addEventListener("click", unlockAudio, true);
// Notes: [frequency, start in s, length in s, wave, volume]
function playNotes(notes){
  if(!settings.sound || !audio) return;
  if(audio.state!=="running"){   // still waking up: play as soon as it runs, but not if that takes too long
    var ctx = audio, asked = Date.now();
    ctx.resume().then(function(){ if(audio===ctx && ctx.state==="running" && Date.now()-asked<600) playNotes(notes); }).catch(function(){});
    return;
  }
  notes.forEach(function(n){
    var t = audio.currentTime + n[1], o = audio.createOscillator(), g = audio.createGain();
    o.type = n[3]||"square"; o.frequency.value = n[0];
    g.gain.setValueAtTime(n[4]||0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t+n[2]);
    o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t+n[2]);
  });
}

// Web Audio stays silent in the iPhone Home Screen app, so there the same notes are rendered
// to a WAV file and played by an ordinary audio element.
function isIOS(){ return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1); }
function isInstalled(){ return navigator.standalone===true || matchMedia("(display-mode: standalone)").matches; }
var player = isIOS() && isInstalled() ? new Audio() : null, playerReady = false, wavs = {};
function wav(notes){
  var rate = 22050, len = notes.reduce(function(m,n){ return Math.max(m, n[1]+n[2]); }, 0) + 0.05, count = Math.ceil(len*rate);
  var v = new DataView(new ArrayBuffer(44+count*2)), text = function(at, t){ for(var i=0;i<t.length;i++) v.setUint8(at+i, t.charCodeAt(i)); };
  text(0,"RIFF"); v.setUint32(4,36+count*2,true); text(8,"WAVEfmt "); v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true);
  v.setUint32(24,rate,true); v.setUint32(28,rate*2,true); v.setUint16(32,2,true); v.setUint16(34,16,true); text(36,"data"); v.setUint32(40,count*2,true);
  var mix = new Float32Array(count);
  notes.forEach(function(n){
    var vol = n[4]||0.15, from = Math.floor(n[1]*rate), size = Math.floor(n[2]*rate);
    for(var i=0;i<size;i++){
      var phase = (n[0]*i/rate)%1, wave = n[3]==="sawtooth" ? 2*phase-1 : phase<0.5 ? 1 : -1;
      mix[from+i] += wave*vol*Math.pow(0.001/vol, i/size);
    }
  });
  for(var i=0;i<count;i++) v.setInt16(44+i*2, Math.max(-1,Math.min(1,mix[i]))*32767, true);
  var bytes = new Uint8Array(v.buffer), bin = "";
  for(i=0;i<bytes.length;i++) bin += String.fromCharCode(bytes[i]);
  return "data:audio/wav;base64," + btoa(bin);
}
function unlockPlayer(){   // the first play() must happen inside a tap
  if(!player || playerReady || !player.paused) return;
  player.src = wavs.silent = wavs.silent || wav([[440,0,.05,"square",.0011]]);
  player.play().then(function(){ playerReady = true; }).catch(function(){});
}
function play(id){
  if(!settings.sound) return;
  if(!player){ playNotes(NOTES[id]); return; }
  player.src = wavs[id] = wavs[id] || wav(NOTES[id]);
  player.play().then(function(){ playerReady = true; }).catch(function(e){ if(e.name!=="AbortError"){ playerReady = false; playNotes(NOTES[id]); } });
}
var NOTES = {
  start: [[440,0,.12],[660,.13,.12],[880,.26,.25]],
  tick:  [[1175,0,.07,"square",.18]],
  half:  [[587,0,.18]],                  // 30 seconds left: one soft note
  ten:   [[784,0,.12],[784,.18,.16]],    // 10 seconds left: two notes
  end:   [[220,0,.35,"sawtooth",.3],[165,.3,.35,"sawtooth",.3],[110,.6,.7,"sawtooth",.3]],
  good:  [[523,0,.12],[659,.1,.12],[784,.2,.25]],
  win:   [523,523,523,659,784,659,784,1047].map(function(f,i){ return [f, i*.14, i===7 ? .7 : .16, "square", .18]; })
};
function buzz(p){ try{ if(navigator.vibrate) navigator.vibrate(p); }catch(e){} }

var wake = null, wakeWanted = false;
function stayAwake(){
  wakeWanted = true;
  if(wake || !("wakeLock" in navigator) || document.visibilityState!=="visible") return;
  navigator.wakeLock.request("screen").then(function(l){
    if(!wakeWanted || wake){ l.release(); return; }
    wake = l; l.addEventListener("release", function(){ if(wake===l) wake = null; });
  }).catch(function(){});
}
function letSleep(){ wakeWanted = false; if(wake){ wake.release().catch(function(){}); wake = null; } }

/* ---------- 1. Setup ---------- */
function wordCount(id){ return E.pool([id]).length; }
function activeCats(){ return G.categories.filter(function(c){ return settings.off.indexOf(c.id)<0 && wordCount(c.id)>0; }).map(function(c){ return c.id; }); }
function stepper(label, note, key, lo, hi, inc, unit, after){
  var out = h("output",{}), less, more;
  var set = function(d){
    settings[key] = Math.max(lo, Math.min(hi, settings[key]+d)); saveSettings(); paint(); if(after) after();
  };
  less = h("button",{type:"button","aria-label":"Less: "+label,onclick:function(){ set(-inc); }},"−");
  more = h("button",{type:"button","aria-label":"More: "+label,onclick:function(){ set(inc); }},"+");
  var paint = function(){ out.textContent = settings[key] + unit; less.disabled = settings[key]<=lo; more.disabled = settings[key]>=hi; };
  paint();
  return h("div",{class:"row"}, h("div",{class:"lbl"},label, note && h("small",{},note)), h("div",{class:"step"},less,out,more));
}
function renderSetup(){
  var names = h("div",{class:"names"}), chips = h("div",{class:"chips"}), info = h("small",{}), msg = h("p",{class:"msg",role:"alert"});
  var start = btn("main big", "Start game", function(){
    if(game && game.phase!=="win") confirmSheet("Start a new game?", "The unfinished game will be deleted.", "Start new game", newGame);
    else newGame();
  });
  var reset = btn("clear bring", "Bring back played words", function(){
    confirmSheet("Bring back played words?", "All "+readPlayed().length+" played words can come up again.", "Bring them back", function(){
      write(KEY.played, null); write(KEY.seen, null); closeSheet(); paintCats();
    });
  });
  function paintNames(){
    names.replaceChildren.apply(names, Array.from({length:settings.n}, function(_,i){
      return h("label",{class:"nm"}, h("span",{class:"dot",style:{"--c":color(i)},"aria-hidden":"true"}, i+1),
        h("input",{type:"text",maxlength:NAME_MAX,placeholder:"Player "+(i+1),"aria-label":"Name of player "+(i+1),value:settings.names[i]||"",
          autocomplete:"off",autocapitalize:"words",spellcheck:"false",enterkeyhint:i<settings.n-1?"next":"done",
          oninput:function(){ settings.names[i] = this.value; saveSettings(); },
          onkeydown:function(e){ if(e.key!=="Enter") return; var all = names.querySelectorAll("input"); if(all[i+1]) all[i+1].focus(); else this.blur(); }}));
    }));
  }
  function paintCats(){
    var on = activeCats();
    chips.replaceChildren.apply(chips, G.categories.map(function(c){
      var active = on.indexOf(c.id)>=0;
      return h("button",{type:"button",class:"chip","aria-pressed":String(active),disabled:!wordCount(c.id),onclick:function(){
        var i = settings.off.indexOf(c.id);
        if(i<0) settings.off.push(c.id); else settings.off.splice(i,1);
        saveSettings(); paintCats();
        var b = chips.children[G.categories.indexOf(c)]; if(b) b.focus({preventScroll:true});
      }}, h("span",{"aria-hidden":"true"},c.icon), " "+c.name);
    }));
    var gone = readPlayed(), n = E.fresh(on, gone).length, total = E.pool(on).length;
    info.textContent = n + " words left" + (n<total ? ", " + (total-n) + " played" : "");
    reset.hidden = !gone.length;
    msg.textContent = !E.pool(G.categories.map(function(c){ return c.id; })).length ? "The words did not load. Connect to the internet and reload."
                    : n ? "" : total ? "All words here were played. Add a category or bring them back." : "Choose at least one category.";
    start.disabled = !n;
  }
  paintNames(); paintCats();
  var soundBtn = h("button",{type:"button",class:"switch",role:"switch","aria-checked":String(settings.sound),"aria-label":"Sound",onclick:function(){
    settings.sound = !settings.sound; saveSettings(); this.setAttribute("aria-checked", String(settings.sound));
    if(settings.sound){ unlockAudio(); setTimeout(function(){ play("tick"); }, 60); }
  }}, h("i",{}));
  var open = game && game.phase!=="win";
  var lead = open ? E.ranking(game)[0] : null;
  show("setup", null, [
    h("header",{class:"hero"}, h("h1",{},"Act It", h("br"), "Out!"), fig("wave")),
    open ? h("section",{class:"panel resume"},
      h("div",{class:"lbl"},"Game in progress", h("small",{}, (game.phase==="result" ? "Next up: "+name((game.cur+1)%game.names.length)+". " : name(game.cur)+"’s turn. ")+
        (lead.score ? name(lead.p)+" leads with "+lead.score+" of "+game.goal+" points." : "No points yet."))),
      btn("main","Resume game",resume)) : null,
    h("ol",{class:"rules"},
      h("li",{},"Take the phone and secretly pick one of 10 words."),
      h("li",{},"Act it out before time runs out. Agree first: mime only, or talking allowed."),
      h("li",{},"If the others guess it, you get the points: all of them for a quick guess, only 1/5 at the last second."),
      h("li",{},"No good word? Next 10 words costs 20% of the points each time.")),
    installTip(),
    h("section",{class:"panel"}, stepper("Players","", "n",MIN,MAX,1,"",paintNames), names),
    h("section",{class:"panel"},
      stepper("Points to win","","goal",20,500,10,""),
      stepper("Base time","Harder words add up to "+G.bonusSeconds[5]+" s","base",15,300,15," s"),
      h("div",{class:"row"}, h("div",{class:"lbl"},"Sound",h("small",{},"Turn the volume up")), h("div",{class:"mini"}, h("button",{type:"button",onclick:function(){ unlockAudio(); setTimeout(function(){ play("ten"); }, 60); }},"Test")), soundBtn)),
    h("section",{class:"panel"},
      h("div",{class:"row"}, h("div",{class:"lbl"},"Categories",info),
        h("div",{class:"mini"},
          h("button",{type:"button",onclick:function(){ settings.off = []; saveSettings(); paintCats(); }},"All"),
          h("button",{type:"button",onclick:function(){ settings.off = G.categories.map(function(c){ return c.id; }); saveSettings(); paintCats(); }},"None"))),
      chips, reset),
    h("p",{class:"ver"},"Version "+(document.documentElement.dataset.version||"")),
    h("div",{class:"bottombar"}, msg, start)
  ].filter(Boolean), false);
}
function installTip(){
  if(!isIOS() || isInstalled() || read(KEY.tip)) return null;
  var tip = h("p",{class:"tip"}, h("span",{},"In Safari, tap Share, then Add to Home Screen. The game opens like an app and works offline."),
    h("button",{type:"button","aria-label":"Close tip",onclick:function(){ write(KEY.tip,1); tip.remove(); }},"×"));
  return tip;
}
function newGame(){
  var names = Array.from({length:settings.n}, function(_,i){ return (settings.names[i]||"").trim() || "Player "+(i+1); });
  game = E.create({names:names, goal:settings.goal, base:settings.base, cats:activeCats()}, 0);
  go("pass");
}

/* ---------- Turn ---------- */
function go(phase){ game.phase = phase; saveGame(); render(); }
function render(){
  ({pass:renderPass, pick:renderPick, word:renderWord, act:renderAct, ask:renderAsk, result:renderResult, win:renderWin})[game.phase]();
}
// Words may be on the next screen, so a resumed game first asks for the right player.
function resume(){ if(game.phase==="pick" || game.phase==="word") renderPass(); else render(); }

function topbar(){
  var p = game.cur;
  return h("div",{class:"topbar"},
    h("div",{class:"who"}, h("span",{class:"dot",style:{"--c":color(p)},"aria-hidden":"true"},p+1),
      h("span",{class:"whoname"}, h("b",{},name(p)), h("small",{}, E.scores(game)[p]+" / "+game.goal, h("span",{class:"unit"}," points")))),
    h("button",{type:"button",class:"tool",onclick:scoreSheet},"Scores"),
    h("button",{type:"button",class:"tool x","aria-label":"Quit game",onclick:askQuit},"×"));
}

/* 2. Pass the phone */
function renderPass(){
  var p = game.cur, waiting = game.phase!=="pass";   // resumed in the middle of a turn
  show("pass", color(p), [topbar(),
    h("div",{class:"center"}, fig("dance"), h("p",{class:"over"},"Pass the phone to"),
      h("h1",{style:{"font-size":fit(name(p),64,30)}}, name(p)),
      h("p",{class:"note"},"Only "+name(p)+" may see the next screen.")),
    h("div",{class:"bottombar"},
      btn("light big", waiting ? "Show my words again" : "Show my words", function(){
        if(waiting){ render(); return; }
        markSeen(E.draw(game, readSeen(), readPlayed())); go("pick");
      }),
      !waiting && game.log.length ? undoBtn() : null)]);
}

/* 3. Pick a word */
function renderPick(){
  var list = h("ul",{class:"words"}, game.offer.map(function(w){
    return h("li",{}, h("button",{type:"button",class:"word",onclick:function(){ game.word = w; go("word"); }},
      h("span",{class:"pts l"+w.d}, h("b",{},E.worth(game,w)), h("small",{},"points")),
      h("span",{class:"langs"}, h("b",{lang:"en"},w.en), h("span",{lang:"sk"},w.sk), h("span",{lang:"ru"},w.ru)),
      h("span",{class:"meta"}, h("b",{},E.seconds(game,w)+" s"), h("small",{},G.levels[w.d]))));
  }));
  var skips = Math.min(game.skips||0, E.STEPS-1), step = 100/E.STEPS;
  show("pick", null, [topbar(), h("h1",{class:"small"},"Pick a word to act out"),
    skips ? h("p",{class:"cost"},"New words cost you "+skips*step+"% of the points this turn.") : null, list,
    h("div",{class:"bottombar"}, btn("soft",["Next "+G.defaults.choices+" words", skips<E.STEPS-1 ? h("small",{class:"costs"},"−"+step+"% points") : null],function(){
      E.skip(game); markSeen(E.draw(game, readSeen(), readPlayed())); go("pick");
    }))].filter(Boolean));
}

/* 4. Think, then start */
function trio(w, big){
  return h("div",{class:"trio"},
    h(big?"h1":"p",{lang:"en",class:"en",style:{"font-size":fit(w.en,big?58:46,24)}},w.en),
    h("p",{lang:"sk",style:{"font-size":fit(w.sk,big?34:29,19)}},w.sk),
    h("p",{lang:"ru",style:{"font-size":fit(w.ru,big?34:29,19)}},w.ru));
}
function renderWord(){
  var w = game.word, c = cat(w), secs = E.seconds(game,w);
  show("word", "var(--l"+w.d+")", [topbar(),
    h("div",{class:"center"}, h("p",{class:"over"}, c.icon+" "+c.name), trio(w,true),
      h("div",{class:"facts"}, h("div",{},h("b",{},E.worth(game,w)),h("small",{},"max points")), h("div",{},h("b",{},secs),h("small",{},"seconds")),
        h("div",{},h("b",{},G.levels[w.d]),h("small",{},"level"))),
      h("p",{class:"note"},"Think as long as you like. The clock starts when you tap Start.")),
    h("div",{class:"bottombar"},
      btn("sun big","Start",function(){
        unlockAudio();
        markPlayed([w]);
        game.total = secs*1000; game.deadline = Date.now()+game.total;
        go("act"); setTimeout(function(){ play("start"); }, 40);
      }),
      btn("clear","Back to the list",function(){ game.word = null; go("pick"); }))]);
}

/* 5. Performing */
var ticker = null;
function left(){ return Math.max(0, Math.min(game.total, game.deadline-Date.now())); }
function renderAct(){
  if(left()<=0){ go("ask"); return; }
  var w = game.word, worth = h("h1",{class:"over"}), num = h("div",{class:"num",role:"timer","aria-label":"Seconds left"}), bar = h("i",{});
  var secret = h("div",{class:"secret"}), hold;
  function peek(on){
    document.body.classList.toggle("peeking", on); hold.classList.toggle("down", on); secret.classList.toggle("open", on);
    secret.replaceChildren(on ? trio(w,false) : h("p",{class:"note"},"The word is hidden so nobody can read it off the screen."));
  }
  hold = h("button",{type:"button",class:"btn soft hold",
    onpointerdown:function(e){ try{ hold.setPointerCapture(e.pointerId); }catch(x){} peek(true); },
    onpointerup:function(){ peek(false); }, onpointercancel:function(){ peek(false); }, onlostpointercapture:function(){ peek(false); },
    onkeydown:function(e){ if((e.key===" "||e.key==="Enter")){ e.preventDefault(); if(!e.repeat) peek(true); } },
    onkeyup:function(){ peek(false); }, onblur:function(){ peek(false); },
    oncontextmenu:function(e){ e.preventDefault(); }}, "Hold to peek");
  peek(false);
  show("act", null, [topbar(),
    h("div",{class:"center"}, worth, num, h("div",{class:"bar"},bar), secret),
    h("div",{class:"bottombar"}, hold, h("div",{class:"pair"},
      btn("bad","Give up",function(){ done(false); }), btn("ok","Guessed!",function(){ done(true); })))]);
  stayAwake();
  var lastSec = null, lastPts = null;
  function tick(){
    if(!game || game.phase!=="act") return;
    var ms = left(), s = Math.ceil(ms/1000);
    if(ms<=0){ timeUp(); return; }
    bar.style.transform = "scaleX("+(ms/game.total)+")";
    var pts = E.earned(game, w, ms);
    if(pts!==lastPts){ lastPts = pts; worth.textContent = "Guessed now: "+pts+(pts===1 ? " point" : " points"); }
    if(s===lastSec) return;
    var cue = lastSec!==null && Engine.cue(game.total/1000, s);
    if(cue){ play(cue); buzz(30); }
    lastSec = s; num.textContent = s;
    if(document.body.classList.toggle("hurry", s<=10)) themeColor();
  }
  tick(); ticker = setInterval(tick, 100); actTick = tick;
}
var actTick = function(){};
function done(ok){
  if(game.phase!=="act") return;
  if(left()<=0){ timeUp(); return; }
  finish(ok, left());
}
function timeUp(){
  var fresh = Date.now()-game.deadline < 2000;
  go("ask");
  if(fresh){ play("end"); buzz([200,100,400]); document.body.classList.add("flash"); setTimeout(function(){ document.body.classList.remove("flash"); }, 900); }
}
document.addEventListener("visibilitychange", function(){
  if(document.visibilityState!=="visible"){ var b = app.querySelector(".hold.down"); if(b) b.dispatchEvent(new Event("pointercancel")); return; }
  if(game && document.body.dataset.screen==="act"){ stayAwake(); actTick(); }
});

/* Time's up */
function renderAsk(){
  show("ask", "var(--alarm)", [topbar(),
    h("div",{class:"center"}, fig("shrug"), h("h1",{class:"shout"},"Time’s up!"), h("p",{class:"ask"},"Did they guess it in time? (+"+E.earned(game,game.word,0)+")"), trio(game.word,false)),
    h("div",{class:"bottombar"}, h("div",{class:"pair"},
      btn("dark big","No",function(){ finish(false,0); }), btn("light big","Yes",function(){ finish(true,0); })))]);
}
function finish(ok, ms){
  E.finish(game, ok, ms); saveGame(); render();
  if(game.phase==="win"){ play("win"); buzz([100,60,100,60,300]); } else if(ok) play("good");
}
function undoBtn(){
  return btn("clear", "Undo last result", function(){
    E.undo(game, Date.now()); saveGame(); render();
  });
}

/* 6. Leaderboard after every turn. It stays until somebody taps the button. */
function board(live, nextUp){
  return h("ol",{class:"board"}, E.ranking(game).map(function(r){
    var pct = function(v){ return Math.min(100, v/game.goal*100)+"%"; };
    var move = live && r.move ? h("span",{class:"move "+(r.move>0?"up":"down"),"aria-label":(r.move>0?"up ":"down ")+Math.abs(r.move)}, (r.move>0?"▲":"▼")+Math.abs(r.move)) : null;
    return h("li",{class:(live && r.gain ? "gained " : "")+(r.p===nextUp ? "next" : ""), style:{"--c":color(r.p)}},
      h("span",{class:"rank"}, h("b",{},r.rank), move),
      h("span",{class:"prog"},
        h("span",{class:"line"}, h("span",{class:"pname"},name(r.p)), r.p===nextUp ? h("span",{class:"tag"},"Next") : null),
        h("span",{class:"track"}, h("i",{style:{"--from":live ? pct(r.before) : pct(r.score),"--to":pct(r.score)}}))),
      live && r.gain ? h("span",{class:"gain"},"+"+r.gain) : null,
      h("b",{class:"score"},r.score));
  }));
}
function wordLine(r){ return h("p",{class:"was"}, h("b",{lang:"en"},r.w.en), " · ", h("span",{lang:"sk"},r.w.sk), " · ", h("span",{lang:"ru"},r.w.ru)); }
function renderResult(){
  var r = game.log[game.log.length-1], nextUp = (game.cur+1) % game.names.length;
  show("result", null, [topbar(),
    h("div",{class:"verdict "+(r.ok?"good":"none")}, h("div",{},
      h("h1",{}, r.ok ? "+"+r.pts+" for "+name(r.p) : "No points for "+name(r.p)), wordLine(r)), fig(r.ok?"jump":"shrug")),
    h("h2",{class:"boardhead"},"Leaderboard", h("small",{},"First to "+game.goal+" wins")),
    board(true, nextUp),
    h("div",{class:"bottombar"}, btn("main big","Next: "+name(nextUp),function(){ E.next(game); go("pass"); }), undoBtn())]);
  // long lists: make sure the row that just scored is visible above the buttons
  var row = app.querySelector(".gained"), limit = app.querySelector(".bottombar").getBoundingClientRect().top;
  if(row && row.getBoundingClientRect().bottom > limit) window.scrollBy(0, row.getBoundingClientRect().bottom - limit + 60);
}

/* 7. Winner */
function renderWin(){
  var r = game.log[game.log.length-1], conf = h("div",{class:"confetti","aria-hidden":"true"});
  for(var i=0;i<44;i++) conf.append(h("i",{style:{left:Math.random()*100+"%",background:["#e5383b","#1d4fff","#12a150","#ffffff","#c2127a"][i%5],
    "animation-delay":(Math.random()*1.5)+"s","animation-duration":(2.6+Math.random()*2.4)+"s"}}));
  show("win", null, [conf,
    h("div",{class:"winner"}, fig("jump"), h("p",{class:"over"},"The winner is"),
      h("h1",{style:{"font-size":fit(name(r.p),68,32)}},name(r.p)), h("p",{class:"note"}, E.scores(game)[r.p]+" points after "+game.log.length+" turns"), wordLine(r)),
    h("h2",{class:"boardhead"},"Final standings"), board(true),
    h("div",{class:"bottombar"}, btn("main big","Play again",function(){
        game = E.create({names:game.names,goal:game.goal,base:game.base,cats:game.cats}, (game.first+1)%game.names.length); go("pass");
      }),
      h("div",{class:"pair"}, undoBtn(), btn("clear","New game",function(){ game = null; saveGame(); renderSetup(); })))]);
}

/* ---------- Start ---------- */
// A running clock and the winner screen come back on their own, other phases wait behind "Resume game".
if(game && ["act","ask","win"].indexOf(game.phase)>=0) render(); else renderSetup();
})();
