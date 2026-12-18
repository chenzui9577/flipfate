import { SUITS, SUIT_KEYS, CARDS, DECKS, MODES, BOSSES, FEATS } from './data.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

// ---------- seeded rng ----------
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rng = mulberry(1234567);
const ri = (n) => Math.floor(rng() * n);
const pick = (arr) => arr[ri(arr.length)];
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = ri(i + 1); [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ---------- persistent stats & feats ----------
const SAVE_KEY = 'flipfate-save-v1';
let save = { stats: {}, feats: [] };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { /* fresh */ }
save.stats = save.stats || {}; save.feats = save.feats || [];
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }
const toastQueue = [];
let toastBusy = false;
function toast(msg) { if (SHOT) return; toastQueue.push(msg); pumpToast(); }
function pumpToast() {
  if (toastBusy || !toastQueue.length) return;
  toastBusy = true;
  const el = $('toast');
  el.textContent = toastQueue.shift();
  el.classList.remove('hidden');
  setTimeout(() => { el.classList.add('hidden'); toastBusy = false; pumpToast(); }, 2600);
}
function bump(stat, amt = 1) {
  save.stats[stat] = (save.stats[stat] || 0) + amt;
  checkFeats();
}
function setMax(stat, val) {
  if (val > (save.stats[stat] || 0)) { save.stats[stat] = val; checkFeats(); }
}
function checkFeats() {
  for (const f of FEATS) {
    if (!save.feats.includes(f.name) && (save.stats[f.stat] || 0) >= f.goal) {
      save.feats.push(f.name);
      toast(`★ FEAT UNLOCKED — ${f.icon} ${f.name}`);
      sfx('feat');
    }
  }
  persist();
}

// ---------- audio (synthesised, no assets) ----------
let AC = null;
function sfx(kind) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime;
    const notes = { flip:[520,880], play:[392,587], hit:[180,90], hurt:[140,70],
                    block:[300,300], heal:[523,784], win:[523,659,784,1046],
                    lose:[392,330,262], feat:[784,988,1175], click:[660] }[kind] || [440];
    notes.forEach((f, i) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = kind === 'hit' || kind === 'hurt' ? 'sawtooth' : 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.12, t + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.09 + 0.22);
      o.connect(g).connect(AC.destination);
      o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.25);
    });
  } catch (e) { /* audio is decoration */ }
}

// ---------- screens ----------
const SCREENS = ['cover', 'select', 'battle', 'codex', 'feats', 'proof'];
function show(name) {
  for (const s of SCREENS) $('screen-' + s).classList.toggle('hidden', s !== name);
  $('status').textContent = name;
}
document.querySelectorAll('[data-back]').forEach((b) =>
  b.addEventListener('click', () => { sfx('click'); show(b.dataset.back); renderCoverStats(); }));

function renderCoverStats() {
  const s = save.stats;
  $('cover-stats').innerHTML =
    `<div><b>192</b>CARDS</div><div><b>16</b>BOSSES</div><div><b>6</b>DECKS</div>` +
    `<div><b>${save.feats.length}/48</b>FEATS</div><div><b>${s.bossesBeaten || 0}</b>BOSSES FELLED</div>`;
}

// hero card flip toy
let heroFlipped = false;
$('hero-card').addEventListener('click', () => {
  const el = $('hero-card');
  el.classList.remove('flipping'); void el.offsetWidth; el.classList.add('flipping');
  sfx('flip');
  setTimeout(() => {
    heroFlipped = !heroFlipped;
    el.style.flexDirection = heroFlipped ? 'row-reverse' : 'row';
  }, 330);
});
$('btn-play').addEventListener('click', () => { sfx('click'); renderSelect(); show('select'); });
$('btn-codex').addEventListener('click', () => { sfx('click'); openCodex('cards'); });
$('btn-feats').addEventListener('click', () => { sfx('click'); renderFeats(); show('feats'); });
$('btn-how').addEventListener('click', () => { sfx('click'); show('proof'); });
$('btn-proof-duel').addEventListener('click', () => { sfx('click'); renderSelect(); show('select'); });

