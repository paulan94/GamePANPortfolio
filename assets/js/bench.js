/* The test bench on the Windwalker page. A small model of Windwalker's combat, rebuilt for this page
   from the rules in my devlogs. It is not the game's code and the numbers are illustrative.
   First half: the model, pure functions, no page. Second half: the view.
   Tests: tests/bench.test.mjs (outside the published site).

   FROM THE DEVLOGS
   - Player power level per level: about 4 (levels 1-10), 6 (11-30), 8 (31-100).
   - Average item power level per level: 1.3, 1.9, 2.25, 2.6, 2.7, 2.92, 3.13, 3.47, 4.19 by level band.
   - Monster budget = player base power level + one average item at that level (15 -> 70 + 28.5).
   - 1 Str = +2 phys dmg, +1.5 hp, +0.5 phys def (+0.2 hp regen), worth about 1.25. 2.5 phys dmg = 1.
   - Damage = ATK * ATK / (ATK + DEF). Flat 33% dodge for everyone, later eased by the attacker's DEX.
   - Rarity gives 1 to 5 stats (4 at most, plus 1 on amulets). A duplicate stat is retried twice,
     and a duplicate that still lands is worth 25% less.
   - Monsters: baseline stats from the type, then an archetype pushes stats up to the budget, with
     "smart" allocation (no power wasted on mana) and a minimum health per level.
   - Initiative order, fixed for the fight; summoned units join at the end of the queue.
   - Targets are picked by threat. The fight runs until one side is left.
   - The AI's chain: roll for a basic attack first; then cleanse if someone is debuffed; summon if
     the side has fewer than 3; heal if an ally is under the heal threshold; buff; target-all if 2 or
     more enemies are up; single-target spell; else basic attack. Each cast has its own roll.
   - In the automated test the player's side is played by the same AI. Cooldowns are ignored.
   - Summons get their caster's defences. Statuses: burn (damage over time), stun.
   - The Bandwagon appears at levels 21 to 40.

   INVENTED FOR THIS PAGE (correct me)
   - What a point is worth, apart from Str and phys dmg: mag dmg 0.4, hp 0.15, phys/mag def 0.3,
     mana 0.15; Dex, Int and Con each 1.25 like Str.
   - 1 Int = +2 mag dmg, +0.5 mag def, +1.5 mana (mana is never spent here).
     1 Dex = +1 phys dmg, initiative, crit. 1 Con = +5 hp, +0.8 phys def, +0.8 mag def.
   - Everyone starts with 20 + 2 x level health before stats. Hp regen is left out.
   - Class gains per level, as shares of Str/Dex/Int/Con: Warrior 45/15/5/35, Mage 10/15/60/15,
     Ranger 20/50/10/20. Classes start at level 10 in the game; here they apply from level 1.
   - Five common items per player: a class weapon, three armour pieces, an amulet. Each item's
     power level is the average for the level, give or take 20%. Stat odds per item type are below.
   - Pets use the monster budget and come from four of the monster types.
   - Monster types, names, spells and odds (all of TYPES below), except the Bandwagon's level range.
     Half a monster's budget is baseline, half comes from the archetype in steps of 8%.
   - Spell numbers: single-target 1.4 x a basic attack; target-all is that times the slider; heal
     1.2 x mag dmg; heal threshold 40%; burn 20% of the caster's mag dmg for 3 turns; stun 1 turn;
     buffs last 3 turns (Harden +50% defence, War Cry +30% damage); summon hp 1.5 x and attack 0.5 x
     the caster's mag dmg.
   - Cast chances: cleanse 80, summon 60, heal 70, buff 35, target-all 60, single 70, each moved up
     to 10 either way per monster. The player's side rolls a basic attack 30% of the time.
   - Crit: 50% x DEX / (DEX + 3 x level), for 1.5 x damage. Hits vary by 10% either way.
   - DEX dodge rule: 33% x K / (K + attacker DEX), K = 3 x level. Initiative: DEX + up to 3 x level.
   - Threat: player 10, summons 12, monsters and pets by type (Shellback 30).
   - Health left: the player's own health at the end, as a share, averaged over every fight.
   - A fight still going after 300 turns counts as a loss. It is rare: two defensive monsters
     that cannot hurt each other. */
