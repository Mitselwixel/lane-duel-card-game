// Emberfall Duel — a three-lane card duel against the Ashen Rival.
//
// You and the Rival each hold three lanes. Play units into empty lanes,
// spend energy that grows every turn, then end your turn: every ready unit
// attacks the unit across from it, or the enemy hero if the lane is open.
// First hero to 0 life falls; empty decks deal escalating fatigue damage.
//
// Deterministic with ?seed=N. Screenshot states: ?shot=title|play|combat|win|loss

import { ELEMENTS, KEYWORDS, BY_ID, FLAVOR, PLAYER_DECK, AI_DECKS, DIFFICULTIES } from './cards.js';
import { sfx, isMuted, setMuted } from './audio.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const sleep = ms => new Promise(r => setTimeout(r, SHOT ? Math.min(ms, 30) : ms));

// --------------------------------------------------------------------- RNG
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rng = mulberry32(Number(params.get('seed')) || (Math.random() * 2 ** 31) | 0);
const shuffle = arr => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (rng() * (i + 1)) | 0;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};
const hashStr = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

// -------------------------------------------------------------------- icons
const ICONS = {
  flame: '<path d="M32 5 C39 18 47 24 47 38 a15 15 0 1 1 -30 0 C17 25 26 19 32 5Z"/><path d="M32 26 C36 32 39 35 39 41 a7 7 0 1 1 -14 0 C25 35 29 31 32 26Z" fill="rgba(0,0,0,.35)" stroke="none"/>',
  wave: '<path d="M6 26 C16 14 26 14 34 24 C42 34 50 34 58 24" fill="none" stroke-width="6" stroke-linecap="round"/><path d="M6 44 C16 32 26 32 34 42 C42 52 50 52 58 42" fill="none" stroke-width="6" stroke-linecap="round" opacity=".65"/>',
  leaf: '<path d="M52 10 C30 12 15 27 13 51 C37 49 52 34 52 10Z"/><path d="M17 47 C27 35 39 23 49 14" fill="none" stroke="rgba(0,0,0,.4)" stroke-width="3.5" stroke-linecap="round"/>',
  bolt: '<path d="M37 3 L15 37 H29 L24 61 L49 25 H34 Z"/>',
  fang: '<path d="M13 7 C15 27 19 42 26 53 C28 36 28 20 25 7Z"/><path d="M51 7 C49 27 45 42 38 53 C36 36 36 20 39 7Z"/>',
  claw: '<path d="M14 8 C16 26 20 42 27 54 C24 36 24 20 27 6Z"/><path d="M32 5 C33 24 36 41 42 53 C40 34 41 18 45 5Z"/><path d="M49 8 C48 25 50 39 55 49 C54 32 56 18 60 8Z" opacity=".8"/>',
  eye: '<path d="M4 32 C16 14 48 14 60 32 C48 50 16 50 4 32Z"/><circle cx="32" cy="32" r="9" fill="rgba(0,0,0,.45)" stroke="none"/>',
  wing: '<path d="M6 55 C13 29 33 11 58 6 C52 19 45 28 35 35 C44 34 52 37 58 42 C43 53 23 57 6 55Z"/><path d="M13 48 C25 33 39 21 52 14" fill="none" stroke="rgba(0,0,0,.4)" stroke-width="3.5" stroke-linecap="round"/>',
  crown: '<path d="M9 47 L13 19 L26 33 L32 13 L38 33 L51 19 L55 47Z"/><rect x="9" y="50" width="46" height="6" rx="2"/>',
  shield: '<path d="M32 4 L52 12 V32 C52 46 44 54 32 60 C20 54 12 46 12 32 V12Z"/>',
  heart: '<path d="M32 56 C12 40 8 28 13 18 C18 9 29 10 32 19 C35 10 46 9 51 18 C56 28 52 40 32 56Z"/>',
  drop: '<path d="M32 5 C40 20 48 28 48 40 a16 16 0 1 1 -32 0 C16 28 24 20 32 5Z"/>',
  antler: '<path d="M32 58 V30 M32 38 C24 34 18 26 17 14 M32 38 C40 34 46 26 47 14 M20 24 L12 20 M44 24 L52 20 M26 30 L19 31 M38 30 L45 31" fill="none" stroke-width="5" stroke-linecap="round"/>',
  sword: '<path d="M44 4 L56 8 L28 40 L20 32Z"/><path d="M14 36 L28 50 L23 55 L9 41Z"/><circle cx="11" cy="53" r="5"/>',
};
const iconSvg = (name, cls = '') =>
  `<svg class="${cls}" viewBox="0 0 64 64" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.flame}</svg>`;