// ---------- select ----------
let selMode = 'campaign', selDeck = 'pyre-frost';
function renderSelect() {
  $('mode-row').innerHTML = MODES.map((m) => `
    <div class="mode-card ${m.id === selMode ? 'on' : ''}" data-mode="${m.id}">
      <div class="m-icon">${m.icon}</div><div class="m-name">${m.name}</div>
      <div class="m-desc">${m.desc}</div></div>`).join('');
  $('deck-grid').innerHTML = DECKS.map((d) => `
    <div class="deck-card ${d.id === selDeck ? 'on' : ''}" data-deck="${d.id}"
         style="--c1:${d.c1};--c2:${d.c2}">
      <div class="deck-icons">${d.icons}</div>
      <div class="deck-name">${d.name}</div>
      <div class="deck-desc">${d.desc}</div>
      <div class="deck-meta">30 CARDS · ${d.suits.length === 8 ? 'ALL 8 SUITS' : d.suits.map((s) => SUITS[s].name.toUpperCase()).join(' + ')}</div>
    </div>`).join('');
  document.querySelectorAll('[data-mode]').forEach((el) =>
    el.addEventListener('click', () => { selMode = el.dataset.mode; sfx('click'); renderSelect(); }));
  document.querySelectorAll('[data-deck]').forEach((el) =>
    el.addEventListener('click', () => { selDeck = el.dataset.deck; sfx('click'); renderSelect(); }));
  const m = MODES.find((x) => x.id === selMode), d = DECKS.find((x) => x.id === selDeck);
  $('select-summary').innerHTML = `<b>${m.icon} ${m.name}</b> with <b>${d.icons} ${d.name}</b> — ` +
    `play a face now, its other face fires next turn.`;
}
$('btn-start').addEventListener('click', () => { sfx('flip'); startRun(selMode, selDeck); });

// ---------- run / battle state ----------
let G = null;
function buildDeck(deckDef) {
  const pool = CARDS.filter((c) => deckDef.suits.includes(c.suit) &&
    (!deckDef.mythic || c.tier >= 2));
  const deck = [];
  if (deckDef.suits.length === 2) {
    for (const suit of deckDef.suits) {
      const cards = pool.filter((c) => c.suit === suit);
      // 15 per suit: 6 common, 5 rare, 3 epic, 1 mythic
      const want = [6, 5, 3, 1];
      want.forEach((n, tier) => {
        const ofTier = shuffle(cards.filter((c) => c.tier === tier).slice());
        deck.push(...ofTier.slice(0, n));
      });
    }
  } else {
    const byTier = [0, 1, 2, 3].map((t) => shuffle(pool.filter((c) => c.tier === t).slice()));
    const want = deckDef.mythic ? [0, 0, 18, 12] : [12, 10, 6, 2];
    want.forEach((n, tier) => deck.push(...byTier[tier].slice(0, n)));
  }
  return shuffle(deck.map((c) => ({ ...c, uid: Math.random().toString(36).slice(2) })));
}

function startRun(mode, deckId, seedOverride) {
  const deckDef = DECKS.find((d) => d.id === deckId);
  let seed = seedOverride;
  if (seed === undefined) {
    if (mode === 'daily') {
      const d = new Date();
      seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    } else seed = (Date.now() % 2147483647);
  }
  rng = mulberry(seed);
  G = {
    mode, deckDef, seed,
    playerHp: 70, playerMax: 70, block: 0, strength: 0, venomOnPlayer: 0,
    deck: buildDeck(deckDef), drawPile: [], discard: [], hand: [], fate: [],
    bossIdx: 0, cycle: 0, turn: 1, energy: 3, selected: -1,
    boss: null, intent: null, over: false, hpAtBossStart: 70,
    facesPlayed: new Set(), runBosses: 0,
  };
  bump('runs');
  closeOverlay();
  startBoss(0);
  show('battle');
}

function bossFor(idx) {
  const base = BOSSES[idx % 16];
  const cycle = Math.floor(idx / 16);
  const scale = (1.5 + (idx % 16) * 0.045) * (1 + cycle * 0.45) + (G.mode === 'mirror' ? 0.1 : 0);
  const mirrorName = 'Mirror of ' + G.deckDef.name.split(' ')[0];
  return {
    ...base,
    name: G.mode === 'mirror' ? mirrorName + ' ' + (idx + 1) : base.name,
    icon: G.mode === 'mirror' ? '🪞' : base.icon,
    epithet: G.mode === 'mirror' ? 'It plays your deck, flipped' : base.epithet,
    hp: Math.round(base.hp * scale), maxHp: Math.round(base.hp * scale),
    atk: base.atk + 2 + Math.floor((idx % 16) / 3) + cycle * 3, block: 0, burn: 0, venom: 0, weak: 0,
    bonusAtk: 0,
  };
}

function startBoss(idx) {
  G.bossIdx = idx;
  G.boss = bossFor(idx);
  if (G.boss.trait === 'bulwark') G.boss.block = 12 + idx * 2;
  G.drawPile = shuffle(G.deck.slice());
  G.discard = []; G.hand = []; G.fate = [];
  G.block = 0; G.strength = 0; G.venomOnPlayer = 0;
  G.turn = 1; G.energy = 3; G.selected = -1; G.over = false;
  G.hpAtBossStart = G.playerHp;
  drawCards(5, true);
  rollIntent();
  log(`⚔️ <b>${G.boss.name}</b> — ${G.boss.epithet}. ${G.boss.traitText}`);
  renderBattle();
}

