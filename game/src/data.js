// FLIPFATE data: 8 suits x 24 variants = 192 double-faced cards,
// 16 bosses, 6 decks, 4 modes, 48 feats. All generated deterministically
// from the tables below; every number in the title is real and playable.

export const SUITS = {
  ember:  { name:'Ember',  icon:'🔥', c1:'#a8320d', c2:'#e85a1e', opp:'frost',
            kind:'dmg',   verb:'Deal',   noun:'damage',     extra:'burn' },
  frost:  { name:'Frost',  icon:'❄️', c1:'#0d4d73', c2:'#1b86b8', opp:'ember',
            kind:'block', verb:'Gain',   noun:'Block',      extra:'draw' },
  thorn:  { name:'Thorn',  icon:'🌿', c1:'#1d5c2e', c2:'#3d9950', opp:'dawn',
            kind:'venom', verb:'Apply',  noun:'Venom',      extra:'dmg' },
  dawn:   { name:'Dawn',   icon:'☀️', c1:'#8a5a08', c2:'#d99a16', opp:'thorn',
            kind:'heal',  verb:'Heal',   noun:'HP',         extra:'block' },
  storm:  { name:'Storm',  icon:'⚡', c1:'#4b2a8a', c2:'#7a4fd0', opp:'stone',
            kind:'zap',   verb:'Deal',   noun:'damage',     extra:'energy' },
  stone:  { name:'Stone',  icon:'🪨', c1:'#4a4038', c2:'#7d6f5f', opp:'storm',
            kind:'ward',  verb:'Gain',   noun:'Block',      extra:'strength' },
  shadow: { name:'Shadow', icon:'🌑', c1:'#232038', c2:'#4a4370', opp:'tide',
            kind:'drain', verb:'Drain',  noun:'HP',         extra:'weak' },
  tide:   { name:'Tide',   icon:'🌊', c1:'#0b5a63', c2:'#15919e', opp:'shadow',
            kind:'flow',  verb:'Draw',   noun:'cards',      extra:'heal' },
};
export const SUIT_KEYS = Object.keys(SUITS);

// 24 name-forms per suit: 6 roots x 4 endings, all distinct.
const ROOTS = {
  ember:['Cinder','Ember','Pyre','Ash','Flame','Coal'],
  frost:['Frost','Glacier','Rime','Winter','Sleet','Polar'],
  thorn:['Thorn','Briar','Venom','Ivy','Nettle','Bramble'],
  dawn:['Dawn','Sun','Halo','Aurora','Daybreak','Solar'],
  storm:['Storm','Thunder','Arc','Tempest','Volt','Gale'],
  stone:['Stone','Granite','Boulder','Crag','Onyx','Basalt'],
  shadow:['Shadow','Umbra','Dusk','Eclipse','Void','Night'],
  tide:['Tide','Wave','Current','Pearl','Lagoon','Surf'],
};
const ENDINGS = {
  ember:['Edge','Fang','Brand','Wrath'],   frost:['Veil','Aegis','Shard','Wall'],
  thorn:['Kiss','Spine','Snare','Bloom'],  dawn:['Grace','Mend','Blessing','Chalice'],
  storm:['Lash','Bolt','Surge','Crown'],   stone:['Guard','Pillar','Heart','Bastion'],
  shadow:['Bite','Veil','Requiem','Thief'],tide:['Gift','Song','Mirror','Embrace'],
};
export const TIERS = [
  { name:'Common', color:'#cfd6f2' }, { name:'Rare', color:'#4dc9ff' },
  { name:'Epic',   color:'#c792ff' }, { name:'Mythic', color:'#f2c14e' },
];