// Card art: layered element scenery + a big emblem, seeded per card so every
// card has its own sky, moon and drifting motes. Pure inline SVG.
let artUid = 0;
function artSvg(card) {
  const el = ELEMENTS[card.el];
  const r = mulberry32(hashStr(card.id));
  const id = `g${artUid++}`;
  const moonX = 34 + r() * 132, moonY = 26 + r() * 26, moonR = 17 + r() * 13;
  const ridge = (base, amp, seedOff) => {
    let d = `M0 ${base}`;
    for (let x = 0; x <= 200; x += 25) d += ` L${x} ${base - amp * (0.35 + r() * 0.85) - seedOff}`;
    return d + ' L200 120 L0 120Z';
  };
  let motes = '';
  for (let i = 0; i < 22; i++) {
    const x = (r() * 200).toFixed(1), y = (r() * 108).toFixed(1), s = (0.9 + r() * 2.1).toFixed(1);
    motes += `<circle cx="${x}" cy="${y}" r="${s}" fill="${el.bright}" opacity="${(0.25 + r() * 0.65).toFixed(2)}"/>`;
  }
  const rays = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2 + r() * 0.3;
    return `<line x1="${moonX}" y1="${moonY}" x2="${(moonX + Math.cos(a) * 130).toFixed(0)}" y2="${(moonY + Math.sin(a) * 130).toFixed(0)}" stroke="${el.bright}" stroke-width="7" opacity="0.07"/>`;
  }).join('');
  return `<svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${el.mid}"/><stop offset="1" stop-color="${el.deep}"/>
      </linearGradient>
      <radialGradient id="${id}m"><stop offset="0" stop-color="#fff8e6"/><stop offset=".55" stop-color="${el.bright}"/><stop offset="1" stop-color="${el.bright}" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="200" height="120" fill="url(#${id}s)"/>${rays}
    <circle cx="${moonX}" cy="${moonY}" r="${moonR * 1.9}" fill="url(#${id}m)" opacity=".85"/>
    <circle cx="${moonX}" cy="${moonY}" r="${moonR * 0.62}" fill="#fff6dd" opacity=".95"/>
    <path d="${ridge(96, 34, 0)}" fill="rgba(0,0,0,.34)"/>
    <path d="${ridge(112, 22, 6)}" fill="rgba(0,0,0,.55)"/>
    ${motes}
    <g transform="translate(66 24) scale(1.06)" fill="${el.bright}" stroke="rgba(0,0,0,.45)" stroke-width="2.4" stroke-linejoin="round" style="filter:drop-shadow(0 4px 7px rgba(0,0,0,.65))">${ICONS[card.icon] || ICONS.flame}</g>
    <ellipse cx="100" cy="116" rx="105" ry="13" fill="rgba(0,0,0,.4)"/>
  </svg>`;
}

// -------------------------------------------------------------------- state
let S = null;          // game state
let selected = -1;     // selected hand index
let busy = false;      // animation / AI in progress
let difficulty = 'knight';
let uidSeq = 1;

const record = (() => {
  try { return JSON.parse(localStorage.getItem('emberfall-record')) || { wins: 0, losses: 0, streak: 0 }; }
  catch { return { wins: 0, losses: 0, streak: 0 }; }
})();
const saveRecord = () => { try { localStorage.setItem('emberfall-record', JSON.stringify(record)); } catch { /* ignore */ } };

function buildDeck(recipe) {
  const deck = [];
  for (const [id, n] of recipe) for (let i = 0; i < n; i++) deck.push(id);
  return shuffle(deck);
}
function makeSide(life, recipe) {
  return {
    life, maxLife: life, energy: 0, maxEnergy: 0, turns: 0, fatigue: 0,
    deck: buildDeck(recipe), hand: [], lanes: [null, null, null],
  };
}
function newGame(diff = difficulty) {
  difficulty = diff;
  S = {
    turn: 1, phase: 'play', over: false,
    you: makeSide(30, PLAYER_DECK),
    foe: makeSide(DIFFICULTIES[diff].aiLife, AI_DECKS[diff]),
    log: [], stats: { dealt: 0, played: 0, slain: 0 },
  };
  selected = -1; busy = false;
  draw(S.you, 5, true); draw(S.foe, 4, true); // you open with an extra card
  startTurn(S.you, true);
  log(`The duel begins. <b>${DIFFICULTIES[diff].label}</b> — break the Rival's guard!`);
  render();
}
const other = side => (side === S.you ? S.foe : S.you);
const sideName = side => (side === S.you ? 'You' : 'Rival');

function log(html, foe = false) {
  S.log.push({ html, foe });
  if (S.log.length > 7) S.log.shift();
}

// ------------------------------------------------------------------ drawing
function draw(side, n, silent = false) {
  for (let i = 0; i < n; i++) {
    if (side.deck.length === 0) {
      side.fatigue += 1;
      side.life -= side.fatigue;
      log(`<b>${sideName(side)}</b> — empty deck! Fatigue deals ${side.fatigue}.`, side === S.foe);
      if (!silent) { sfx.fatigue(); heroFloater(side, `-${side.fatigue} fatigue`, 'hero-dmg'); }
      continue;
    }
    const id = side.deck.pop();
    if (side.hand.length >= 7) {
      log(`<b>${sideName(side)}</b> hand is full — ${BY_ID[id].name} burns away.`, side === S.foe);
    } else side.hand.push(id);
  }
  if (!silent) sfx.draw();
}

function startTurn(side, first = false) {
  side.turns += 1;
  side.maxEnergy = Math.min(10, side.turns);
  side.energy = side.maxEnergy;
  for (const u of side.lanes) if (u) { u.ready = !u.exhausted; u.exhausted = false; }
  if (!first) draw(side, 1);
}