function rollIntent() {
  const b = G.boss;
  const cycle = ['atk', 'atk', 'block', 'atk', 'buff', 'atk', 'heal', 'atk'];
  let kind = cycle[(G.turn + G.bossIdx) % cycle.length];
  if (kind === 'heal' && b.hp > b.maxHp * 0.85) kind = 'atk';
  const enraged = b.trait === 'enrage' && b.hp <= b.maxHp / 2;
  const atk = Math.max(1, b.atk + b.bonusAtk + (enraged ? 4 + Math.floor(G.bossIdx / 4) : 0) - b.weak);
  const mirrorSuit = G.mode === 'mirror' ? pick(G.deckDef.suits) : null;
  G.intent = {
    kind,
    atk,
    block: 8 + G.bossIdx,
    heal: 6 + G.bossIdx,
    buff: 2,
    icon: mirrorSuit ? SUITS[mirrorSuit].icon
      : { atk: '⚔️', block: '🛡️', buff: '💪', heal: '💚' }[kind],
    text: { atk: `Attack for ${atk}`, block: `Gain ${8 + G.bossIdx} Block`,
            buff: `Gain +2 Attack`, heal: `Heal ${6 + G.bossIdx} HP` }[kind] +
          (mirrorSuit ? ` (${SUITS[mirrorSuit].name} face)` : ''),
  };
}

function drawCards(n, silent) {
  for (let i = 0; i < n; i++) {
    if (!G.drawPile.length) {
      if (!G.discard.length) break;
      G.drawPile = shuffle(G.discard); G.discard = [];
      log('⟳ Discard pile flips back into the draw pile.');
    }
    if (G.hand.length >= 8) break;
    G.hand.push(G.drawPile.pop());
    if (!silent) bump('drawn');
  }
}

let logLines = [];
function renderLog() {
  const el = $('log');
  if (el) el.innerHTML = logLines.map((l) => `<div>${l}</div>`).join('');
}
function log(html) {
  logLines.unshift(html);
  logLines = logLines.slice(0, 5);
  renderLog();
}

function floater(text, color, xPct, yPct) {
  const el = document.createElement('div');
  el.className = 'floater';
  el.textContent = text;
  el.style.color = color;
  el.style.left = xPct + '%'; el.style.top = yPct + '%';
  $('floaters').appendChild(el);
  setTimeout(() => el.remove(), 1300);
}

function damageBoss(amount, source) {
  const b = G.boss;
  let dealt = amount;
  if (b.block > 0) {
    const absorbed = Math.min(b.block, dealt);
    b.block -= absorbed; dealt -= absorbed;
    if (absorbed) log(`🛡️ ${b.name}'s Block absorbs ${absorbed}.`);
  }
  b.hp -= dealt;
  bump('dmgDealt', dealt);
  setMax('maxHit', dealt);
  floater('-' + dealt, '#ff8fa0', 38 + ri(14), 16 + ri(8));
  const p = $('boss-portrait');
  p.classList.remove('hit'); void p.offsetWidth; p.classList.add('hit');
  sfx('hit');
  if (b.trait === 'thorns' && dealt > 0 && source === 'card') {
    const reflect = G.bossIdx >= 12 ? 3 : 2;
    hurtPlayer(reflect, true);
    log(`🌿 Thorns reflect ${reflect} back at you.`);
  }
  return dealt;
}
function hurtPlayer(amount, ignoreBlock) {
  let dealt = amount;
  if (!ignoreBlock && G.block > 0) {
    const absorbed = Math.min(G.block, dealt);
    G.block -= absorbed; dealt -= absorbed;
    if (absorbed) { log(`🛡️ Your Block absorbs ${absorbed}.`); sfx('block'); }
  }
  G.playerHp -= dealt;
  if (dealt > 0) { floater('-' + dealt, '#ff5d73', 16 + ri(8), 62 + ri(8)); sfx('hurt'); }
  return dealt;
}
function healPlayer(amount) {
  const real = Math.min(amount, G.playerMax - G.playerHp);
  G.playerHp += real;
  if (real > 0) { bump('healed', real); floater('+' + real + ' HP', '#5ee08a', 16, 58); sfx('heal'); }
  return real;
}