(function (root) {
'use strict';

// ---------- model ----------
function rng32(a) {                                   // mulberry32
  return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function mix(a, b, c) {                               // one seed from three numbers
  var h = Math.imul((a ^ 0x9E3779B9) >>> 0, 0x85EBCA6B); h ^= h >>> 13;
  h = Math.imul(h ^ (b + 0x7F4A7C15), 0xC2B2AE35); h ^= h >>> 16;
  h = Math.imul(h ^ (c + 0x165667B1), 0x27D4EB2F); return (h ^ h >>> 15) >>> 0;
}
function pick(r, list) { return list[Math.floor(r() * list.length)]; }
function weighted(r, w) {                             // w: {key: weight}
  var k, t = 0; for (k in w) t += w[k];
  t *= r(); for (k in w) { t -= w[k]; if (t < 0) return k; } return k;
}

var PLAYER_GAIN = [[10, 4], [30, 6], [100, 8]];
var ITEM_GAIN = [[10, 1.3], [20, 1.9], [30, 2.25], [40, 2.6], [70, 2.7], [80, 2.92], [90, 3.13], [99, 3.47], [100, 4.19]];
var WORTH = { str: 1.25, dex: 1.25, int: 1.25, con: 1.25, patk: 0.4, matk: 0.4, hp: 0.2, pdef: 0.3, mdef: 0.3, mana: 0.15 };
var DODGE = 0.33, HEAL_AT = 0.4, MAX_TURNS = 300;
var CHAIN = ['cleanse', 'summon', 'heal', 'buff', 'all', 'single'];
var CAST = { cleanse: 80, summon: 60, heal: 70, buff: 35, all: 60, single: 70 };
var DEFAULTS = { level: 25, def: 1, aoe: 0.5, dexDodge: false, basic: 35 };
var FIXES = { def: 2, dexDodge: true };               // the two changes from the automated-testing post
var SEED = 20230311;

function playerPL(level) {
  var pl = 0, from = 0;
  PLAYER_GAIN.forEach(function (b) { pl += Math.max(0, Math.min(level, b[0]) - from) * b[1]; from = b[0]; });
  return pl;
}
function itemPL(level) {
  for (var i = 0; i < ITEM_GAIN.length; i++) if (level <= ITEM_GAIN[i][0]) return ITEM_GAIN[i][1] * level;
  return ITEM_GAIN[ITEM_GAIN.length - 1][1] * level;
}
function monsterPL(level) { return playerPL(level) + itemPL(level); }
function worth(stats) { var k, pl = 0; for (k in stats) pl += stats[k] * WORTH[k]; return pl; }
function add(stats, k, v) { stats[k] = (stats[k] || 0) + v; }

var CLASSES = {
  warrior: { name: 'Warrior', gain: { str: 0.45, dex: 0.15, int: 0.05, con: 0.35 },
    weapon: { patk: 5, str: 3, dex: 1 }, armour: { hp: 3, con: 3, pdef: 3, mdef: 1, str: 1 },
    spells: { single: { name: 'Shield Bash', mult: 2, stun: 0.25 }, all: { name: 'Cleave', mult: 2 }, buff: { name: 'War Cry', buff: 'up' } } },
  mage: { name: 'Mage', gain: { str: 0.1, dex: 0.15, int: 0.6, con: 0.15 },
    weapon: { matk: 5, int: 3, mana: 1 }, armour: { int: 3, mana: 3, mdef: 3, hp: 1, con: 1 },
    spells: { single: { name: 'Firebolt', magic: 1, mult: 2, burn: 0.4 }, all: { name: 'Firestorm', magic: 1, mult: 2, burn: 0.3 }, summon: { name: 'Summon Familiar', unit: 'Familiar' } } },
  ranger: { name: 'Ranger', gain: { str: 0.2, dex: 0.5, int: 0.1, con: 0.2 },
    weapon: { patk: 4, dex: 4, str: 1 }, armour: { dex: 3, hp: 2, con: 2, pdef: 2, mdef: 1 },
    spells: { single: { name: 'Aimed Shot', mult: 2 }, all: { name: 'Volley', mult: 2 } } }
};
var ITEM_STATS = {
  amulet: { str: 1, dex: 1, int: 1, con: 1, patk: 1, matk: 1, hp: 1, pdef: 1, mdef: 1, mana: 1 }
};
var SLOTS = ['weapon', 'armour', 'armour', 'armour', 'amulet'];

function classStats(cls, level) {
  var k, points = playerPL(level) / 1.25, s = {};
  for (k in CLASSES[cls].gain) s[k] = points * CLASSES[cls].gain[k];
  return s;
}
// rarity 0 (common) to 4 (ultra rare): one stat per tier, 4 at most, one more on an amulet
function genItem(r, level, rarity, type, cls) {
  var odds = CLASSES[cls][type] || ITEM_STATS[type];
  var n = Math.min(rarity + 1, 4) + (type === 'amulet' ? 1 : 0), share = itemPL(level) * (0.8 + 0.4 * r()) / n;
  var stats = {}, i, k, tries;
  for (i = 0; i < n; i++) {
    k = weighted(r, odds);
    for (tries = 0; tries < 2 && stats[k]; tries++) k = weighted(r, odds);
    add(stats, k, share * (stats[k] ? 0.75 : 1) / WORTH[k]);
  }
  return { type: type, stats: stats, pl: worth(stats) };
}

var ARCHETYPES = {
  offensive: { str: 3, dex: 2, patk: 3 },
  defensive: { hp: 3, con: 3, pdef: 2, mdef: 2 },
  spellcaster: { int: 4, matk: 3, mdef: 2 }
};
var TYPES = {
  slime: { name: 'Slime', levels: [1, 60], base: { hp: 0.5, con: 0.3, str: 0.2 }, kinds: ['defensive', 'offensive'], basic: 20, threat: 12, pet: 1,
    names: ['Pip', 'Dot', 'Blob', 'Ooze'], spells: {} },
  shellback: { name: 'Shellback', levels: [1, 60], base: { con: 0.5, hp: 0.3, str: 0.2 }, kinds: ['defensive'], basic: 5, threat: 30, pet: 1,
    names: ['Brick', 'Crag', 'Dom', 'Pebble'], spells: { buff: { name: 'Harden', buff: 'hard' } } },
  imp: { name: 'Cinder Imp', levels: [5, 60], base: { int: 0.4, dex: 0.4, hp: 0.2 }, kinds: ['spellcaster', 'offensive'], basic: -10, threat: 8, pet: 1,
    names: ['Fizz', 'Ember', 'Tack', 'Soot'], spells: { all: { name: 'Flare', magic: 1, mult: 2, burn: 0.3 } } },
  hexer: { name: 'Hexer', levels: [10, 60], base: { int: 0.5, con: 0.3, hp: 0.2 }, kinds: ['spellcaster'], basic: -10, threat: 8, pet: 1,
    names: ['Odile', 'Vex', 'Moth', 'Agnes'], spells: { cleanse: { name: 'Purge' }, heal: { name: 'Mend' }, single: { name: 'Hex Bolt', magic: 1, mult: 2, burn: 0.4 } } },
  piper: { name: 'Bone Piper', levels: [15, 60], base: { int: 0.4, con: 0.3, hp: 0.3 }, kinds: ['spellcaster'], basic: 0, threat: 10,
    names: ['Mort', 'Reed', 'Clatter', 'Fife'], spells: { summon: { name: 'Call Rat', unit: 'Rat' }, single: { name: 'Dirge', magic: 1, mult: 2, stun: 0.25 } } },
  bandwagon: { name: 'Bandwagon', levels: [21, 40], base: { hp: 0.2, str: 0.4, dex: 0.4 }, kinds: ['offensive'], basic: 0, threat: 10,
    names: ['Gus', 'Hank', 'Otis', 'Earl'], spells: { all: { name: 'Pile On', mult: 2 } } }
};
function typesAt(level, petsOnly) {
  return Object.keys(TYPES).filter(function (k) { var t = TYPES[k]; return level >= t.levels[0] && level <= t.levels[1] && (!petsOnly || t.pet); });
}

// stats -> a unit that can fight
function unit(name, kind, side, level, s, extra) {
  var g = function (k) { return s[k] || 0; }, hp = Math.round(20 + 2 * level + g('hp') + 1.5 * g('str') + 5 * g('con')), u = {
    name: name, kind: kind, side: side, hp: hp, max: hp, dex: g('dex'),
    patk: g('patk') + 2 * g('str') + g('dex'), matk: g('matk') + 2 * g('int'),
    pdef: g('pdef') + 0.5 * g('str') + 0.4 * g('con'), mdef: g('mdef') + 0.5 * g('int') + 0.4 * g('con'),
    crit: 0.5 * g('dex') / (g('dex') + 3 * level), threat: 10, basic: 30, spells: {}, cast: CAST,
    burn: 0, burnDmg: 0, stun: 0, hard: 0, up: 0, pl: worth(s)
  }, k;
  for (k in extra) u[k] = extra[k];
  return u;
}
function genPlayer(r, cls, level, rarity) {
  var s = classStats(cls, level), items = SLOTS.map(function (type) { return genItem(r, level, rarity, type, cls); }), k;
  items.forEach(function (it) { for (k in it.stats) add(s, k, it.stats[k]); });
  return unit(CLASSES[cls].name, 'player', 0, level, s, { spells: CLASSES[cls].spells, cls: cls, items: items });
}
// type sets the baseline, archetype pushes stats until the power level budget is spent
function genMonster(r, level, type, archetype, side, basic) {
  var T = TYPES[type], budget = monsterPL(level), s = {}, k, step = budget * 0.08, left, cast = {}, floor = 20 + 4 * level;
  for (k in T.base) s[k] = budget * 0.5 * T.base[k] / WORTH[k];
  for (left = budget * 0.5; left > 0.001; left -= step) { k = weighted(r, ARCHETYPES[archetype]); add(s, k, Math.min(step, left) / WORTH[k]); }
  for (k in CAST) cast[k] = CAST[k] + Math.round(r() * 20 - 10);
  var u = unit(T.name + ' ' + pick(r, T.names), side ? 'monster' : 'pet', side, level, s, {
    type: type, archetype: archetype, threat: T.threat, spells: T.spells, cast: cast,
    basic: Math.max(0, Math.min(100, basic + T.basic + Math.round(r() * 10 - 5)))
  });
  if (u.max < floor) u.hp = u.max = floor;              // minimum health for the level
  return u;
}
function genSummon(caster, name) {
  var hp = Math.round(1.5 * caster.matk);
  return { name: name, kind: 'summon', side: caster.side, hp: hp, max: hp, dex: 0, patk: 0, matk: 0.5 * caster.matk, pdef: caster.pdef, mdef: caster.mdef,
    crit: 0, threat: 12, basic: 100, spells: {}, cast: CAST, burn: 0, burnDmg: 0, stun: 0, hard: 0, up: 0, magic: 1 };
}

// One fight. Encounter i is the same pet and monsters for every class; the rolls differ.
function newFight(cfg, cls, seed, i) {
  var enc = rng32(mix(seed, i, 0)), level = cfg.level, pool = typesAt(level), pets = typesAt(level, true), units = [], n, t, taken = {};
  var S = { cfg: cfg, cls: cls, K: 3 * level, turn: 0, ptr: 0, over: false, win: false, rng: null, units: units, order: null, dodges: 0 };
  t = pick(enc, pets);
  var pet = genMonster(enc, level, t, pick(enc, TYPES[t].kinds), 0, DEFAULTS.basic);
  for (n = 0; n < 3; n++) { t = pick(enc, pool); units.push(genMonster(enc, level, t, pick(enc, TYPES[t].kinds), 1, cfg.basic)); }
  S.player = genPlayer(rng32(mix(seed, i, 1 + Object.keys(CLASSES).indexOf(cls))), cls, level, 0);
  units.unshift(S.player, pet);
  units.forEach(function (u, j) {                       // no two with the same name in one fight
    var T = TYPES[u.type];
    while (T && taken[u.name]) u.name = T.name + ' ' + T.names[(T.names.indexOf(u.name.split(' ').pop()) + 1) % T.names.length];
    taken[u.name] = 1; u.slot = j < 2 ? j : j - 2;
  });
  S.rng = rng32(mix(seed, i, 10 + Object.keys(CLASSES).indexOf(cls)));
  units.forEach(function (u) { u.init = u.dex + S.rng() * 3 * level; });
  S.order = units.slice().sort(function (a, b) { return b.init - a.init; });
  return S;
}
function alive(S, side) { return S.units.filter(function (u) { return u.side === side && u.hp > 0; }); }
function byThreat(r, list) {
  var t = 0, i; for (i = 0; i < list.length; i++) t += list[i].threat;
  t *= r(); for (i = 0; i < list.length; i++) { t -= list[i].threat; if (t < 0) return list[i]; }
  return list[list.length - 1];
}
function strike(S, a, t, magic, mult, sp, ev) {
  var r = S.rng, h = { to: t }, atk, def, d;
  if (r() < (S.cfg.dexDodge ? DODGE * S.K / (S.K + a.dex) : DODGE)) { h.dodged = true; S.dodges++; }
  else {
    S.dodges = 0;
    atk = (magic ? a.matk : a.patk) * (a.up > 0 ? 1.3 : 1); def = (magic ? t.mdef : t.pdef) * (t.hard > 0 ? 1.5 : 1) * S.cfg.def;
    d = atk * atk / (atk + def) * mult * (0.9 + 0.2 * r());
    if (r() < a.crit) { d *= 1.5; h.crit = true; }
    h.dmg = d = Math.max(1, Math.round(d)); h.left = t.hp; t.hp = Math.max(0, t.hp - d); h.dead = t.hp === 0;
    if (!h.dead && sp && sp.burn && r() < sp.burn) { t.burn = 3; t.burnDmg = Math.max(1, Math.round(0.2 * a.matk)); h.burn = true; }
    if (!h.dead && sp && sp.stun && r() < sp.stun) { t.stun = 1; h.stun = true; }
  }
  ev.hits.push(h);
}
// One character's turn. Returns what happened, with every check the AI made.
function step(S) {
  if (S.over) return null;
  var u, r = S.rng, ev, mates, foes, roll, i, c, sp = null, kind, ref, low, slot;
  do { u = S.order[S.ptr]; S.ptr = (S.ptr + 1) % S.order.length; } while (u.hp <= 0);
  ev = { n: ++S.turn, who: u, checks: [], hits: [] };
  if (u.burn > 0) { u.burn--; ev.burned = Math.min(u.hp, u.burnDmg); u.hp -= ev.burned; }
  if (u.hard > 0) u.hard--;
  if (u.up > 0) u.up--;
  if (u.hp <= 0) ev.act = 'died';
  else if (u.stun > 0) { u.stun--; ev.act = 'stunned'; }
  else {
    mates = alive(S, u.side); foes = alive(S, 1 - u.side);
    roll = 1 + Math.floor(r() * 100);
    ev.checks.push({ k: 'basic', cond: true, roll: roll, need: u.basic, ok: roll <= u.basic });
    for (i = 0; roll > u.basic && !sp && i < CHAIN.length; i++) {
      kind = CHAIN[i]; if (!u.spells[kind]) continue;
      c = { k: kind, cond: true };
      if (kind === 'cleanse') { c.ref = mates.filter(function (m) { return m.burn > 0 || m.stun > 0; })[0]; c.cond = !!c.ref; if (c.ref) c.why = c.ref.burn > 0 ? 'burn' : 'stun'; }
      else if (kind === 'heal') { low = mates.slice().sort(function (a, b) { return a.hp / a.max - b.hp / b.max; })[0]; c.cond = low.hp / low.max < HEAL_AT; if (c.cond) c.ref = low; }
      else if (kind === 'summon') { c.count = mates.length; c.cond = mates.length < 3; }
      else if (kind === 'all') { c.count = foes.length; c.cond = foes.length >= 2; }
      if (c.cond) { c.roll = 1 + Math.floor(r() * 100); c.need = u.cast[kind]; c.ok = c.roll <= c.need; }
      ev.checks.push(c);
      if (c.ok) { sp = u.spells[kind]; ref = c.ref; }
    }
    ev.act = sp ? kind : 'basic'; ev.spell = sp;
    if (!sp) strike(S, u, byThreat(r, foes), u.magic, 1, null, ev);
    else if (kind === 'single') strike(S, u, byThreat(r, foes), sp.magic, sp.mult, sp, ev);
    else if (kind === 'all') foes.forEach(function (f) { strike(S, u, f, sp.magic, sp.mult * S.cfg.aoe, sp, ev); });
    else if (kind === 'cleanse') { ev.ref = ref; ref.burn = 0; ref.stun = 0; }
    else if (kind === 'heal') { ev.ref = ref; ev.heal = Math.min(ref.max - ref.hp, Math.round(1.2 * u.matk)); ref.hp += ev.heal; }
    else if (kind === 'buff') { ev.again = u[sp.buff] > 0; mates.forEach(function (m) { m[sp.buff] = 3; }); }
    else if (kind === 'summon') {
      ev.ref = ref = genSummon(u, sp.unit);
      for (slot = 0; slot < 3; slot++) if (!S.units.some(function (m) { return m.side === u.side && m.slot === slot && m.hp > 0; })) break;
      ref.slot = slot; S.units.push(ref); S.order.push(ref);
    }
  }
  if (!alive(S, 1).length) { S.over = true; S.win = true; }
  else if (!alive(S, 0).length || S.turn >= MAX_TURNS) { S.over = true; S.win = false; S.capped = S.turn >= MAX_TURNS; }
  ev.over = S.over;
  return ev;
}
function runFight(cfg, cls, seed, i) {
  var S = newFight(cfg, cls, seed, i);
  while (!S.over) step(S);
  return { win: S.win, turns: S.turn, hp: S.player.hp / S.player.max, capped: !!S.capped };
}
// Fights from..to-1 for all three classes, added into acc (so the page can run it in chunks).
function runBatch(cfg, seed, from, to, acc) {
  acc = acc || {};
  Object.keys(CLASSES).forEach(function (cls) {
    var a = acc[cls] || (acc[cls] = { n: 0, wins: 0, turns: 0, hp: 0, capped: 0 }), i, f;
    for (i = from; i < to; i++) { f = runFight(cfg, cls, seed, i); a.n++; a.wins += f.win ? 1 : 0; a.turns += f.turns; a.hp += f.hp; a.capped += f.capped ? 1 : 0; }
  });
  return acc;
}
function summary(acc) {
  var out = {};
  Object.keys(acc).forEach(function (cls) { var a = acc[cls]; out[cls] = { win: Math.round(100 * a.wins / a.n), turns: Math.round(10 * a.turns / a.n) / 10, hp: Math.round(100 * a.hp / a.n) }; });
  return out;
}

// What one turn looks like in words: a row per check the AI made, then the outcome.
var ASK = { basic: 'Basic attack?', cleanse: 'Cleanse?', summon: 'Summon?', heal: 'Heal?', buff: 'Buff?', all: 'Target-all?', single: 'Single target?' };
function tell(ev) {
  var u = ev.who.name, sp = ev.spell, last = ev.checks[ev.checks.length - 1], rows = ev.checks.map(function (c) {
    var found =
      c.k === 'cleanse' ? (c.cond ? c.ref.name + (c.why === 'burn' ? ' is burning. ' : ' is stunned. ') : 'Nobody is debuffed') :
      c.k === 'summon' ? 'Side has ' + c.count + (c.cond ? ', room for one. ' : ', full') :
      c.k === 'heal' ? (c.cond ? c.ref.name + ' is under 40%. ' : 'Nobody is under 40%') :
      c.k === 'all' ? c.count + (c.cond ? ' enemies up. ' : ' enemy up, needs 2') : '';
    return [ASK[c.k], found + (c.cond ? 'Roll ' + c.roll + ', needs ' + c.need + ' or under' : ''), c.ok ? (c.k === 'basic' ? 'Yes' : 'Cast') : 'No'];
  });
  function after(h) { return h.dead ? ' is down' : h.burn ? ' is burning' : h.stun ? ' is stunned' : ''; }
  function one(h) { return h.dodged ? '. ' + h.to.name + ' dodges.' : ': ' + h.dmg + (h.crit ? ', a crit.' : '.') + (after(h) ? ' ' + h.to.name + after(h) + '.' : ''); }
  var h = ev.hits[0], line =
    ev.act === 'died' ? u + ' burns for ' + ev.burned + ' and is down.' :
    ev.act === 'stunned' ? u + ' is stunned and misses the turn.' :
    ev.act === 'basic' ? u + (last.ok ? ' attacks ' : rows.length > 1 ? ' casts nothing and attacks ' : ' has no spells and attacks ') + h.to.name + one(h) :
    ev.act === 'single' ? u + ' casts ' + sp.name + ' on ' + h.to.name + one(h) :
    ev.act === 'all' ? u + ' casts ' + sp.name + '. ' + ev.hits.map(function (x) { return x.to.name + (x.dodged ? ' dodges' : ' takes ' + x.dmg + (x.crit ? ', a crit,' : '') + (after(x) ? ' and' + after(x) : '')); }).join('. ') + '.' :
    ev.act === 'cleanse' ? u + ' casts ' + sp.name + ' on ' + ev.ref.name + '. No more ' + (last.why === 'burn' ? 'burn.' : 'stun.') :
    ev.act === 'heal' ? u + ' casts ' + sp.name + ' on ' + ev.ref.name + ': +' + ev.heal + ' health.' :
    ev.act === 'buff' ? u + ' casts ' + sp.name + '. That side ' + (sp.buff === 'hard' ? 'takes less damage' : 'hits harder') + ' for 3 turns.' :
    u + ' casts ' + sp.name + '. A ' + ev.ref.name + ' joins at the end of the queue.';
  return { rows: rows, line: (ev.burned && ev.act !== 'died' ? 'Burns for ' + ev.burned + '. ' : '') + line };
}

var Model = { SEED: SEED, DEFAULTS: DEFAULTS, FIXES: FIXES, CLASSES: CLASSES, TYPES: TYPES, ARCHETYPES: ARCHETYPES, WORTH: WORTH, MAX_TURNS: MAX_TURNS,
  rng32: rng32, mix: mix, playerPL: playerPL, itemPL: itemPL, monsterPL: monsterPL, worth: worth, classStats: classStats, genItem: genItem, genPlayer: genPlayer,
  genMonster: genMonster, typesAt: typesAt, newFight: newFight, step: step, tell: tell, runFight: runFight, runBatch: runBatch, summary: summary };
if (typeof module !== 'undefined' && module.exports) module.exports = Model;
root.WWBench = Model;

// ---------- view ----------
if (typeof document === 'undefined') return;
var box = document.getElementById('bench');
if (!box) return;
function $(q, el) { return (el || box).querySelector(q); }
function $$(q, el) { return [].slice.call((el || box).querySelectorAll(q)); }
function copy(o) { var k, c = {}; for (k in o) c[k] = o[k]; return c; }
function same(a, b) { for (var k in a) if (a[k] !== b[k]) return false; return true; }

var N = 500, WATCH = 4297;                              // fight 4297 has a bit of everything
var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
var form = $('.b-tune'), go = $('.b-go'), status = $('.b-status'), cap = $('.b-cap'), rows = $$('.b-table tbody tr');
var SHOW = { level: function (v) { return 'Level ' + v; }, def: function (v) { return v + '\u00d7'; }, aoe: function (v) { return Math.round(v * 100) + '%'; },
  dexDodge: function (v) { return v ? 'Eased by DEX' : 'Flat 33%'; }, basic: function (v) { return v + '%'; } };
var cfg = copy(DEFAULTS), ran = copy(DEFAULTS), seed = SEED, runNo = 1, busy = false, first = {}, res, prev = null;
rows.forEach(function (tr) { var d = tr.dataset; first[d.cls] = { win: +d.win, turns: +d.turns, hp: +d.hp }; });
res = first;

function put(td, now, was) { $('b', td).textContent = now; $('small', td).textContent = was ? 'was ' + was : ''; }
function show(r, was) {
  rows.forEach(function (tr) {
    var v = r[tr.dataset.cls], w = was && was[tr.dataset.cls], td = tr.children;
    put(td[1], v.win + '%', w && w.win + '%'); put(td[2], v.turns.toFixed(1), w && w.turns.toFixed(1)); put(td[3], v.hp + '%', w && w.hp + '%');
    $('.b-now', tr).style.width = v.win + '%'; $('.b-was', tr).style.width = (w ? w.win : 0) + '%';
  });
  box.classList.toggle('cmp', !!was);
}
function caption() { cap.textContent = 'Run ' + runNo + ' \u00b7 ' + N + ' fights per class \u00b7 seed ' + seed; }
// the controls: read them, show their values, and say when the numbers on screen are out of date
function tune(restart) {
  cfg = { level: +form.level.value, def: +form.def.value, aoe: form.aoe.value / 100, dexDodge: form.dodge.value === '1', basic: +form.basic.value };
  $$('.b-ctl', form).forEach(function (c) {
    var k = c.dataset.k, out = $('output', c);
    if (out) out.textContent = SHOW[k](cfg[k]);
    $('.b-from', c).textContent = cfg[k] === ran[k] ? '' : 'last run: ' + SHOW[k](ran[k]);
  });
  var stale = !same(cfg, ran);
  box.classList.toggle('stale', stale);
  if (!busy && (stale || /^Settings/.test(status.textContent))) status.textContent = stale ? 'Settings changed. Run again to compare.' : '';
  if (restart) begin();
}
function run() {
  if (busy) return;
  var c = copy(cfg), fresh = same(c, ran), acc = {}, i = 0, old = res;
  busy = true; runNo++; if (fresh) seed++;
  box.classList.add('busy'); status.textContent = '';
  (function chunk() {
    var to = Math.min(N, i + (calm ? 100 : 20));
    runBatch(c, seed, i, to, acc); i = to;
    go.textContent = 'Running ' + i + ' of ' + N; go.style.setProperty('--p', i / N);
    if (!calm || i === N) show(summary(acc), old);
    if (i < N) return setTimeout(chunk, 16);
    prev = old; res = summary(acc); ran = c; busy = false;
    box.classList.remove('busy'); go.textContent = 'Run ' + N + ' fights'; caption(); tune();
    status.innerHTML = 'Run ' + runNo + ' done. ' + (fresh ? 'A new set of ' + N + ' encounters, same settings.' : 'The same ' + N + ' encounters, new settings.') +
      '<span class="sr"> Win rates: ' + Object.keys(res).map(function (k) { return CLASSES[k].name + ' ' + res[k].win + '%'; }).join(', ') + '.</span>';
  })();
}
function reset() {
  if (busy) return;
  form.reset(); ran = copy(DEFAULTS); seed = SEED; runNo = 1;
  if (res !== first) { prev = res; res = first; }
  show(res, prev); caption(); tune(true);
  status.textContent = 'Back to my first test.';
}
go.addEventListener('click', run);
$('.b-reset').addEventListener('click', reset);
form.addEventListener('input', function () { tune(); });
form.addEventListener('change', function () { tune(true); });
form.addEventListener('submit', function (e) { e.preventDefault(); });

// ---------- one fight, a turn at a time ----------
var F = { cls: 'mage', no: 0, S: null, timer: 0, said: {} };
var field = $('.b-field'), order = $('.b-order'), now = $('.b-turn'), log = $('.b-log'), nextB = $('.b-next'), playB = $('.b-play');
function short(u) { return u.type ? u.name.split(' ').pop() : u.name; }
function token(u, ev) {
  if (!u) return '<li class="tok none">empty</li>';
  var st = [], hit = ev && (ev.ref === u || ev.hits.some(function (h) { return h.to === u; }));
  if (u.burn > 0) st.push('burning');
  if (u.stun > 0) st.push('stunned');
  if (u.hard > 0) st.push('hardened');
  if (u.up > 0) st.push('war cry');
  return '<li class="tok' + (u.hp > 0 ? '' : ' dead') + (ev && ev.who === u ? ' act' : '') + (hit ? ' hit' : '') + '"><b>' + u.name + '</b>' +
    '<span class="tok-r">' + (u.archetype ? (u.side ? '' : 'pet, ') + u.archetype : u.kind) + ' \u00b7 threat ' + u.threat + '</span>' +
    '<span class="tok-bar"><i style="width:' + 100 * u.hp / u.max + '%"></i></span>' +
    '<span class="tok-hp">' + (u.hp > 0 ? u.hp + ' / ' + u.max : 'down') + (st.length ? ' \u00b7 ' + st.join(', ') : '') + '</span></li>';
}
function draw(ev) {
  var S = F.S, html = '', side, slot;
  for (side = 0; side < 2; side++) {
    html += '<div><h5>' + (side ? 'Monsters' : CLASSES[F.cls].name + '\u2019s side') + '</h5><ul>';
    for (slot = 0; slot < 3; slot++) html += token(S.units.filter(function (u) { return u.side === side && u.slot === slot; }).pop(), ev);
    html += '</ul></div>';
  }
  field.innerHTML = html;
  order.innerHTML = 'Order: ' + S.order.map(function (u) { return '<span class="' + (u.hp > 0 ? ev && ev.who === u ? 'act' : '' : 'dead') + '">' + short(u) + '</span>'; }).join(' ');
}
// a dry remark, at most once per fight each
function aside(ev) {
  var S = F.S, h = ev.hits[0], P = S.player, pet = S.units[1], key, text, down = ev.hits.filter(function (x) { return x.dead; }).length;
  if (ev.act === 'all' && down > 1) { key = 'wipe'; text = down + ' down in one cast. This is why target-all damage came down.'; }
  else if (ev.act === 'buff' && ev.again) { key = 'again'; text = 'It was already up. The chart has no check for that.'; }
  else if (ev.act === 'cleanse') { key = 'clean'; text = 'So much for the ' + ev.checks[ev.checks.length - 1].why + '.'; }
  else if (h && h.dead && h.dmg >= 3 * h.left) { key = 'over'; text = 'It had ' + h.left + ' health left.'; }
  else if (h && h.dodged && S.dodges > 2 && !S.cfg.dexDodge) { key = 'dodge'; text = S.dodges + ' dodges in a row. A flat 33% does that.'; }
  else if (h && h.to === pet && ev.who.side && !h.dodged && pet.threat > 20 && P.hp > 0) { key = 'soak'; text = short(pet) + ' has threat ' + pet.threat + ', the ' + P.name + ' has ' + P.threat + '. That is the job.'; }
  else if (ev.act === 'basic' && ev.who === P && P.cls === 'mage' && !h.dodged) { key = 'staff'; text = "A staff isn't much of a weapon."; }
  else if (ev.act === 'basic' && h.dmg < 3 && !h.dead) { key = 'tap'; text = 'Defense did its work there.'; }
  else if (ev.act === 'stunned') { key = 'stun'; text = 'Nothing to decide.'; }
  if (!key || F.said[key]) return '';
  F.said[key] = 1; return text;
}
function turn() {
  var S = F.S, ev = step(S), t, li, html;
  if (!ev) return;
  t = tell(ev); draw(ev);
  html = '<h5>Turn ' + ev.n + ' \u00b7 ' + ev.who.name + '</h5>';
  if (t.rows.length) html += '<table><thead class="sr"><tr><th>Check</th><th>What it found</th><th>Result</th></tr></thead><tbody>' +
    t.rows.map(function (r) { return '<tr' + (r[2] === 'No' ? '' : ' class="yes"') + '><th scope="row">' + r[0] + '</th><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>'; }).join('') + '</tbody></table>';
  html += '<p>' + t.line + '</p>';
  if ((li = aside(ev))) html += '<p class="b-aside">' + li + '</p>';
  if (S.over) {
    stop();
    html += '<p class="b-end">' + (S.win ? CLASSES[F.cls].name + '\u2019s side wins' : S.capped ? 'Nobody can finish it. Counted as a loss' : 'The monsters win') + ' in ' + S.turn + ' turns.</p>' +
      '<p class="b-aside">Its row in the spreadsheet (class, level, item rarity, enemies, pet, turns, win): ' + [CLASSES[F.cls].name, S.cfg.level, 0, 3, 'TRUE', S.turn, S.win ? 'TRUE' : 'FALSE'].join(', ') + '</p>';
    nextB.setAttribute('aria-disabled', 'true'); playB.setAttribute('aria-disabled', 'true');
  }
  now.innerHTML = html;
  if (F.line) { li = document.createElement('li'); li.textContent = F.line; log.insertBefore(li, log.firstChild); }
  F.line = ev.n + '. ' + t.line;                        // goes into the list of earlier turns on the next turn
}
function stop() { clearInterval(F.timer); F.timer = 0; playB.textContent = 'Play'; now.setAttribute('aria-live', 'polite'); }
function play() {
  if (F.timer) return stop();
  if (F.S.over) return;
  now.setAttribute('aria-live', 'off'); playB.textContent = 'Pause'; turn();
  if (!F.S.over) F.timer = setInterval(turn, 1100);
}
function begin() {
  stop();
  F.S = newFight(cfg, F.cls, SEED, WATCH + F.no); F.said = {}; F.line = ''; log.innerHTML = '';
  nextB.removeAttribute('aria-disabled'); playB.removeAttribute('aria-disabled');
  $('.b-no').textContent = 'Fight ' + (F.no + 1); turn();
}
nextB.addEventListener('click', function () { stop(); turn(); });
playB.addEventListener('click', play);
$('.b-new').addEventListener('click', function () { F.no++; begin(); });
$('.b-who').addEventListener('change', function (e) { e.stopPropagation(); F.cls = e.target.value; begin(); });
document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });

box.classList.add('on');
tune(true);
})(typeof window !== 'undefined' ? window : globalThis);