// ------------------------------------------------------------------- damage
function heroFloater(side, text, cls = 'hero-dmg') {
  const anchor = $(side === S.you ? 'own-float' : 'opp-float');
  const hero = $(side === S.you ? 'own-hero' : 'opp-hero');
  floaterAt(anchor, text, cls);
  hero.classList.remove('shake', 'hurt'); void hero.offsetWidth;
  hero.classList.add('shake', 'hurt');
  setTimeout(() => hero.classList.remove('hurt'), 650);
}
function damageHero(side, amount, sourceSide) {
  if (amount <= 0) return 0;
  side.life -= amount;
  if (sourceSide === S.you) S.stats.dealt += amount;
  heroFloater(side, `-${amount}`);
  sfx.heroHit();
  return amount;
}
function healHero(side, amount) {
  const healed = Math.min(amount, side.maxLife - side.life);
  if (healed > 0) {
    side.life += healed;
    floaterAt($(side === S.you ? 'own-float' : 'opp-float'), `+${healed}`, 'heal');
    sfx.heal();
  }
  return healed;
}
// Returns damage actually dealt to the unit (0 if Aegis absorbed it).
function damageUnit(unit, amount, { venom = false } = {}) {
  if (!unit || amount <= 0) return 0;
  if (unit.shield) {
    unit.shield = false;
    const el = unitEl(unit);
    if (el) floaterAt(el, 'AEGIS', 'blocked');
    sfx.shield();
    return 0;
  }
  unit.hp -= amount;
  if (venom) unit.hp = Math.min(unit.hp, 0);
  return amount;
}
async function sweepDeaths() {
  let any = false;
  for (const side of [S.you, S.foe]) {
    for (let i = 0; i < 3; i++) {
      const u = side.lanes[i];
      if (u && u.hp <= 0) {
        const el = unitEl(u);
        if (el) el.classList.add('dying');
        log(`<b>${BY_ID[u.cardId].name}</b> falls in lane ${['I', 'II', 'III'][i]}.`, side === S.foe);
        if (side === S.foe) S.stats.slain += 1;
        side.lanes[i] = null;
        any = true;
      }
    }
  }
  if (any) { sfx.death(); await sleep(520); render(); }
  return any;
}
const checkOver = () => S.you.life <= 0 || S.foe.life <= 0;

// ------------------------------------------------------------------ playing
function makeUnit(card) {
  return {
    uid: uidSeq++, cardId: card.id, atk: card.atk, hp: card.hp, maxHp: card.hp,
    shield: card.kw.includes('shield'), ready: card.kw.includes('rush'), exhausted: false,
  };
}
const kwOf = unit => BY_ID[unit.cardId].kw;

async function applyOnPlay(side, card, lane) {
  const op = card.onPlay; if (!op) return;
  const foe = other(side);
  if (op.draw) { draw(side, op.draw); log(`<b>${card.name}</b> draws ${op.draw}.`, side === S.foe); }
  if (op.heal) healHero(side, op.heal);
  if (op.burn) { log(`<b>${card.name}</b> burns the ${side === S.you ? 'Rival' : 'hero'} for ${op.burn}.`, side === S.foe); sfx.burn(); damageHero(foe, op.burn, side); }
  if (op.energy) { side.energy += op.energy; log(`<b>${card.name}</b> grants ${op.energy} energy.`, side === S.foe); sfx.buff(); }
  if (op.buffAllies) {
    side.lanes.forEach((u, i) => { if (u && i !== lane) { u.atk += op.buffAllies; u.hp += op.buffAllies; u.maxHp += op.buffAllies; } });
    sfx.buff();
  }
  render();
  await sweepDeaths();
}

async function playCard(side, handIdx, lane) {
  const card = BY_ID[side.hand[handIdx]];
  side.hand.splice(handIdx, 1);
  side.energy -= card.cost;
  if (side === S.you) S.stats.played += 1;

  if (card.kind === 'unit') {
    const unit = makeUnit(card);
    side.lanes[lane] = unit;
    log(`<b>${sideName(side)}</b> play${side === S.you ? '' : 's'} <b>${card.name}</b> (${card.atk}/${card.hp}) in lane ${['I', 'II', 'III'][lane]}.`, side === S.foe);
    sfx.play();
    render();
    const el = unitEl(unit);
    if (el) el.classList.add('just-played');
    await sleep(360);
    await applyOnPlay(side, card, lane);
  } else {
    log(`<b>${sideName(side)}</b> cast${side === S.you ? '' : 's'} <b>${card.name}</b>.`, side === S.foe);
    sfx.tactic();
    await resolveTactic(side, card, lane);
  }
  render();
}

async function resolveTactic(side, card, lane) {
  const foe = other(side);
  const hitUnit = (targetSide, i, amount, opts) => {
    const u = targetSide.lanes[i]; if (!u) return;
    const el = unitEl(u);
    const dealt = damageUnit(u, amount, opts);
    if (el && dealt > 0) { floaterAt(el, `-${amount}`, '', false, -34); el.classList.add('hit-flash'); }
    if (dealt > 0) sfx.hit();
  };
  if (card.damage && lane != null) {
    hitUnit(foe, lane, card.damage);
    if (card.splashDamage) for (const i of [lane - 1, lane + 1]) if (i >= 0 && i < 3) hitUnit(foe, i, card.splashDamage);
    if (card.exhaust && foe.lanes[lane]) { foe.lanes[lane].ready = false; foe.lanes[lane].exhausted = true; }
  }
  if (card.damageAll) { sfx.burn(); for (let i = 0; i < 3; i++) hitUnit(foe, i, card.damageAll); }
  if (card.heal) healHero(side, card.heal);
  if (card.buff && lane != null && side.lanes[lane]) {
    const u = side.lanes[lane];
    u.atk += card.buff[0]; u.hp += card.buff[1]; u.maxHp += card.buff[1];
    if (card.grantShield) u.shield = true;
    const el = unitEl(u); if (el) floaterAt(el, `+${card.buff[0]}/+${card.buff[1]}`, 'heal');
    sfx.buff();
  }
  if (card.buffAll) {
    side.lanes.forEach(u => { if (u) { u.atk += card.buffAll[0]; u.hp += card.buffAll[1]; u.maxHp += card.buffAll[1]; } });
    sfx.buff();
  }
  if (card.draw) draw(side, card.draw);
  if (card.readyAll) side.lanes.forEach(u => { if (u) { u.ready = true; u.exhausted = false; } });
  render();
  await sleep(420);
  await sweepDeaths();
}