// Resolve one face. `viaFate` = it flipped over and fired this turn.
function resolveFace(face, viaFate) {
  const b = G.boss;
  const tag = viaFate ? '⟳ Fate fires' : '▶ You play';
  switch (face.kind) {
    case 'dmg':
      log(`${tag} ${face.icon} <b>${face.name}</b>: ${face.main + G.strength} damage, ${face.extra} Burn.`);
      damageBoss(face.main + G.strength, 'card');
      b.burn += face.extra; bump('burnApplied', face.extra);
      break;
    case 'block':
      G.block += face.main; bump('blockGained', face.main);
      log(`${tag} ${face.icon} <b>${face.name}</b>: +${face.main} Block, draw 1.`);
      drawCards(1); sfx('block');
      break;
    case 'venom': {
      const hit = Math.ceil(face.main / 2) + G.strength;
      log(`${tag} ${face.icon} <b>${face.name}</b>: ${face.extra + 1} Venom, ${hit} damage.`);
      b.venom += face.extra + 1; bump('venomApplied', face.extra + 1);
      damageBoss(hit, 'card');
      break;
    }
    case 'heal':
      log(`${tag} ${face.icon} <b>${face.name}</b>: heal ${face.main}, +${face.extra + 1} Block.`);
      healPlayer(face.main);
      G.block += face.extra + 1; bump('blockGained', face.extra + 1);
      break;
    case 'zap': {
      const hit = Math.ceil(face.main * 0.8) + G.strength;
      log(`${tag} ${face.icon} <b>${face.name}</b>: ${hit} damage, +1 Energy.`);
      damageBoss(hit, 'card');
      G.energy += 1; bump('energyGained');
      break;
    }
    case 'ward':
      G.block += face.main; bump('blockGained', face.main);
      G.strength += face.extra; setMax('maxStrength', G.strength);
      log(`${tag} ${face.icon} <b>${face.name}</b>: +${face.main} Block, +${face.extra} Strength.`);
      sfx('block');
      break;
    case 'drain': {
      const amt = Math.ceil(face.main * 0.75) + G.strength;
      log(`${tag} ${face.icon} <b>${face.name}</b>: drain ${amt}, ${face.extra} Weak.`);
      const dealt = damageBoss(amt, 'card');
      bump('drained', dealt);
      healPlayer(Math.ceil(dealt / 3));
      b.weak += face.extra; bump('weakApplied', face.extra);
      break;
    }
    case 'flow': {
      const n = 1 + (face.tier > 1 ? 1 : 0);
      log(`${tag} ${face.icon} <b>${face.name}</b>: draw ${n}, heal ${Math.ceil(face.main / 3)}.`);
      drawCards(n);
      healPlayer(Math.ceil(face.main / 3));
      break;
    }
  }
}

function playCard(handIdx, which) {
  if (G.over) return;
  const card = G.hand[handIdx];
  if (!card || card.cost > G.energy) { toast('Not enough Energy ⚡'); return; }
  G.energy -= card.cost;
  G.hand.splice(handIdx, 1);
  G.selected = -1;
  const face = which === 'front' ? card.front : card.back;
  const other = which === 'front' ? card.back : card.front;
  G.facesPlayed.add(card.id + ':' + which);
  if (G.facesPlayed.has(card.id + ':' + (which === 'front' ? 'back' : 'front'))) bump('bothFaces');
  bump('plays');
  sfx('flip');
  resolveFace(face, false);
  G.fate.push(other);
  G.discard.push(card);
  log(`⟳ <b>${other.name}</b> flips over — it fires at the start of your next turn.`);
  afterAction();
}

function afterAction() {
  renderBattle();
  if (G.boss.hp <= 0 && !G.over) bossDefeated();
  else if (G.playerHp <= 0 && !G.over) playerDefeated();
}

function endTurn() {
  if (G.over) return;
  sfx('click');
  G.selected = -1;
  // boss status ticks
  const b = G.boss;
  if (b.burn > 0) { log(`🔥 Burn sears ${b.name} for ${b.burn}.`); b.hp -= b.burn; b.burn = Math.max(0, b.burn - 1); }
  if (b.venom > 0) { log(`🐍 Venom bites ${b.name} for ${b.venom}.`); b.hp -= b.venom; }
  if (b.hp <= 0) { renderBattle(); bossDefeated(); return; }
  // boss acts
  const it = G.intent;
  if (it.kind === 'atk') {
    const dealt = hurtPlayer(it.atk, false);
    log(`⚔️ ${b.name} attacks for ${it.atk}${dealt < it.atk ? ` (${dealt} through)` : ''}.`);
    if (b.trait === 'drain' && dealt > 0) {
      b.hp = Math.min(b.maxHp, b.hp + Math.ceil(dealt / 2));
      log(`🦇 ${b.name} drains ${Math.ceil(dealt / 2)} HP back.`);
    }
  } else if (it.kind === 'block') {
    b.block += it.block; log(`🛡️ ${b.name} gains ${it.block} Block.`);
  } else if (it.kind === 'buff') {
    b.bonusAtk += it.buff; log(`💪 ${b.name} grows stronger (+${it.buff} Attack).`);
  } else if (it.kind === 'heal') {
    b.hp = Math.min(b.maxHp, b.hp + it.heal); log(`💚 ${b.name} heals ${it.heal} HP.`);
  }
  if (b.trait === 'regen') b.hp = Math.min(b.maxHp, b.hp + (G.bossIdx >= 10 ? 6 : 4));
  if (b.trait === 'venom') { G.venomOnPlayer += 2; log('🐍 Sister Venom poisons you (+2 Venom).'); }
  if (G.venomOnPlayer > 0) { hurtPlayer(G.venomOnPlayer, true); log(`🐍 Venom hurts you for ${G.venomOnPlayer}.`); }
  if (G.playerHp <= 0) { renderBattle(); playerDefeated(); return; }
  // new turn: discard hand, fate fires, refill
  G.discard.push(...G.hand); G.hand = [];
  G.block = 0;
  G.turn += 1; bump('turns');
  G.energy = 3;
  drawCards(5, true);
  const firing = G.fate; G.fate = [];
  if (firing.length >= 3) bump('fateTriple');
  for (const face of firing) { bump('fateFired'); resolveFace(face, true); }
  rollIntent();
  afterAction();
}
$('btn-end').addEventListener('click', endTurn);
$('btn-quit').addEventListener('click', () => { G = null; logLines = []; show('cover'); renderCoverStats(); });

