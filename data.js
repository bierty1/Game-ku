/* data.js - Penjaga Gerbang v1.20.8: konstanta, menara, musuh, hero, gelombang, dan peningkatan permanen.
   Tidak menyentuh DOM. Dimuat pertama oleh index.html, lalu sim.js, brain.js, dan tujuh berkas ui-* (ui-core.js sampai ui-settings.js). */
const CELL = 40, COLS = 9, ROWS = 11, MAXW = 25, START_GOLD = 170, START_LIVES = 20, SELL_RATE = 0.7, HPG = 1.13;
const WAYPOINTS = [[-1, 1], [7, 1], [7, 5], [1, 5], [1, 9], [9, 9]];
const TOWERS = {
  busur: { nm: "Busur Pemburu", sh: "Busur", cost: 50, range: 110, dmg: 14, cd: 0.65, col: "#2f5fb8", mode: "first", desc: "Satu sasaran, murah" },
  meriam: { nm: "Katapel Batu", sh: "Katapel", cost: 100, range: 95, dmg: 24, cd: 1.3, splash: 42, col: "#d9534f", mode: "first", desc: "Lontaran batu, ledakan area" },
  mesin: { nm: "Panah Beruntun", sh: "Beruntun", cost: 80, range: 70, dmg: 6, cd: 0.15, col: "#2e8b57", mode: "first", desc: "Hujan panah sangat cepat, jarak pendek" },
  kurcaci: { nm: "Senapan Kurcaci", sh: "Kurcaci", cost: 140, range: 105, dmg: 11, cd: 0.3, pierce: 0.35, col: "#b8860b", mode: "first", desc: "Rentetan peluru, tembus sebagian armor" },
  sniper: { nm: "Penembak Musket", sh: "Musket", cost: 150, range: 220, dmg: 80, cd: 1.9, pierce: 1, col: "#37474f", mode: "strong", desc: "Sangat jauh, tembus armor, incar musuh terkuat" },
  roket: { nm: "Bombard Kurcaci", sh: "Bombard", cost: 180, range: 130, dmg: 36, cd: 2.0, splash: 55, pierce: 0.5, col: "#6d4c41", mode: "first", desc: "Bola meriam besar, setengah armor diabaikan" },
  api: { nm: "Menara Naga", sh: "Naga", cost: 130, range: 55, dmg: 3, cd: 0.12, aura: true, col: "#f9a825", mode: "first", desc: "Napas api membakar SEMUA musuh dalam jarak dekat" },
  tesla: { nm: "Menara Petir", sh: "Petir", cost: 130, range: 95, dmg: 13, cd: 0.9, chain: 4, chainR: 55, col: "#7e57c2", mode: "first", desc: "Petir sihir loncat ke 4 musuh" }
};
const ENEMIES = {
  slimeK: { nm: "Slime kecil", kind: "slime", hp: 25, speed: 17, armor: 0, reward: 1, leak: 1, r: 7 },
  slimeS: { nm: "Slime sedang", kind: "slime", hp: 66, speed: 13, armor: 0, reward: 1, leak: 1, r: 11, split: ["slimeK", "slimeK"] },
  slimeB: { nm: "Slime besar", kind: "slime", hp: 140, speed: 10, armor: 0, reward: 2, leak: 2, r: 15, split: ["slimeS", "slimeS"] },
  goblin: { nm: "Goblin", kind: "goblin", hp: 50, speed: 22, armor: 0, reward: 2, leak: 1, r: 8 },
  werewolf: { nm: "Manusia Serigala", kind: "wolf", hp: 160, speed: 17, armor: 2, reward: 4, leak: 2, r: 12, enrage: 1.6 },
  orc: { nm: "Orc", kind: "orc", hp: 300, speed: 10, armor: 4, reward: 6, leak: 3, r: 15 },
  ogre: { nm: "Ogre (Bos)", kind: "ogre", hp: 1200, speed: 8, armor: 5, reward: 35, leak: 10, r: 24, boss: true, split: ["orc", "goblin", "goblin", "goblin"] },
  dragon: { nm: "Naga terbang", kind: "dragon", fly: true, hp: 65, speed: 90, armor: 2, reward: 10, leak: 2, r: 13 }
};
const PTS = WAYPOINTS.map(([c, r]) => [c * CELL + CELL / 2, r * CELL + CELL / 2]);
const SEG = []; let PATH_LEN = 0;
for (let i = 1; i < PTS.length; i++) { const l = Math.hypot(PTS[i][0] - PTS[i - 1][0], PTS[i][1] - PTS[i - 1][1]); SEG.push({ a: PTS[i - 1], b: PTS[i], s: PATH_LEN, l }); PATH_LEN += l; }
const PATH_CELLS = new Set();
for (let i = 1; i < WAYPOINTS.length; i++) {
  const [c0, r0] = WAYPOINTS[i - 1], [c1, r1] = WAYPOINTS[i];
  for (let c = Math.min(c0, c1); c <= Math.max(c0, c1); c++) for (let r = Math.min(r0, r1); r <= Math.max(r0, r1); r++) PATH_CELLS.add(c + "," + r);
}
function posAt(d) {
  for (const s of SEG) if (d <= s.s + s.l) { const t = (d - s.s) / s.l; return [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t]; }
  const e = PTS[PTS.length - 1]; return [e[0], e[1]];
}
const MAPW = COLS * CELL, MAPH = ROWS * CELL, NOBS = 24, NOBS2 = 32, NACT = 10;
const padObs = (a) => { const o = a.slice(0, NOBS2); while (o.length < NOBS2) o.push(0); return o; };
const FLY_A = posAt(0), FLY_B = posAt(PATH_LEN), FLY_LEN = Math.max(1, Math.hypot(FLY_B[0] - FLY_A[0], FLY_B[1] - FLY_A[1]));
const FLY_K = PATH_LEN / FLY_LEN;
function flyPos(d) { const p = Math.max(0, Math.min(1, d / PATH_LEN)); return [FLY_A[0] + (FLY_B[0] - FLY_A[0]) * p, FLY_A[1] + (FLY_B[1] - FLY_A[1]) * p]; }
const HERO_MAXLV = 5, HERO_XP = [0, 30, 80, 160, 280];
const H_DOWN = 4, H_TOUCH = 4, H_TOUCH_R = 15, H_LS = 0.15, H_WAVE_HEAL = 25;
const A_HP = 160, A_TOUCH = 8, A_TOUCH_R = 15, A_LS = 0.15, A_HEAL = 25, A_DOWN = 4, A_RAGE_HP = 0.3, A_RAGE_CD = 0.6, A_RAGE_R = 1.5, A_RAGE_DMG = 1.2;
const AMARAH_MAX = 100, AMARAH_TAUNT = 10, AMARAH_T = 5;
const HEROES = {
  pedang: { nm: "Hero Pedang", short: "Hero", ic: "\u2694\ufe0f", hp: 120, speed: 110, range: 60, dmg: 16, cd: 0.5, skillNm: "Hentakan", skillR: 80, skillDmg: 60, skillCd: 14 },
  pemanah: { nm: "Pemanah", short: "Pemanah", ic: "\ud83c\udff9", hp: 100, speed: 105, range: 80, dmg: 13, cd: 0.5, ranged: true, skillNm: "Panah Api", skillCd: 10, skillDmg: 33, burnR: 30, burnT: 2, burnDps: 4 }
};
const ALLY = { speed: 78, range: 46, cleave: 40, dmg: 24, cd: 1.0, skillR: 74, skillDmg: 75, skillCd: 11, spinT: 0.7, swing: 0.28, pierce: 0.3 };
const ANCHORS = Array.from({ length: 8 }, (_, i) => posAt(PATH_LEN * (i + 0.5) / 8));
const FLASH_T = 0.1, FRZ_SKILL = 0.8, FRZ_SPIN = 1.0, PUSH_SKILL = 18, PUSH_SPIN = 22;
const HITSTOP_T = 0.06, SHAKE_T = 0.12, SHAKE_PX = 4, TRAIL_GAP = 0.05;
const HOT_DPS = 12, SLIME_BOOST = 1.1, BOOST_T = 1.0, BOOST_CD = 1.5;
const TAUNT_R = 90, TAUNT_SLOW = 0.6, TAUNT_T = 2, TAUNT_CD = 8;
const ST_JALAN = "jalan", ST_NGEBUT = "ngebut", ST_TAHAN = "tahan";
const enemyState = (e) => (e.hold > 0 ? ST_TAHAN : e.boost > 0 ? ST_NGEBUT : ST_JALAN);
const WARN_D = 200;
const stateIcon = (e) => (e.hold > 0 ? ST_TAHAN : e.boost > 0 ? ST_NGEBUT : null);
const nagaWarn = (e) => !!(e.hp > 0 && ENEMIES[e.type].fly) && (e.x - FLY_B[0]) * (e.x - FLY_B[0]) + (e.y - FLY_B[1]) * (e.y - FLY_B[1]) < WARN_D * WARN_D;
const anyNagaWarn = (list) => list.some(nagaWarn);
const THREAT_STEP = 8, THREAT_N = Math.floor(PATH_LEN / THREAT_STEP) + 1;
const THREAT_PTS = Array.from({ length: THREAT_N }, (_, i) => posAt(Math.min(PATH_LEN, i * THREAT_STEP)));
function pickByThreat(list) {
  let best = null, bs = -1;
  for (const e of list) {
    if (e.hp <= 0 || ENEMIES[e.type].fly || e.hp < e.max * 0.2) continue;
    const prog = Math.min(1, e.d / PATH_LEN), danger = Math.min(1, (e.danger || 0) / 300), hp = Math.min(1, e.hp / 260);
    const s = prog * 0.5 + danger * 0.3 + hp * 0.2;
    if (s > bs) { bs = s; best = e; }
  }
  return best;
}
function heroHeuristic(o) {
  const hx = o[16] * MAPW, hy = o[17] * MAPH; let hi = 0, hd = 1e9;
  ANCHORS.forEach((a, i) => { const d = (a[0] - hx) * (a[0] - hx) + (a[1] - hy) * (a[1] - hy); if (d < hd) { hd = d; hi = i; } });
  if (o[18] > 0.5 && o[hi] >= 0.5) return 9;
  let bi = -1, bs = -1; for (let i = 0; i < 8; i++) { const s = o[i] + 0.5 * o[8 + i] - 0.0006 * Math.hypot(ANCHORS[i][0] - hx, ANCHORS[i][1] - hy) * 0.25; if (s > bs) { bs = s; bi = i; } }
  const cur = o[hi] + 0.5 * o[8 + hi];
  if (bs < 0.05 || bi === hi || bs < cur + 0.15) return 0;
  return bi + 1;
}