// ------------------------------------------------------------------- combat
async function combat(side) {
  const foe = other(side);
  for (let lane = 0; lane < 3; lane++) {
    if (checkOver()) return;
    const atk = side.lanes[lane];
    if (!atk || !atk.ready || atk.atk <= 0) continue;
    atk.ready = false;
    const def = foe.lanes[lane];
    const el = unitEl(atk);
    sfx.whoosh();
    if (el) el.classList.add(side === S.you ? 'lunge-up' : 'lunge-down');
    await sleep(300);

    let dealtTotal = 0;
    if (def) {
      const hpBefore = def.hp;
      const dealt = damageUnit(def, atk.atk, { venom: kwOf(atk).includes('venom') });
      dealtTotal += dealt;
      const defEl = unitEl(def);
      if (defEl && dealt > 0) { floaterAt(defEl, `-${atk.atk}`, '', false, -34); defEl.classList.add('hit-flash'); }
      if (dealt > 0) sfx.hit();
      // Pierce: what the defender could not absorb spills to the hero.
      if (kwOf(atk).includes('pierce') && dealt > 0 && atk.atk > hpBefore) {
        dealtTotal += damageHero(foe, atk.atk - hpBefore, side);
      }
      // Defender strikes back.
      if (def.atk > 0) {
        const back = damageUnit(atk, def.atk, { venom: kwOf(def).includes('venom') });
        if (el && back > 0) { floaterAt(el, `-${def.atk}`, '', false, -34); el.classList.add('hit-flash'); }
      }
      log(`<b>${BY_ID[atk.cardId].name}</b> strikes <b>${BY_ID[def.cardId].name}</b> for ${atk.atk}.`, side === S.foe);
    } else {
      dealtTotal += damageHero(foe, atk.atk, side);
      log(`<b>${BY_ID[atk.cardId].name}</b> hits the ${side === S.you ? 'Rival' : 'hero'} for ${atk.atk}!`, side === S.foe);
    }
    if (kwOf(atk).includes('splash')) {
      for (const i of [lane - 1, lane + 1]) {
        if (i < 0 || i > 2 || !foe.lanes[i]) continue;
        const d = damageUnit(foe.lanes[i], 1);
        const nEl = unitEl(foe.lanes[i]);
        if (nEl && d > 0) floaterAt(nEl, '-1', '', false, -34);
        dealtTotal += d;
      }
    }
    if (kwOf(atk).includes('drain') && dealtTotal > 0) healHero(side, dealtTotal);
    await sleep(430);
    render();
    await sweepDeaths();
    await sleep(140);
  }
}

// ----------------------------------------------------------------------- AI
const unitValue = (card, atk = card.atk, hp = card.hp) =>
  atk * 1.15 + hp + card.kw.reduce((s, k) => s + ({ shield: 1.6, pierce: 1.2, venom: 2.2, drain: 1.2, splash: 1.4, rush: 1.1 }[k] || 0), 0)
  + (card.onPlay ? (card.onPlay.draw || 0) * 1.8 + (card.onPlay.burn || 0) * 1.1 + (card.onPlay.heal || 0) * 0.55 + (card.onPlay.energy || 0) * 0.9 + (card.onPlay.buffAllies || 0) * 1.6 : 0);

function aiLaneScore(card, lane) {
  const foe = S.foe, you = S.you;
  const mine = foe.lanes[lane], theirs = you.lanes[lane];
  let score = unitValue(card) - card.cost * 0.55;
  if (card.kw.includes('splash')) score += [lane - 1, lane + 1].filter(i => i >= 0 && i < 3 && you.lanes[i]).length * 1.3;
  if (theirs) {
    const kills = card.atk >= theirs.hp || card.kw.includes('venom');
    const dies = theirs.atk >= card.hp || kwOf(theirs).includes('venom');
    if (kills && !dies) score += unitValue(BY_ID[theirs.cardId], theirs.atk, theirs.hp) * 0.85;   // clean trade
    else if (kills && dies) score += unitValue(BY_ID[theirs.cardId], theirs.atk, theirs.hp) * 0.4 - unitValue(card) * 0.3;
    else score += card.atk * 0.35 - (dies ? unitValue(card) * 0.45 : 0);
    if (card.kw.includes('pierce') && card.atk > theirs.hp) score += (card.atk - theirs.hp) * 0.9;
    // Blocking a lane that would otherwise hit the Rival's face.
    if (theirs.ready) score += theirs.atk * (foe.life <= 14 ? 1.05 : 0.5);
    if (card.kw.includes('shield') && theirs.atk >= 4) score += 1.2;
  } else {
    score += card.atk * 0.95;                                   // open lane: face damage
    if (card.kw.includes('rush')) score += card.atk * 0.8;      // ...starting right now
    if (you.life <= 12) score += card.atk * 0.7;                // press a wounded hero
  }
  if (mine) score = -Infinity;                                  // lane occupied
  return score;
}

function aiTacticScore(card) {
  const foe = S.foe, you = S.you;
  const targets = you.lanes.map((u, i) => [u, i]).filter(([u]) => u);
  const allies = foe.lanes.map((u, i) => [u, i]).filter(([u]) => u);
  switch (card.id) {
    case 'searing_brand': case 'chain_lightning': case 'root_snare': {
      if (!targets.length) return null;
      let best = null;
      for (const [u, i] of targets) {
        let s = Math.min(card.damage, u.hp) * 0.9;
        if (card.damage >= u.hp && !u.shield) s += unitValue(BY_ID[u.cardId], u.atk, u.hp) * 0.8;
        if (u.shield) s -= 2.5;
        if (card.exhaust && u.ready) s += u.atk * 0.8;
        if (card.splashDamage) s += [i - 1, i + 1].filter(j => j >= 0 && j < 3 && you.lanes[j]).length * 1.1;
        if (!best || s > best.score) best = { score: s - card.cost * 0.4, lane: i };
      }
      return best && best.score > 1.6 ? best : null;
    }
    case 'wildfire': {
      const total = targets.reduce((s, [u]) => s + Math.min(2, u.hp) + (u.hp <= 2 && !u.shield ? 2.4 : 0), 0);
      return targets.length >= 2 && total > 4.4 ? { score: total - 2, lane: null } : null;
    }
    case 'healing_rain':
      return foe.life <= 19 ? { score: 3.4, lane: null } : null;
    case 'second_wind': {
      if (!allies.length) return null;
      const [u, i] = allies.sort((a, b) => unitValue(BY_ID[b[0].cardId], b[0].atk, b[0].hp) - unitValue(BY_ID[a[0].cardId], a[0].atk, a[0].hp))[0];
      return { score: 3.2, lane: i };
    }
    case 'overgrowth':
      return allies.length >= 2 ? { score: allies.length * 2.1, lane: null } : null;
    case 'tailwind': {
      const resting = allies.filter(([u]) => !u.ready).length;
      return resting >= 1 || foe.hand.length <= 3 ? { score: 2.2 + resting, lane: null } : null;
    }
    default: return { score: 2, lane: null };
  }
}