// ---------- battle rendering ----------
function faceHtml(face) {
  return `<div class="face" style="background:linear-gradient(160deg,${face.c2},${face.c1})">
    <div class="face-head"><span class="face-icon">${face.icon}</span>
    <span class="face-name">${face.name}</span></div>
    <div class="face-text">${face.text}</div></div>`;
}
function cardHtml(card, handIdx) {
  const afford = !G || card.cost <= G.energy;
  const rot = G ? (handIdx - (G.hand.length - 1) / 2) * 3.2 : 0;
  const lift = G ? Math.abs(handIdx - (G.hand.length - 1) / 2) * 5 : 0;
  const sel = G && G.selected === handIdx;
  const actions = sel ? `<div class="face-actions">
      <button class="face-btn" data-play="front" style="background:linear-gradient(160deg,${card.front.c2},${card.front.c1})">
        ${card.front.icon} PLAY ${card.front.name.toUpperCase()}<small>then ${card.back.name} fires next turn ⟳</small></button>
      <button class="face-btn" data-play="back" style="background:linear-gradient(160deg,${card.back.c2},${card.back.c1})">
        ${card.back.icon} PLAY ${card.back.name.toUpperCase()}<small>then ${card.front.name} fires next turn ⟳</small></button>
    </div>` : '';
  return `<div class="card-wrap" style="transform:rotate(${rot}deg) translateY(${lift}px)">
    ${actions}
    <div class="card ${afford ? '' : 'unaffordable'} ${sel ? 'selected' : ''}" data-hand="${handIdx}">
    <div class="card-cost">${card.cost}</div>
    ${faceHtml(card.front)}${faceHtml(card.back)}
    <div class="card-rarity" style="color:${card.rarityColor}">◆ ${card.rarity.toUpperCase()}</div>
    ${G ? `<div class="card-key">${handIdx + 1}</div>` : ''}
    </div>
  </div>`;
}

function statusChips(list) {
  return list.filter(([, v]) => v > 0)
    .map(([icon, v, label]) => `<span class="chip">${icon} ${v} ${label}</span>`).join('');
}

function renderBattle() {
  if (!G) return;
  const b = G.boss, mode = MODES.find((m) => m.id === G.mode);
  $('battle-title').textContent =
    `${mode.icon} ${mode.name} · BOSS ${G.bossIdx + 1}${G.mode === 'endless' ? '' : ' / 16'} · ${G.deckDef.name}`;
  $('battle-seed').textContent = G.mode === 'daily' ? `seed ${G.seed}` : `deck ${G.deck.length} cards`;
  const port = $('boss-portrait');
  port.textContent = b.icon;
  port.style.background = `linear-gradient(160deg,${b.c2},${b.c1})`;
  $('boss-name').textContent = b.name;
  $('boss-sub').textContent = `${b.epithet} · ${b.traitText}`;
  $('boss-hp-fill').style.width = Math.max(0, (b.hp / b.maxHp) * 100) + '%';
  $('boss-hp-text').textContent = `♥ ${Math.max(0, b.hp)} / ${b.maxHp}`;
  $('boss-status').innerHTML = statusChips([
    ['🛡️', b.block, 'Block'], ['🔥', b.burn, 'Burn'], ['🐍', b.venom, 'Venom'],
    ['🌑', b.weak, 'Weak'], ['💪', b.bonusAtk, 'Attack+'],
  ]);
  $('intent-icon').textContent = G.intent.icon;
  $('intent-text').textContent = G.intent.text;
  $('fate-cards').innerHTML = G.fate.length
    ? G.fate.map((f) => `<div class="fate-chip" style="border-color:${f.c2}">
        <span class="f-icon">${f.icon}</span><span><span class="f-next">NEXT TURN ⟳</span> ${f.name}<small>${f.text.replace(/<[^>]+>/g, '')}</small></span></div>`).join('')
    : '<div class="fate-empty">Play a card — its other face lands here, flipped, and fires next turn.</div>';
  $('draw-count').textContent = G.drawPile.length;
  $('discard-count').textContent = G.discard.length;
  $('player-hp-fill').style.width = Math.max(0, (G.playerHp / G.playerMax) * 100) + '%';
  $('player-hp-text').textContent = `♥ ${Math.max(0, G.playerHp)} / ${G.playerMax}`;
  $('player-status').innerHTML = statusChips([
    ['🛡️', G.block, 'Block'], ['💪', G.strength, 'Strength'], ['🐍', G.venomOnPlayer, 'Venom'],
  ]);
  $('energy-orbs').innerHTML =
    [0, 1, 2, 3, 4].map((i) => `<div class="orb ${i < G.energy ? '' : 'spent'}"></div>`).join('') +
    `<span id="energy-label">${G.energy} ENERGY</span>`;
  $('turn-label').textContent = 'TURN ' + G.turn;
  $('hand').innerHTML = G.hand.map((c, i) => cardHtml(c, i)).join('') ||
    '<div class="fate-empty">No cards in hand — end the turn and fate will refill it.</div>';
  document.querySelectorAll('#hand .card').forEach((el) => {
    el.addEventListener('click', () => {
      const idx = Number(el.dataset.hand);
      G.selected = G.selected === idx ? -1 : idx;
      sfx('click');
      renderBattle();
    });
  });
  document.querySelectorAll('#hand [data-play]').forEach((btn) => {
    btn.addEventListener('click', () => playCard(G.selected, btn.dataset.play));
  });
  renderLog();
}