// Power budget per variant index 0..23 (tier = idx/6). Cost 0..3.
function faceFor(suitKey, idx, isBack) {
  const suit = SUITS[suitKey];
  const tier = Math.floor(idx / 6);
  const step = idx % 6;
  const power = 4 + tier * 3 + step;              // 4..21
  const scale = isBack ? 0.85 : 1;                // flipped face fires a touch softer
  let main = Math.max(1, Math.round(power * scale));
  if (suit.kind === 'heal') main = Math.max(2, Math.round(main * 0.42));
  if (suit.kind === 'block' || suit.kind === 'ward') main = Math.max(2, Math.round(main * 0.8));
  const extraAmt = Math.max(1, Math.round((1 + tier + (step > 3 ? 1 : 0)) * scale));
  const name = ROOTS[suitKey][step] + ' ' + ENDINGS[suitKey][tier];
  let text = '';
  const B = (n) => `<b>${n}</b>`;
  switch (suit.kind) {
    case 'dmg':   text = `Deal ${B(main)} damage. Apply ${B(extraAmt)} Burn.`; break;
    case 'block': text = `Gain ${B(main)} Block. Draw ${B(1)}.`; break;
    case 'venom': text = `Apply ${B(extraAmt + 1)} Venom. Deal ${B(Math.ceil(main / 2))}.`; break;
    case 'heal':  text = `Heal ${B(main)} HP. Gain ${B(extraAmt + 1)} Block.`; break;
    case 'zap':   text = `Deal ${B(Math.ceil(main * 0.8))} damage. Gain ${B(1)} Energy.`; break;
    case 'ward':  text = `Gain ${B(main)} Block. Gain ${B(extraAmt)} Strength.`; break;
    case 'drain': text = `Drain ${B(Math.ceil(main * 0.75))} HP. Apply ${B(extraAmt)} Weak.`; break;
    case 'flow':  text = `Draw ${B(1 + (tier > 1 ? 1 : 0))} cards. Heal ${B(Math.ceil(main / 3))}.`; break;
  }
  return { suit: suitKey, name, icon: suit.icon, kind: suit.kind,
           main, extra: extraAmt, tier, text,
           c1: suit.c1, c2: suit.c2 };
}

export const CARDS = [];
for (const suitKey of SUIT_KEYS) {
  for (let idx = 0; idx < 24; idx++) {
    const tier = Math.floor(idx / 6);
    const cost = idx % 6 === 5 ? Math.min(3, tier + 1) : Math.min(3, tier + (idx % 3 === 2 ? 1 : 0));
    CARDS.push({
      id: suitKey + '-' + idx,
      suit: suitKey,
      tier,
      rarity: TIERS[tier].name,
      rarityColor: TIERS[tier].color,
      cost,
      front: faceFor(suitKey, idx, false),
      back: faceFor(SUITS[suitKey].opp, idx, true),
    });
  }
}
export const cardById = (id) => CARDS.find((c) => c.id === id);

export const DECKS = [
  { id:'pyre-frost', name:'PYRE & FROST', suits:['ember','frost'], icons:'🔥❄️',
    c1:'#e85a1e', c2:'#1b86b8',
    desc:'Burn them down, then flip into ice walls. The classic two-faced duel.' },
  { id:'thorn-dawn', name:'THORN & DAWN', suits:['thorn','dawn'], icons:'🌿☀️',
    c1:'#3d9950', c2:'#d99a16',
    desc:'Venom that never stops, sunlight that never lets you fall. Outlast everything.' },
  { id:'storm-stone', name:'STORM & STONE', suits:['storm','stone'], icons:'⚡🪨',
    c1:'#7a4fd0', c2:'#7d6f5f',
    desc:'Lightning tempo into granite Strength. Every flip makes the next hit heavier.' },
  { id:'shadow-tide', name:'SHADOW & TIDE', suits:['shadow','tide'], icons:'🌑🌊',
    c1:'#4a4370', c2:'#15919e',
    desc:'Drain, weaken, draw, repeat. A hand that refills itself while the boss withers.' },
  { id:'wild-mix', name:'THE WILD MIX', suits:SUIT_KEYS, icons:'🃏⟳',
    c1:'#a8320d', c2:'#0b5a63',
    desc:'All 192 cards in the pool. No plan survives the first flip — that is the plan.' },
  { id:'mythic-vault', name:'MYTHIC VAULT', suits:SUIT_KEYS, icons:'👑✨', mythic:true,
    c1:'#8a5a08', c2:'#4b2a8a',
    desc:'Only Epic and Mythic faces. Absurd power, absurd costs. For fate gamblers.' },
];