async function aiTurn() {
  const foe = S.foe;
  let guard = 0;
  while (!checkOver() && guard++ < 12) {
    const options = [];
    foe.hand.forEach((id, idx) => {
      const card = BY_ID[id];
      if (card.cost > foe.energy) return;
      if (card.kind === 'unit') {
        for (let lane = 0; lane < 3; lane++) {
          const score = aiLaneScore(card, lane);
          if (score > -Infinity) options.push({ idx, lane, score });
        }
      } else {
        const t = aiTacticScore(card);
        if (t) options.push({ idx, lane: t.lane, score: t.score });
      }
    });
    if (!options.length) break;
    options.sort((a, b) => b.score - a.score);
    // Squire blunders sometimes; Warlord never does.
    const pick = difficulty === 'squire' && rng() < 0.3
      ? options[(rng() * options.length) | 0] : options[0];
    if (pick.score < 0.4 && difficulty !== 'squire') break;
    await playCard(foe, pick.idx, pick.lane);
    await sleep(280);
  }
}

// ---------------------------------------------------------------- turn flow
async function endTurn() {
  if (busy || S.over || S.phase !== 'play') return;
  busy = true; selected = -1;
  S.phase = 'combat';
  banner('⚔ COMBAT ⚔');
  render();
  await sleep(650);
  await combat(S.you);
  if (await finishIfOver()) return;

  S.phase = 'foe';
  banner("RIVAL'S TURN", true);
  sfx.turn();
  render();
  await sleep(700);
  startTurn(S.foe, S.foe.turns === 0); // no draw on the Rival's first turn
  render();
  await sleep(420);
  await aiTurn();
  if (await finishIfOver()) return;
  banner('⚔ COMBAT ⚔', true);
  render();
  await sleep(600);
  await combat(S.foe);
  if (await finishIfOver()) return;

  S.turn += 1;
  S.phase = 'play';
  startTurn(S.you);
  banner(`TURN ${S.turn}`);
  sfx.turn();
  log(`— Turn ${S.turn}: your move. —`);
  render();
  await sleep(600);
  busy = false;
  render();
}

async function finishIfOver() {
  if (!checkOver()) return false;
  S.over = true;
  const won = S.foe.life <= 0;
  render();
  await sleep(750);
  showEnd(won);
  busy = false;
  return true;
}

function showEnd(won) {
  if (!SHOT) {
    if (won) { record.wins += 1; record.streak = Math.max(0, record.streak) + 1; }
    else { record.losses += 1; record.streak = Math.min(0, record.streak) - 1; }
    saveRecord();
  }
  const end = $('end-screen');
  end.classList.toggle('lost', !won);
  $('end-kicker').textContent = won ? 'THE ASHEN RIVAL FALLS' : 'YOUR BANNERS BURN';
  $('end-title').textContent = won ? 'VICTORY' : 'DEFEAT';
  $('end-flavour').textContent = won
    ? 'Ember, tide, grove and storm bow to you. The three lanes are yours — the Ashen Rival scatters like cinders on the wind.'
    : 'The Rival stands over the ashes of your lanes. Shuffle your deck, rekindle your courage, and duel again.';
  $('end-stats').innerHTML = [
    [S.turn, 'Turns'], [S.stats.dealt, 'Damage dealt'], [S.stats.played, 'Cards played'],
    [S.stats.slain, 'Foes slain'], [Math.max(0, record.streak), 'Win streak'],
  ].map(([v, l]) => `<div class="end-stat"><b>${v}</b><span>${l}</span></div>`).join('');
  end.classList.remove('hidden');
  if (won) sfx.win(); else sfx.lose();
  renderRecord();
}

// ------------------------------------------------------------------ banners
let bannerTimer = null;
function banner(text, foe = false, hold = false) {
  const b = $('banner');
  b.textContent = text;
  b.className = 'show' + (foe ? ' foe' : '');
  clearTimeout(bannerTimer);
  if (!hold) bannerTimer = setTimeout(() => { b.className = ''; }, 1050);
}
function hint(text) {
  const h = $('hint');
  h.textContent = text || '';
  h.classList.toggle('show', !!text);
}

// ------------------------------------------------------------------ floaters
function floaterAt(el, text, cls = '', statik = false, dy = 0) {
  if (!el) return;
  const layer = $('fx-layer');
  const stage = $('stage').getBoundingClientRect();
  const lr = layer.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const scale = stage.width / 1280;
  const f = document.createElement('div');
  f.className = 'floater ' + cls + (statik ? ' static' : '');
  f.textContent = text;
  f.style.left = `${(r.left + r.width / 2 - lr.left) / scale}px`;
  f.style.top = `${(r.top + r.height / 2 - lr.top) / scale + dy}px`;
  layer.appendChild(f);
  if (!statik) setTimeout(() => f.remove(), 1100);
}
const unitEl = unit => document.querySelector(`[data-uid="${unit.uid}"]`);