// ---------- overlays: reward / win / loss / how ----------
function overlay({ icon, title, text, choicesHtml = '', actions }) {
  $('overlay-icon').textContent = icon;
  $('overlay-title').textContent = title;
  $('overlay-text').innerHTML = text;
  $('overlay-choices').innerHTML = choicesHtml;
  $('overlay-actions').innerHTML = actions.map((a, i) =>
    `<button class="btn ${a.gold ? 'btn-gold' : ''}" data-act="${i}">${a.label}</button>`).join('');
  $('overlay').classList.remove('hidden');
  document.querySelectorAll('#overlay-actions [data-act]').forEach((el) =>
    el.addEventListener('click', () => { sfx('click'); actions[Number(el.dataset.act)].fn(); }));
}
function closeOverlay() { $('overlay').classList.add('hidden'); }

function bossDefeated() {
  G.over = true;
  bump('bossesBeaten');
  G.runBosses += 1;
  setMax('bestRunBosses', G.runBosses);
  if (G.mode === 'endless') setMax('endlessBest', G.bossIdx + 1);
  if (G.mode === 'mirror') bump('mirrorWins');
  if (G.deckDef.id === 'mythic-vault') bump('vaultWin');
  if (G.deckDef.id === 'wild-mix') bump('wildWin');
  if (G.playerHp >= G.hpAtBossStart) bump('flawless');
  if (G.playerHp <= 5) bump('clutch');
  if (G.playerHp === 1) bump('clutch1');
  if (G.bossIdx === 15) bump('finalBoss');
  sfx('win');
  const finalWin = G.mode !== 'endless' && G.bossIdx >= 15;
  if (G.mode === 'daily' && finalWin) bump('dailyDone');
  if (finalWin) {
    overlay({
      icon: '🏆', title: 'FATE, FLIPPED.',
      text: `All <b>16 bosses</b> felled with ${G.deckDef.icons} <b>${G.deckDef.name}</b>. ` +
        `You finished at ♥ ${G.playerHp}/${G.playerMax} with a ${G.deck.length}-card deck. ` +
        `Every card had two faces — you played both.`,
      actions: [
        { label: '♾️ KEEP GOING (ENDLESS)', gold: true, fn: () => { G.mode = 'endless'; rewardThenNext(); } },
        { label: '🏠 TITLE', fn: () => { closeOverlay(); G = null; show('cover'); renderCoverStats(); } },
      ],
    });
    return;
  }
  rewardThenNext();
}

function rewardThenNext() {
  const pool = CARDS.filter((c) => G.deckDef.suits.includes(c.suit));
  const choices = shuffle(pool.slice()).slice(0, 3);
  overlay({
    icon: '🎁', title: `${G.boss.name} FALLS!`,
    text: `Boss ${G.bossIdx + 1} defeated · ♥ ${G.playerHp}/${G.playerMax}. ` +
      `Draft one card into your deck (${G.deck.length} cards), or rest and heal 10.`,
    choicesHtml: choices.map((c, i) => `<div data-choice="${i}">${cardHtml(c, -1)}</div>`).join(''),
    actions: [{ label: '💚 REST · HEAL 10', fn: () => { healPlayer(10); nextBoss(); } }],
  });
  document.querySelectorAll('#overlay-choices [data-choice]').forEach((el) =>
    el.addEventListener('click', () => {
      const card = choices[Number(el.dataset.choice)];
      G.deck.push({ ...card, uid: Math.random().toString(36).slice(2) });
      bump('drafted');
      if (card.tier === 3) bump('mythicDrafted');
      toast(`🎴 Drafted ${card.front.icon} ${card.front.name} / ${card.back.icon} ${card.back.name}`);
      sfx('feat');
      nextBoss();
    }));
}
function nextBoss() {
  closeOverlay();
  healPlayer(6);
  logLines = [];
  startBoss(G.bossIdx + 1);
}