export const MODES = [
  { id:'campaign', name:'CAMPAIGN', icon:'🏰',
    desc:'Climb all 16 bosses in order. Draft a new card after every victory.' },
  { id:'endless', name:'ENDLESS', icon:'♾️',
    desc:'Bosses return stronger forever. How deep does your fate run?' },
  { id:'daily', name:'DAILY SEED', icon:'📅',
    desc:'One seeded ladder for everyone today. Same shuffles, same bosses.' },
  { id:'mirror', name:'MIRROR DUEL', icon:'🪞',
    desc:'The boss plays your own deck, flipped. Beat your other face.' },
];

const B = (name, icon, epithet, hp, atk, trait, traitText, c1, c2) =>
  ({ name, icon, epithet, hp, atk, trait, traitText, c1, c2 });
export const BOSSES = [
  B('Pip the Imp','👺','Keeper of the First Flip', 42, 6, 'none', 'No tricks. Just teeth.', '#5c1608', '#a8320d'),
  B('Madame Rime','🧊','She collects warm hands', 52, 7, 'bulwark', 'Starts with 12 Block.', '#06283f', '#0d4d73'),
  B('Bramble Witch','🧙‍♀️','Her garden bites back', 58, 7, 'thorns', 'Reflects 2 damage per hit taken.', '#123d1e', '#1d5c2e'),
  B('Captain Volt','⚡','Pirate of the static sea', 64, 9, 'none', 'Hits hard, plans nothing.', '#2c1854', '#4b2a8a'),
  B('The Stone Confessor','🗿','Absolution, by weight', 84, 8, 'bulwark', 'Starts with 18 Block.', '#33291f', '#4a4038'),
  B('Sister Venom','🐍','A kiss in every cup', 72, 8, 'venom', 'Poisons you for 2 each turn.', '#14331c', '#2c7a3f'),
  B('Lord Cinder','🔥','Duke of the burning court', 80, 10, 'enrage', 'Below half HP: +4 damage.', '#5c1608', '#c2431a'),
  B('The Tide Widow','🌊','She drowned the moon once', 88, 9, 'regen', 'Heals 4 HP each turn.', '#06333a', '#0b5a63'),
  B('General Granite','🪖','Unmoved since the first war', 108, 10, 'bulwark', 'Starts with 24 Block.', '#2e2a24', '#5c5142'),
  B('Doctor Umbra','🦇','He operates on shadows', 96, 11, 'drain', 'Heals for half the damage he deals.', '#17142b', '#37315c'),
  B('Queen Aurora','👑','Sovereign of both dawns', 104, 11, 'regen', 'Heals 6 HP each turn.', '#5c3d05', '#a8740f'),
  B('The Storm Shepherd','🌩️','His flock is lightning', 112, 13, 'enrage', 'Below half HP: +5 damage.', '#241245', '#5d38b8'),
  B('Grandma Thorn','👵','Knits with briars', 118, 11, 'thorns', 'Reflects 3 damage per hit taken.', '#1a4526', '#3d9950'),
  B('The Frost Giant','🥶','Winter, given a grudge', 142, 13, 'bulwark', 'Starts with 30 Block.', '#0a2f47', '#146b96'),
  B('Saint Eclipse','🌒','Half light, half hunger', 132, 14, 'drain', 'Heals for half the damage he deals.', '#1d1836', '#4a4370'),
  B('FATE ITSELF','🎭','The card beneath all cards', 168, 15, 'enrage', 'Below half HP: +6 damage. It knows your hand.', '#3a2703', '#8a5a08'),
];