// ------------------------------------------------------------------ rendering
function cardEl(card, { mode = 'hand', unit = null, idx = -1 } = {}) {
  const el = ELEMENTS[card.el];
  const d = document.createElement('div');
  d.className = `card ${mode}`;
  d.style.setProperty('--el-deep', el.deep);
  d.style.setProperty('--el-mid', el.mid);
  d.style.setProperty('--el-bright', el.bright);
  d.style.setProperty('--el-ink', el.ink);
  if (unit) {
    d.dataset.uid = unit.uid;
    if (unit.ready && unit.atk > 0) d.classList.add('ready');
    else d.classList.add('resting');
  }
  const atk = unit ? unit.atk : card.atk;
  const hp = unit ? unit.hp : card.hp;
  const hpCls = unit && hp < unit.maxHp ? 'hurt' : (unit && hp > card.hp ? 'buffed' : '');
  const atkCls = unit && atk > card.atk ? 'buffed' : '';
  const kwBadges = card.kw.length
    ? `<span class="kw-row">${card.kw.map(k => `<span class="badge kw-badge">${KEYWORDS[k].label}</span>`).join('')}</span>` : '';
  d.innerHTML = `
    ${mode === 'hand' && idx >= 0 ? `<span class="card-key">${idx + 1}</span>` : ''}
    <div class="card-head">
      <span class="cost"><b>${card.cost}</b></span>
      <span class="card-name">${card.name}</span>
      ${iconSvg(el.glyph, 'el-glyph')}
    </div>
    <div class="card-art">${artSvg(card)}</div>
    <div class="card-type">${el.name} · ${card.kind === 'unit' ? 'Unit' : 'Tactic'}</div>
    <div class="card-text">${card.text.replace(/\b(Aegis|Pierce|Venom|Drain|Splash|Rush)\b/g, '<b>$1</b>')}${FLAVOR[card.id] ? `<div class="flavor">“${FLAVOR[card.id]}”</div>` : ''}</div>
    ${unit && unit.shield ? `<span class="badge shield-badge" title="Aegis">${iconSvg('shield')}</span>` : ''}
    ${unit && !unit.ready ? '<span class="badge rest-badge" title="Resting — attacks next turn">z</span>' : ''}
    ${mode !== 'hand' ? kwBadges : ''}
    <div class="card-stats">
      ${card.kind === 'unit'
        ? `<span class="stat atk ${atkCls}">${iconSvg('sword')}${atk}</span>
           <span class="stat hp ${hpCls}">${iconSvg('heart')}${hp}</span>`
        : '<span class="tactic-tag">✦ TACTIC ✦</span>'}
    </div>`;
  d.title = card.kw.length ? card.kw.map(k => KEYWORDS[k].text).join('\n') : card.name;
  return d;
}

function targetLanes(card) {
  if (!card) return [];
  if (card.kind === 'unit') return S.you.lanes.map((u, i) => (u ? -1 : i)).filter(i => i >= 0).map(i => ({ side: 'you', lane: i }));
  if (card.target === 'enemy') return S.foe.lanes.map((u, i) => (u ? i : -1)).filter(i => i >= 0).map(i => ({ side: 'foe', lane: i }));
  if (card.target === 'ally') return S.you.lanes.map((u, i) => (u ? i : -1)).filter(i => i >= 0).map(i => ({ side: 'you', lane: i }));
  return [];
}