function playerDefeated() {
  G.over = true;
  if (G.mode === 'daily') bump('dailyDone');
  sfx('lose');
  overlay({
    icon: '🎭', title: 'THE OTHER FACE WINS',
    text: `<b>${G.boss.name}</b> ends the run at boss ${G.bossIdx + 1}` +
      `${G.mode === 'endless' ? '' : ' / 16'} after ${G.turn} turns. ` +
      `You felled <b>${G.runBosses}</b> boss${G.runBosses === 1 ? '' : 'es'} this run. ` +
      `Fate is patient — flip it back.`,
    actions: [
      { label: '⟳ NEW RUN', gold: true, fn: () => { closeOverlay(); renderSelect(); show('select'); } },
      { label: '🏠 TITLE', fn: () => { closeOverlay(); G = null; show('cover'); renderCoverStats(); } },
    ],
  });
}

function showHow() {
  overlay({
    icon: '⟳', title: 'EVERY CARD HAS TWO FACES',
    text: '',
    choicesHtml: `<div class="how-grid">
      <div><b>1 · Pick a face.</b> Click a card, then choose which face to play now — fire or ice, thorn or dawn.</div>
      <div><b>2 · Fate flips.</b> The other face lands in the FATE row and fires automatically at the start of your next turn.</div>
      <div><b>3 · Read the intent.</b> The boss telegraphs its next move. Flip into Block before a big hit lands.</div>
      <div><b>4 · Energy &amp; hand.</b> 3 Energy a turn, 5 fresh cards. Unplayed cards are discarded — fate does not wait.</div>
      <div><b>5 · Statuses.</b> 🔥 Burn and 🐍 Venom tick every turn. 🌑 Weak blunts boss attacks. 💪 Strength feeds every hit.</div>
      <div><b>6 · The ladder.</b> 16 bosses, a draft after each victory, 6 decks, 4 modes, 192 cards, 48 feats.</div>
    </div>`,
    actions: [{ label: '▶ DUEL', gold: true, fn: () => { closeOverlay(); renderSelect(); show('select'); } },
              { label: 'CLOSE', fn: closeOverlay }],
  });
}

// ---------- codex & feats ----------
let codexTab = 'cards', codexFilter = 'all';
function openCodex(tab) {
  codexTab = tab;
  bump('codexOpened');
  renderCodex();
  show('codex');
}
document.querySelectorAll('.codex-tabs .tab').forEach((el) =>
  el.addEventListener('click', () => { codexTab = el.dataset.tab; sfx('click'); renderCodex(); }));