// 48 feats: stat key + goal. Stats accumulate across runs (localStorage).
const F = (icon, name, desc, stat, goal) => ({ icon, name, desc, stat, goal });
export const FEATS = [
  F('🃏','First Flip','Play your first card','plays',1),
  F('⟳','Fate Fires','Let a flipped face fire next turn','fateFired',1),
  F('🔥','Kindling','Deal 100 total damage','dmgDealt',100),
  F('🌋','Wildfire','Deal 1,000 total damage','dmgDealt',1000),
  F('☄️','Extinction','Deal 5,000 total damage','dmgDealt',5000),
  F('💥','Heavy Hand','Land a single hit of 15+','maxHit',15),
  F('🧨','Demolition','Land a single hit of 25+','maxHit',25),
  F('🛡️','First Wall','Gain Block for the first time','blockGained',1),
  F('🧱','Fortress','Gain 300 total Block','blockGained',300),
  F('🏯','Immovable','Gain 1,500 total Block','blockGained',1500),
  F('💚','Mended','Heal 50 total HP','healed',50),
  F('🌿','Evergreen','Heal 400 total HP','healed',400),
  F('🎴','Card Sharp','Draw 50 extra cards','drawn',50),
  F('📚','Archivist','Draw 300 extra cards','drawn',300),
  F('🐍','Venomous','Apply 40 total Venom','venomApplied',40),
  F('☠️','Slow Death','Apply 200 total Venom','venomApplied',200),
  F('🔥','Arsonist','Apply 40 total Burn','burnApplied',40),
  F('🏆','First Blood','Defeat your first boss','bossesBeaten',1),
  F('⚔️','Boss Hunter','Defeat 8 bosses','bossesBeaten',8),
  F('👑','Fate Breaker','Defeat all 16 bosses in one run','bestRunBosses',16),
  F('🏰','Campaigner','Start 5 runs','runs',5),
  F('♾️','Deep Diver','Reach boss 10 in Endless','endlessBest',10),
  F('📅','Daily Ritual','Finish a Daily Seed run','dailyDone',1),
  F('🪞','Mirror, Mirror','Win a Mirror Duel boss','mirrorWins',1),
  F('✨','Flawless','Beat a boss without losing HP','flawless',1),
  F('💎','Untouchable','Beat 5 bosses flawlessly','flawless',5),
  F('❤️','Last Breath','Win a boss fight at 5 HP or less','clutch',1),
  F('🩸','Blood Price','Win at 1 HP','clutch1',1),
  F('⟳','Double Dealer','Play 25 cards','plays',25),
  F('🎭','Two-Faced','Play 150 cards','plays',150),
  F('🃏','Deck of Fates','Play 500 cards','plays',500),
  F('🌊','Fate Engine','Have 3 flipped faces fire in one turn','fateTriple',1),
  F('⚡','Overcharged','Gain 30 total Energy from cards','energyGained',30),
  F('💪','Strongarm','Reach 6 Strength in a fight','maxStrength',6),
  F('🌑','Weakening','Apply 30 total Weak','weakApplied',30),
  F('🧛','Leech','Drain 100 total HP','drained',100),
  F('📖','Codex Reader','Open the Codex','codexOpened',1),
  F('▦','Completionist','View all 8 suits in the Codex','suitsViewed',8),
  F('🎁','Drafter','Draft 10 reward cards','drafted',10),
  F('👑','Mythic Taste','Draft a Mythic card','mythicDrafted',1),
  F('⏳','Marathon','Play 100 total turns','turns',100),
  F('🕰️','Eternal','Play 500 total turns','turns',500),
  F('🔁','Full Circle','Play both faces of one card across a run','bothFaces',1),
  F('🎲','Fate Gambler','Win a fight with the Mythic Vault deck','vaultWin',1),
  F('🌀','Wild Heart','Win a fight with the Wild Mix deck','wildWin',1),
  F('🏅','Veteran','Defeat 50 bosses in total','bossesBeaten',50),
  F('🌟','Legend','Defeat 150 bosses in total','bossesBeaten',150),
  F('🎭','FATE ITSELF','Defeat the final boss','finalBoss',1),
];