function render() {
  if (!S) return;
  const { you, foe } = S;
  // heroes
  $('opp-life').textContent = Math.max(0, foe.life);
  $('own-life').textContent = Math.max(0, you.life);
  $('opp-life').classList.toggle('low', foe.life <= 8);
  $('own-life').classList.toggle('low', you.life <= 8);
  $('opp-life-fill').style.width = `${Math.max(0, foe.life / foe.maxLife) * 100}%`;
  $('own-life-fill').style.width = `${Math.max(0, you.life / you.maxLife) * 100}%`;
  $('opp-name').textContent = `The Ashen Rival · ${DIFFICULTIES[difficulty].label}`;
  $('opp-deck').textContent = foe.deck.length;
  $('own-deck').textContent = you.deck.length;
  $('opp-energy').textContent = `${foe.energy}/${foe.maxEnergy}`;
  $('opp-energy-orb').classList.toggle('lit', foe.energy > 0);
  $('own-energy').innerHTML =
    Array.from({ length: you.maxEnergy }, (_, i) => `<span class="pip${i < you.energy ? ' full' : ''}"></span>`).join('')
    + `<span class="energy-num">${you.energy}/${you.maxEnergy}</span>`;

  // opponent hand backs
  $('opp-hand').innerHTML = foe.hand.map((_, i) => {
    const n = foe.hand.length, t = n > 1 ? i / (n - 1) - 0.5 : 0;
    return `<span class="opp-back" style="transform:rotate(${(t * 16).toFixed(1)}deg) translateY(${Math.abs(t) * 9}px)"></span>`;
  }).join('');

  // lanes
  const selCard = selected >= 0 ? BY_ID[you.hand[selected]] : null;
  const targets = S.phase === 'play' && !busy ? targetLanes(selCard) : [];
  const isTarget = (side, lane) => targets.some(t => t.side === side && t.lane === lane);
  for (const [sideKey, side, rowId] of [['foe', foe, 'opp-lanes'], ['you', you, 'own-lanes']]) {
    const row = $(rowId);
    row.innerHTML = '';
    side.lanes.forEach((unit, lane) => {
      const d = document.createElement('div');
      d.className = 'lane' + (isTarget(sideKey, lane) ? ' targetable' + (sideKey === 'foe' ? ' enemy' : '') : '');
      d.dataset.side = sideKey; d.dataset.lane = lane;
      d.innerHTML = `<span class="lane-slot"></span><span class="lane-num">${['I', 'II', 'III'][lane]}</span>`;
      if (unit) d.appendChild(cardEl(BY_ID[unit.cardId], { mode: 'board', unit }));
      row.appendChild(d);
    });
  }

  // hand
  const hand = $('hand');
  hand.innerHTML = '';
  const n = you.hand.length;
  const overlap = n <= 5 ? 8 : n === 6 ? -16 : -34;
  you.hand.forEach((id, i) => {
    const card = BY_ID[id];
    const d = cardEl(card, { mode: 'hand', idx: i });
    const t = n > 1 ? i / (n - 1) - 0.5 : 0;
    d.style.transform = `rotate(${(t * 7).toFixed(2)}deg) translateY(${(Math.abs(t) * 16).toFixed(1)}px)`;
    d.style.margin = `0 ${overlap / 2}px`;
    d.style.zIndex = i + 1;
    if (S.phase === 'play' && !busy) {
      d.classList.add(card.cost <= you.energy ? 'playable' : 'unaffordable');
    } else if (card.cost > you.energy) d.classList.add('unaffordable');
    if (i === selected) d.classList.add('selected');
    d.addEventListener('click', () => onHandClick(i));
    hand.appendChild(d);
  });

  // turn chip, log, controls
  $('turn-label').textContent = `Turn ${S.turn}`;
  $('phase-label').textContent = S.over ? 'Duel over'
    : S.phase === 'play' ? 'Your move' : S.phase === 'combat' ? 'Combat!' : "Rival's turn";
  $('log').innerHTML = S.log.map(e => `<div class="${e.foe ? 'foe-line' : ''}">${e.html}</div>`).join('');
  $('end-turn').disabled = busy || S.over || S.phase !== 'play';
  if (selCard && targets.length) {
    hint(selCard.kind === 'unit' ? `Choose a lane for ${selCard.name} — Q · W · E`
      : `Choose a target for ${selCard.name} — Q · W · E`);
  } else if (selCard && selCard.target === 'none') hint(`Click ${selCard.name} again to cast it`);
  else hint('');
  renderRecord();
}

function renderRecord() {
  const streakTxt = record.streak > 1 ? ` · <b>${record.streak} win streak 🔥</b>` : '';
  $('streak').innerHTML = record.wins + record.losses > 0
    ? `Wins <b>${record.wins}</b> · Losses <b>${record.losses}</b>${streakTxt}` : '';
  $('title-record').textContent = record.wins + record.losses > 0
    ? `Career: ${record.wins} wins · ${record.losses} losses${record.streak > 1 ? ` · ${record.streak} win streak` : ''}` : '';
}

// -------------------------------------------------------------------- input
async function onHandClick(i) {
  if (busy || S.over || S.phase !== 'play') return;
  const card = BY_ID[S.you.hand[i]];
  if (selected === i) {
    if (card.kind === 'tactic' && card.target === 'none' && card.cost <= S.you.energy) {
      selected = -1; busy = true; render();
      await playCard(S.you, i, null);
      busy = false; render();
    } else { selected = -1; sfx.click(); render(); }
    return;
  }
  if (card.cost > S.you.energy) { sfx.error(); hint(`Not enough energy for ${card.name} (needs ${card.cost})`); setTimeout(render, 1300); return; }
  if (card.kind === 'unit' && S.you.lanes.every(u => u)) { sfx.error(); hint('All three lanes are occupied'); setTimeout(render, 1300); return; }
  if (card.kind === 'tactic' && card.target !== 'none' && targetLanes(card).length === 0) {
    sfx.error(); hint(`No valid target for ${card.name}`); setTimeout(render, 1300); return;
  }
  selected = i; sfx.select(); render();
}

async function onLaneClick(sideKey, lane) {
  if (busy || S.over || S.phase !== 'play' || selected < 0) return;
  const card = BY_ID[S.you.hand[selected]];
  if (!targetLanes(card).some(t => t.side === sideKey && t.lane === lane)) return;
  const idx = selected; selected = -1; busy = true; render();
  await playCard(S.you, idx, lane);
  busy = false;
  if (await finishIfOver()) return;
  render();
}

document.addEventListener('click', e => {
  const lane = e.target.closest('.lane');
  if (lane) onLaneClick(lane.dataset.side, Number(lane.dataset.lane));
});

document.addEventListener('keydown', e => {
  const helpOpen = !$('help-screen').classList.contains('hidden');
  const titleOpen = !$('title-screen').classList.contains('hidden');
  const endOpen = !$('end-screen').classList.contains('hidden');
  if (e.key === 'm' || e.key === 'M') { toggleMute(); return; }
  if (e.key === 'h' || e.key === 'H' || (e.key === 'Escape' && helpOpen)) { toggleHelp(); return; }
  if (helpOpen) return;
  if (titleOpen && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); startFromTitle(); return; }
  if (endOpen && (e.key === 'Enter' || e.key === 'n' || e.key === 'N')) { $('end-screen').classList.add('hidden'); newGame(); return; }
  if (titleOpen || endOpen || !S) return;
  if (e.key >= '1' && e.key <= '7') { const i = Number(e.key) - 1; if (i < S.you.hand.length) onHandClick(i); }
  else if ('qweQWE'.includes(e.key)) {
    const lane = 'qwe'.indexOf(e.key.toLowerCase());
    const card = selected >= 0 ? BY_ID[S.you.hand[selected]] : null;
    if (card) {
      const t = targetLanes(card).find(t => t.lane === lane);
      if (t) onLaneClick(t.side, lane);
    }
  } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); endTurn(); }
  else if (e.key === 'Escape') { selected = -1; render(); }
});