function renderCodex() {
  document.querySelectorAll('.codex-tabs .tab').forEach((el) =>
    el.classList.toggle('on', el.dataset.tab === codexTab));
  $('codex-filter').innerHTML = codexTab === 'cards'
    ? ['all', ...SUIT_KEYS].map((k) =>
        `<button class="filter-chip ${codexFilter === k ? 'on' : ''}" data-filter="${k}">` +
        `${k === 'all' ? 'ALL 192' : SUITS[k].icon + ' ' + SUITS[k].name}</button>`).join('')
    : '';
  document.querySelectorAll('[data-filter]').forEach((el) =>
    el.addEventListener('click', () => {
      codexFilter = el.dataset.filter;
      if (codexFilter !== 'all') {
        save.stats['suit_' + codexFilter] = 1;
        setMax('suitsViewed', SUIT_KEYS.filter((k) => save.stats['suit_' + k]).length);
      }
      renderCodex();
    }));
  const body = $('codex-body');
  if (codexTab === 'cards') {
    const list = CARDS.filter((c) => codexFilter === 'all' || c.suit === codexFilter);
    $('codex-count').textContent = `${list.length} double-faced cards shown`;
    const featured = ['ember-17', 'thorn-17', 'storm-17', 'shadow-17']
      .map((id) => CARDS.find((c) => c.id === id));
    const pairHtml = '<div class="pair-strip">' + featured.map((c) => `
      <div class="pair-card">
        <div class="pair-half" style="background:linear-gradient(160deg,${c.front.c2},${c.front.c1})">
          <span class="pair-when">① NOW</span>
          <div class="face-head"><span class="face-icon">${c.front.icon}</span>
          <span class="face-name">${c.front.name}</span></div>
          <div class="face-text">${c.front.text}</div>
        </div>
        <div class="pair-seam">⟳</div>
        <div class="pair-half" style="background:linear-gradient(160deg,${c.back.c2},${c.back.c1})">
          <span class="pair-when">② NEXT TURN</span>
          <div class="face-head"><span class="face-icon">${c.back.icon}</span>
          <span class="face-name">${c.back.name}</span></div>
          <div class="face-text">${c.back.text}</div>
        </div>
      </div>`).join('') + '</div>';
    body.innerHTML = pairHtml + '<div class="mini-grid">' + list.map((c) =>
      `<div class="mini-card" title="${c.rarity} · cost ${c.cost}">${faceHtml(c.front)}${faceHtml(c.back)}</div>`
    ).join('') + '</div>';
  } else if (codexTab === 'bosses') {
    $('codex-count').textContent = '16 bosses on the ladder';
    body.innerHTML = '<div class="boss-grid">' + BOSSES.map((b, i) => `
      <div class="boss-tile">
        <div class="b-icon" style="background:linear-gradient(160deg,${b.c2},${b.c1})">${b.icon}</div>
        <div><div class="b-name">${i + 1}. ${b.name}</div>
        <div class="b-sub">${b.epithet}<br>${b.traitText}</div>
        <div class="b-hp">♥ ${Math.round(b.hp * (1.5 + i * 0.045))} · ⚔️ ${b.atk + 2 + Math.floor(i / 3)}</div></div>
      </div>`).join('') + '</div>';
  } else {
    $('codex-count').textContent = '6 decks · 30 cards each';
    body.innerHTML = '<div class="boss-grid" style="grid-template-columns:repeat(3,1fr)">' +
      DECKS.map((d) => `
      <div class="boss-tile" style="background:linear-gradient(100deg,${d.c1}55,${d.c2}55)">
        <div class="b-icon">${d.icons}</div>
        <div><div class="b-name">${d.name}</div>
        <div class="b-sub">${d.desc}</div>
        <div class="b-hp">${d.suits.length === 8 ? 'ALL 8 SUITS' : d.suits.map((s) => SUITS[s].icon + ' ' + SUITS[s].name).join(' + ')}</div></div>
      </div>`).join('') + '</div>';
  }
}

function renderFeats() {
  $('feats-count').textContent = `${save.feats.length} / 48 unlocked`;
  $('feats-grid').innerHTML = FEATS.map((f) => {
    const got = save.feats.includes(f.name);
    const prog = Math.min(save.stats[f.stat] || 0, f.goal);
    return `<div class="feat ${got ? 'got' : ''}">
      <div class="f-ic">${f.icon}</div><div class="f-name">${f.name}</div>
      <div class="f-desc">${f.desc}</div>
      <div class="f-state">${got ? '★ UNLOCKED' : `${prog} / ${f.goal}`}</div></div>`;
  }).join('');
}

// ---------- keyboard ----------
document.addEventListener('keydown', (ev) => {
  if (!G || $('screen-battle').classList.contains('hidden')) return;
  if (!$('overlay').classList.contains('hidden')) return;
  if (ev.key >= '1' && ev.key <= '8') {
    const idx = Number(ev.key) - 1;
    if (idx < G.hand.length) { G.selected = G.selected === idx ? -1 : idx; renderBattle(); }
  } else if ((ev.key === 'f' || ev.key === 'F') && G.selected >= 0) playCard(G.selected, 'front');
  else if ((ev.key === 'b' || ev.key === 'B') && G.selected >= 0) playCard(G.selected, 'back');
  else if (ev.key === ' ') { ev.preventDefault(); endTurn(); }
  else if (ev.key === 'Escape') { G.selected = -1; renderBattle(); }
});

// ---------- boot / screenshot poses ----------
renderCoverStats();
show('cover');
if (SHOT === 'battle' || SHOT === 'boss') {
  startRun('campaign', 'pyre-frost', 20261218);
  if (SHOT === 'boss') {
    G.bossIdx = 11;
    startBoss(11);
    G.boss.hp = 74; G.boss.burn = 4; G.boss.venom = 3; G.boss.weak = 2;
    G.playerHp = 52; G.block = 9; G.strength = 2; G.turn = 6;
  }
  // play one affordable card so the FATE row shows a flipped face, then select another
  const idx = G.hand.findIndex((c) => c.cost <= 1);
  if (idx >= 0) playCard(idx, 'front');
  const idx2 = G.hand.findIndex((c) => c.cost <= G.energy);
  if (idx2 >= 0) G.selected = idx2;
  renderBattle();
} else if (SHOT === 'proof') {
  show('proof');
} else if (SHOT === 'codex') {
  openCodex('cards');
} else if (SHOT === 'feats') {
  renderFeats(); show('feats');
}
window.__flipfate = { CARDS, BOSSES, DECKS, MODES, FEATS, get G() { return G; },
                      startRun, playCard, endTurn, save };