function waveDef(n, opt) {
  if (!Number.isInteger(n) || n < 1 || n > MAXW) return { groups: [], hpm: 1 };
  const g = [], hpm = Math.pow(HPG, n - 1 + (n >= 9 ? 1 : 0)), late = (a) => (n >= 21 ? a[n - 21] : 0);
  g.push({ type: "slimeB", count: 3 + Math.floor(n * 0.6) + Math.max(0, Math.floor((n - 8) / 5)) + late([0, 2, 2, 3, 6]), gap: Math.max(0.8, 1.6 - n * 0.03) });
  if (n >= 2) g.push({ type: "goblin", count: 2 + Math.floor(n * 0.7) + Math.max(0, Math.floor((n - 8) / 5)) + late([0, 0, 1, 1, 2]), gap: 0.45 });
  if (n >= 3) g.push({ type: "slimeS", count: 2 + Math.floor(n / 2) + Math.max(0, Math.floor((n - 8) / 5)) + late([0, 1, 1, 2, 3]), gap: 0.7 });
  if (n >= 6) g.push({ type: "werewolf", count: Math.max(1, Math.floor(n / 3) - 1) + Math.max(0, Math.floor((n - 6) / 5)) + late([0, 0, 1, 1, 3]), gap: 1.2 });
  if (n >= 9) g.push({ type: "orc", count: Math.max(1, Math.floor(n / 4) - 1) + Math.max(0, Math.floor((n - 8) / 5)) + late([0, 0, 1, 1, 1]), gap: 2 });
  if (n % 10 === 0) g.push({ type: "ogre", count: Math.floor(n / 10) + (n >= 20 ? 1 : 0), gap: 6 });
  if (n >= 12 && (!opt || opt.dragon !== false)) g.push({ type: "dragon", count: 1 + Math.floor((n - 12) / 5), gap: 3 });
  return { groups: g, hpm };
}
const GAME_VERSION = "1.20.8";
const SWING = 0.18, SPIN = 0.45;
const DIFFS = { mudah: { nm: "Mudah", hp: 0.8, cry: 0.75 }, normal: { nm: "Normal", hp: 1, cry: 1 }, sulit: { nm: "Sulit", hp: 1.25, cry: 1.5 } };
const isDiff = (d) => typeof d === "string" && Object.prototype.hasOwnProperty.call(DIFFS, d);
function waveSummary(n) { if (!Number.isInteger(n) || n < 1 || n > MAXW) return ""; return waveDef(n).groups.map((g) => `${ENEMIES[g.type].nm} \u00d7${g.count}`).join(", "); }
const ZERO = { gold: 0, lives: 0, dmg: 0, range: 0, disc: 0, wave: 0 };
const levelStats = (type, lv, bn) => { const b = TOWERS[type], k = lv - 1; bn = bn || ZERO; return { dmg: b.dmg * (1 + 0.75 * k) * (1 + bn.dmg), range: b.range * (1 + 0.07 * k) * (1 + bn.range), cd: b.cd * Math.pow(0.92, k), splash: b.splash ? b.splash * (1 + 0.1 * k) : 0, chain: b.chain ? b.chain + k : 0, chainR: b.chainR || 0, pierce: b.pierce || 0, aura: !!b.aura }; };
const upgradeCost = (type, lv) => (lv >= 3 ? null : Math.round(TOWERS[type].cost * (lv === 1 ? 0.7 : 1.1)));
const META = [
  { id: "gold", nm: "Gudang Emas", desc: "+12 emas awal", key: "gold", per: 12, costs: [4, 6, 8, 11, 15] },
  { id: "lives", nm: "Benteng", desc: "+2 nyawa awal", key: "lives", per: 2, costs: [5, 7, 10, 14, 18] },
  { id: "dmg", nm: "Pandai Besi", desc: "+6% damage semua menara", key: "dmg", per: 0.06, costs: [6, 9, 13, 18, 24] },
  { id: "range", nm: "Mata Elang", desc: "+4% jangkauan semua menara", key: "range", per: 0.04, costs: [5, 8, 12, 17] },
  { id: "disc", nm: "Tukang Bangun", desc: "-4% biaya bangun dan upgrade", key: "disc", per: 0.04, costs: [5, 8, 12, 17] },
  { id: "wave", nm: "Tambang", desc: "+5 emas bonus tiap gelombang", key: "wave", per: 5, costs: [4, 6, 9, 13, 18] }
];
const metaLv = (lv, m) => Math.min(m.costs.length, Math.max(0, ((lv && lv[m.id]) | 0)));
const metaBonus = (lv) => { const b = Object.assign({}, ZERO); for (const m of META) b[m.key] = Math.round(m.per * metaLv(lv, m) * 1e6) / 1e6; return b; };
const metaSpent = (lv) => META.reduce((s, m) => { let n = metaLv(lv, m); for (let i = 0; i < n; i++) s += m.costs[i]; return s; }, 0);
const crystalsFor = (s) => Math.round((s.cleared() + (s.status === "menang" ? 15 : 0) + Math.floor(s.kills / 150)) * (isDiff(s.diff) ? DIFFS[s.diff].cry : 1));