function toggleMute() {
  setMuted(!isMuted());
  $('mute-btn').classList.toggle('off', isMuted());
  if (!isMuted()) sfx.click();
}
function toggleHelp(force) {
  const h = $('help-screen');
  const show = force !== undefined ? force : h.classList.contains('hidden');
  h.classList.toggle('hidden', !show);
  sfx.click();
}
function startFromTitle() {
  $('title-screen').classList.add('hidden');
  sfx.tactic();
  newGame(difficulty);
  banner('TURN 1');
}

$('play-btn').addEventListener('click', startFromTitle);
$('title-help-btn').addEventListener('click', () => toggleHelp(true));
$('help-btn').addEventListener('click', () => toggleHelp(true));
$('help-close').addEventListener('click', () => toggleHelp(false));
$('mute-btn').addEventListener('click', toggleMute);
$('end-turn').addEventListener('click', endTurn);
$('again-btn').addEventListener('click', () => { $('end-screen').classList.add('hidden'); sfx.tactic(); newGame(difficulty); banner('TURN 1'); });
$('end-title-btn').addEventListener('click', () => {
  $('end-screen').classList.add('hidden');
  $('title-screen').classList.remove('hidden');
});
document.querySelectorAll('.diff').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('.diff').forEach(b => b.classList.toggle('selected', b === btn));
  difficulty = btn.dataset.diff;
  sfx.select();
}));
$('mute-btn').classList.toggle('off', isMuted());

// Fit the fixed 1280×720 stage into any desktop window.
function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  $('stage').style.transform = `translate(-50%, -50%) scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

// ------------------------------------------------------- showcase & shots
function showcaseState() {
  // A rich mid-duel tableau: the backdrop behind the title, and the
  // deterministic ?shot=play / combat / win / loss states.
  newGame('knight');
  const { you, foe } = S;
  S.turn = 6; S.phase = 'play';
  you.life = 24; foe.life = 18;
  you.maxEnergy = 6; you.energy = 6; you.turns = 6;
  foe.maxEnergy = 6; foe.energy = 0; foe.turns = 5;
  const place = (side, lane, id, mods = {}) => {
    const u = makeUnit(BY_ID[id]);
    Object.assign(u, { ready: true }, mods);
    side.lanes[lane] = u;
    return u;
  };
  place(you, 0, 'ash_hound', { hp: 1 });
  place(you, 1, 'briar_stag', { atk: 5, hp: 5, maxHp: 7 });
  place(foe, 0, 'pearl_warden', { hp: 3 });
  place(foe, 1, 'venom_mamba');
  place(foe, 2, 'thunder_roc', { hp: 3 });
  you.hand = ['ember_drake', 'searing_brand', 'mist_sprite', 'overgrowth', 'spark_fox'];
  foe.hand = ['magma_brute', 'healing_rain', 'gale_duelist', 'wildfire'];
  you.deck = you.deck.slice(0, 14);
  foe.deck = foe.deck.slice(0, 13);
  S.log = [
    { html: '<b>Rival</b> plays <b>Thunder Roc</b> (5/5) in lane III.', foe: true },
    { html: '<b>Ash Hound</b> strikes <b>Pearl Warden</b> for 3 — Aegis absorbs it!', foe: false },
    { html: '<b>Briar Stag</b> strikes <b>Venom Mamba</b> for 5.', foe: false },
    { html: '— Turn 6: your move. —', foe: false },
  ];
  S.stats = { dealt: 17, played: 7, slain: 4 };
  selected = 0; // Ember Drake, ready to drop into the open lane III
  render();
}

function titleFan() {
  const fan = $('title-cards');
  ['crown_of_ash', 'abyss_leviathan', 'ember_drake', 'heartwood', 'tempest_lord'].forEach((id, i) => {
    const d = cardEl(BY_ID[id], { mode: 'board' });
    const t = i - 2;
    d.style.transform = `rotate(${t * 7}deg) translateY(${Math.abs(t) * 13}px)`;
    fan.appendChild(d);
  });
}

if (SHOT) document.body.classList.add('shot');
titleFan();
if (SHOT === 'title' || !SHOT) {
  showcaseState();
  selected = -1; render();
  $('title-screen').classList.remove('hidden');
} else if (SHOT === 'play') {
  showcaseState();
  $('title-screen').classList.add('hidden');
} else if (SHOT === 'combat') {
  showcaseState();
  $('title-screen').classList.add('hidden');
  selected = -1; S.phase = 'combat'; render();
  banner('⚔ COMBAT ⚔', false, true);
  const stag = S.you.lanes[1], mamba = S.foe.lanes[1], hound = S.you.lanes[0], warden = S.foe.lanes[0];
  requestAnimationFrame(() => {
    unitEl(stag)?.classList.add('lunge-up');
    unitEl(hound)?.classList.add('lunge-up');
    unitEl(mamba)?.classList.add('hit-flash');
    floaterAt(unitEl(mamba), '-5', '', true, 4);
    floaterAt(unitEl(stag), '-3', '', true, 4);
    floaterAt(unitEl(warden), 'AEGIS', 'blocked', true, 10);
    floaterAt($('opp-float'), '-2', 'hero-dmg', true);
  });
} else if (SHOT === 'win' || SHOT === 'loss') {
  showcaseState();
  $('title-screen').classList.add('hidden');
  selected = -1;
  if (SHOT === 'win') { S.foe.life = 0; record.streak = Math.max(record.streak, 3); }
  else { S.you.life = 0; }
  S.over = true;
  render();
  showEnd(SHOT === 'win');
}
renderRecord();

