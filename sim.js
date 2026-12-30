/* sim.js - Penjaga Gerbang v1.20.8: kelas Sim, mesin permainan tanpa DOM.
   Dimuat setelah data.js dan sebelum brain.js (lihat index.html). */
class Sim {
  constructor(bonus, opt) { this.opt = Object.assign({}, opt || {});
  this.diff = "normal";
  this.setBonus(bonus);
  this.policy = heroHeuristic;
  this.allyOn = false;
  this.reset();
  }
  setDiff(d) { if (isDiff(d)) this.diff = d; }
  setBonus(b) { this.bonus = Object.assign({}, ZERO, b || {}); }
  cost(type) { return Math.round(TOWERS[type].cost * (1 - this.bonus.disc)); }
  upCost(type, lv) { const c = upgradeCost(type, lv);
  return c == null ? null : Math.round(c * (1 - this.bonus.disc));
  }
  cleared() {
    return this.status === "menang" ? MAXW
      : this.status === "menunggu" ? this.wave
      : Math.max(0, this.wave - 1);
  }
  reset() { this.awarded = false;
  this.gold = START_GOLD + this.bonus.gold;
  this.lives = START_LIVES + this.bonus.lives;
  this.wave = 0;
  this.status = "menunggu";
  this.time = 0;
  this.enemies = [];
  this.towers = [];
  this.tw = Object.create(null);
  this.fxPool = [];
  this.twSrc = this.towers;
  this.twLen = 0;
  this.queue = [];
  this.fx = [];
  this.nid = 1;
  this.kills = 0;
  this.splits = 0;
  this.heroKills = 0;
  this.countdown = 0;
  this.hero = { x: 180, y: 140, tx: null, ty: null, lv: 1, xp: 0, cd: 0, skillCd: 0,
    think: 0.5, mode: "auto", sw: 0, sd: 1, sp: 0, kind: this.heroKind ||
    "pedang", hp: HEROES[this.heroKind || "pedang"].hp, down: 0 };
  this.ally = this.allyOn ? this.newAlly() : null;
  this.threat = new Float64Array(THREAT_N);
  this.threatUpdate();
  this.hitstop = 0;
  this.shake = 0;
  }
  inGrid(c, r) { return c >= 0 && r >= 0 && c < COLS && r < ROWS; }
  twRebuild() { const m = Object.create(null);
  for (const t of this.towers) m[t.c + "," + t.r] = t;
  this.tw = m;
  this.twSrc = this.towers;
  this.twLen = this.towers.length;
  }
  towerAt(c, r) { if (this.twSrc !== this.towers ||
    this.twLen !== this.towers.length) this.twRebuild();
  return this.tw[c + "," + r];
  }
  canBuild(c, r) { return this.inGrid(c, r) && !PATH_CELLS.has(c + "," + r) &&
    !this.towerAt(c, r);
  }
  over() { return this.status === "kalah" || this.status === "menang"; }
  build(type, c, r) {
    if (this.over() || !TOWERS[type] || !this.canBuild(c, r) ||
      this.gold < this.cost(type)) return false;
    const cost = this.cost(type);
    this.gold -= cost;
    const t = { id: this.nid++, type, c, r, x: c * CELL + CELL / 2, y: r * CELL + CELL / 2,
      lv: 1, cd: 0, spent: cost, ang: -Math.PI / 4 };
    this.towers.push(t);
    this.twRebuild();
    this.threatUpdate();
    return t;
  }
  upgrade(id) { const t = this.towers.find((x) => x.id === id);
  if (!t || this.over()) return false;
  const c = this.upCost(t.type, t.lv);
  if (c == null || this.gold < c) return false;
  this.gold -= c;
  t.spent += c;
  t.lv++;
  this.threatUpdate();
  return true;
  }
  sell(id) { const i = this.towers.findIndex((x) => x.id === id);
  if (i < 0 || this.over()) return 0;
  const g = Math.floor(this.towers[i].spent * SELL_RATE);
  this.gold += g;
  this.towers.splice(i, 1);
  this.twRebuild();
  this.threatUpdate();
  return g;
  }
  startWave() {
    if (this.status !== "menunggu" || this.wave >= MAXW) return false;
    this.wave++;
    if (this.hero.down <= 0) this.hero.hp = this.heroMaxHp();
    if (this.ally && this.ally.down <= 0) this.ally.hp = A_HP;
    const def = waveDef(this.wave, this.opt);
    let t = this.time + 0.5;
    this.queue = [];
    for (const g of def.groups) { for (let i = 0;
    i < g.count;
    i++) { this.queue.push({ t, type: g.type, hpm: def.hpm * DIFFS[this.diff].hp });
    t += g.gap;
    } t += 1.2;
    }
    this.status = "berjalan"; this.countdown = 0; this.threatUpdate(); return true;
  }
  spawn(q) { const b = ENEMIES[q.type], hp = Math.round(b.hp * q.hpm);
  const [x, y] = b.fly ? flyPos(0) : posAt(0);
  this.enemies.push({ id: this.nid++, type: q.type, hp, max: hp, hpm: q.hpm, d: 0, x, y,
    armor: b.armor });
  }
  hit(e, dmg, pierce, src) { const dealt = Math.max(dmg * 0.34,
    dmg - e.armor * (1 - (pierce || 0)));
  const before = e.hp;
  e.hp -= dealt;
  if (src === 1 || src === 2) e.flash = FLASH_T;
  if (before > 0 && e.hp <= 0) e.by = src || 0;
  const real = Math.min(dealt, Math.max(0, before));
  if (src === 1) this.heroHeal(real * (this.opt.H_LS != null ? this.opt.H_LS : H_LS));
  else if (src === 2) this.allyHeal(real * A_LS);
  return dealt;
  }
  heroMaxHp() { return this.heroDef().hp; }
  heroHeal(n) { const h = this.hero;
  if (h.down > 0 || n <= 0) return 0;
  const before = h.hp;
  h.hp = Math.min(this.heroMaxHp(), h.hp + n);
  return h.hp - before;
  }
  heroDown() { const h = this.hero;
  h.hp = 0;
  h.down = H_DOWN;
  h.tx = null;
  h.ty = null;
  h.sw = 0;
  h.sp = 0;
  h.ang = null;
  h.cd = 0;
  this.fx.push({ k: "text", x: h.x, y: h.y - 20, t: 1, T: 1, txt: "HERO TUMBANG" });
  }
  heroRevive() { const h = this.hero, p = posAt(0);
  h.x = Math.max(12, Math.min(MAPW - 12, p[0]));
  h.y = Math.max(12, Math.min(MAPH - 12, p[1]));
  h.tx = null;
  h.ty = null;
  h.think = 0.2;
  h.hp = this.heroMaxHp();
  this.fx.push({ k: "text", x: h.x, y: h.y - 20, t: 1, T: 1, txt: "HERO PULIH" });
  }
  pushBack(e, px) { e.d = Math.max(0, e.d - px); const p = posAt(e.d); e.x = p[0]; e.y = p[1];
    }
  pulse(n) { if (n >= 2) { this.hitstop = HITSTOP_T; this.shake = SHAKE_T; } }
  fxSpark(x, y, life) { const o = this.fxPool.pop() || { k: "spark" };
  o.k = "spark";
  o.x = x;
  o.y = y;
  o.t = life;
  o.T = life;
  this.fx.push(o);
  }
  threatUpdate() {
    this.threat.fill(0);
    for (const t of this.towers) {
      const s = levelStats(t.type, t.lv, this.bonus), dps = s.dmg / Math.max(0.05,
        s.cd) * (s.splash ? 1.4 : s.chain ? 1.2 : 1), r2 = s.range * s.range;
      for (let i = 0;
      i < THREAT_N;
      i++) { const p = THREAT_PTS[i], dx = p[0] - t.x, dy = p[1] - t.y;
      if (dx * dx + dy * dy <= r2) this.threat[i] += dps;
      }
    }
  }
  threatAt(d) {
    const x = Math.max(0, Math.min(THREAT_N - 1, d / THREAT_STEP)), i = Math.floor(x);
    if (i >= THREAT_N - 1) return this.threat[THREAT_N - 1];
    const f = x - i; return this.threat[i] * (1 - f) + this.threat[i + 1] * f;
  }
  heroDef() { return HEROES[this.hero.kind] || HEROES.pedang; }
  setHero(kind) { if (!HEROES[kind] || this.status !== "menunggu") return false;
  this.heroKind = kind;
  this.hero.kind = kind;
  this.hero.tx = null;
  this.hero.ty = null;
  this.hero.ang = null;
  if (this.hero.down <= 0) this.hero.hp = HEROES[kind].hp;
  return true;
  }
  heroStats() { const b = this.heroDef(), k = this.hero.lv - 1, m = 1 + this.bonus.dmg;
  return { dmg: b.dmg * (1 + 0.3 * k) * m, range: b.range, cd: b.cd * Math.pow(0.95, k),
    speed: b.speed, skillDmg: b.skillDmg * (1 + 0.25 * k) * m, skillR: (b.skillR ||
    b.range) * (1 + 0.05 * k), skillCd: b.skillCd * Math.pow(0.95, k) };
  }
  heroMove(x, y) { if (this.over() || this.hero.down > 0) return false;
  this.hero.tx = Math.max(0, Math.min(MAPW, x));
  this.hero.ty = Math.max(0, Math.min(MAPH, y));
  return true;
  }
  heroCast() {
    const h = this.hero;
    if (this.over() || h.skillCd > 0 || h.down > 0) return false;
    const s = this.heroStats(), b = this.heroDef();
    if (b.ranged) {
      let best = null, bd = 1e9;
      for (const e of this.enemies) { if (e.hp <= 0 || ENEMIES[e.type].fly) continue;
      const dx = e.x - h.x, dy = e.y - h.y, d2 = dx * dx + dy * dy;
      if (d2 <= s.range * s.range && d2 < bd) { bd = d2;
      best = e;
      } }
      if (!best) return false;
      h.ang = Math.atan2(best.y - h.y, best.x - h.x); h.sw = SWING; h.skillCd = s.skillCd;
      this.fx.push({ k: "line", x1: h.x, y1: h.y, x2: best.x, y2: best.y, t: 0.24, T: 0.24,
        col: "#ff8c1a", w: 3 }, { k: "ring", x: best.x, y: best.y, r: b.burnR, t: 0.32,
        T: 0.32, col: "#ff6d00" });
      let an = 0;
      for (const e of this.enemies) if (e.hp > 0 && !ENEMIES[e.type].fly &&
        (e.x - best.x) * (e.x - best.x) +
        (e.y - best.y) * (e.y - best.y) <= b.burnR * b.burnR) { this.hit(e,
        s.skillDmg, 0.5, 1);
      e.burnT = b.burnT;
      e.burnDps = b.burnDps * (1 + this.bonus.dmg);
      an++;
      }
      this.pulse(an);
      return true;
    }
    let hasTarget = false;
    for (const e of this.enemies) if (e.hp > 0 && !ENEMIES[e.type].fly &&
      (e.x - h.x) * (e.x - h.x) + (e.y - h.y) * (e.y - h.y) <=
      s.skillR * s.skillR) { hasTarget = true; break; }
    if (!hasTarget) return false;
    this.fx.push({ k: "ring", x: h.x, y: h.y, r: s.skillR, t: 0.35, T: 0.35, col: "#f5a623" },
      { k: "whirl", x: h.x, y: h.y, r: s.skillR, t: SPIN, T: SPIN });
    h.sp = SPIN;
    let hn = 0;
    for (const e of this.enemies) if (e.hp > 0 && !ENEMIES[e.type].fly &&
      (e.x - h.x) * (e.x - h.x) + (e.y - h.y) * (e.y - h.y) <= s.skillR * s.skillR) { this.hit(e,
      s.skillDmg, 0.5, 1);
    if (this.opt.knock !== false) { this.pushBack(e, PUSH_SKILL);
    e.frz = FRZ_SKILL;
    } hn++;
    }
    this.pulse(hn);
    h.skillCd = s.skillCd; return true;
  }
  heroXp(n) { if (this.ally) this.allyXp(n);
  const h = this.hero;
  h.xp += n;
  while (h.lv < HERO_MAXLV && h.xp >= HERO_XP[h.lv]) { h.lv++;
  this.fx.push({ k: "text", x: h.x, y: h.y - 22, t: 0.8, T: 0.8, txt: "LEVEL " + h.lv + "!" });
  } }
  heroAct(a) { const h = this.hero;
  if (a === 0) { h.tx = null;
  h.ty = null;
  } else if (a >= 1 && a <= 8) { h.tx = ANCHORS[a - 1][0];
  h.ty = ANCHORS[a - 1][1];
  } else if (a === 9) this.heroCast();
  }
  heroObs() {
    const o = new Array(NOBS).fill(0), h = this.hero;
    for (let i = 0;
    i < 8;
    i++) { let n = 0, hp = 0;
    for (const e of this.enemies) if (e.hp > 0 && !ENEMIES[e.type].fly &&
      (e.x - ANCHORS[i][0]) * (e.x - ANCHORS[i][0]) +
      (e.y - ANCHORS[i][1]) * (e.y - ANCHORS[i][1]) <= 4900) { n++;
    hp += e.hp;
    } o[i] = Math.min(1, n / 6);
    o[8 + i] = Math.min(1, Math.log10(1 + hp) / 4);
    }
    let front = 0;
    for (const e of this.enemies) if (e.hp > 0 && !ENEMIES[e.type].fly &&
      e.d > front) front = e.d;
    o[16] = h.x / MAPW;
    o[17] = h.y / MAPH;
    o[18] = h.skillCd <= 0 ? 1 : 0;
    o[19] = (h.lv - 1) / 4;
    o[20] = this.wave / MAXW;
    o[21] = Math.min(1, this.lives / (START_LIVES + this.bonus.lives));
    o[22] = Math.min(1, this.enemies.length / 30);
    o[23] = front / PATH_LEN;
    const s = this.heroStats(); let mx = 0; for (const v of this.threat) if (v > mx) mx = v;
    for (let i = 0;
    i < 4;
    i++) o[24 + i] = mx > 0 ? Math.min(1,
      this.threatAt(PATH_LEN * (i * 2 + 0.5) / 8) / mx) : 0;
    let nf = 0, nh = 0, sumHp = 0;
    for (const e of this.enemies) if (e.hp > 0 &&
      (e.x - h.x) * (e.x - h.x) + (e.y - h.y) * (e.y - h.y) <= s.range * s.range) { nh++;
    sumHp += e.hp;
    if (ENEMIES[e.type].fly) nf++;
    }
    o[28] = nh ? Math.min(1, Math.log10(1 + sumHp / nh) / 4) : 0;
    o[29] = Math.min(1, nf / 3);
    o[30] = h.skillCd <= 0 ? 1 : 0;
    o[31] = Math.min(1, h.skillCd / s.skillCd);
    return o;
  }
  heroStep(dt) {
    const h = this.hero, s = this.heroStats();
    h.cd -= dt;
    h.skillCd = Math.max(0, h.skillCd - dt);
    h.sw = h.sw > 0 ? Math.max(0, h.sw - dt) : 0;
    h.sp = h.sp > 0 ? Math.max(0, h.sp - dt) : 0;
    if (h.think > 0) h.think -= dt;
    if (h.down > 0) { h.down = Math.max(0, h.down - dt);
    if (h.down === 0) this.heroRevive();
    return;
    }
    let touch = 0;
    for (const e of this.enemies) if (e.hp > 0 && !ENEMIES[e.type].fly &&
      (e.x - h.x) * (e.x - h.x) + (e.y - h.y) * (e.y - h.y) < H_TOUCH_R * H_TOUCH_R) touch++;
    if (touch) { h.hp -= (this.opt.H_TOUCH != null ? this.opt.H_TOUCH : H_TOUCH) * touch * dt;
    if (h.hp <= 0) { this.heroDown();
    return;
    } }
    if (h.mode === "auto" && h.think <= 0 && this.policy) { h.think = 0.5;
    let a = 0;
    try { a = this.policy(this.heroObs());
    } catch (e) { a = 0;
    } if (Number.isInteger(a) && a >= 0 && a < NACT) this.heroAct(a);
    }
    if (h.tx != null) { const dx = h.tx - h.x, dy = h.ty - h.y, d = Math.hypot(dx, dy),
      st = s.speed * dt;
    if (d <= st) { h.x = h.tx;
    h.y = h.ty;
    h.tx = null;
    h.ty = null;
    } else { h.x += dx / d * st;
    h.y += dy / d * st;
    } h.partT = (h.partT || 0) - dt;
    if (h.partT <= 0) { h.partT = TRAIL_GAP;
    this.fxSpark(h.x, h.y + 12, 0.35);
    } }
    if (h.cd <= 0) {
      const near = [];
      let best = null, bv = -1;
      for (const e of this.enemies) { if (e.hp <= 0 || ENEMIES[e.type].fly ||
        (e.x - h.x) * (e.x - h.x) + (e.y - h.y) * (e.y - h.y) > s.range * s.range) continue;
      near.push(e);
      if (e.d > bv) { bv = e.d;
      best = e;
      } }
      if (h.mode === "auto" && near.length) { const tp = pickByThreat(near);
        if (tp) best = tp; }
      if (best) { this.hit(best, s.dmg, 0, 1);
      h.cd = s.cd;
      h.ang = Math.atan2(best.y - h.y, best.x - h.x);
      h.sd = h.sd === -1 ? 1 : -1;
      h.sw = SWING;
      this.fx.push(this.heroDef().ranged ? { k: "line", x1: h.x, y1: h.y, x2: best.x,
        y2: best.y, t: 0.12, T: 0.12, col: "#f5d76e", w: 2 } : { k: "slash", x1: h.x, y1: h.y,
        x2: best.x, y2: best.y, a: h.ang, d: h.sd, r: 9 + ENEMIES[best.type].r, t: 0.2, T: 0.2 });
      } else h.cd = 0;
    }
  }
  newAlly() { return { x: 240, y: 140, tx: null, ty: null, lv: 1, xp: 0, cd: 0, skillCd: 0,
    think: 0.4, sw: 0, sd: 1, sp: 0, tick: 0, ang: null, tauntCd: 0,
    hp: A_HP, down: 0, amarah: 0, amarahT: 0 };
  }
  allyMaxHp() { return A_HP; }
  allyRage() { const a = this.ally;
  return !!a && a.down <= 0 && (a.amarahT > 0 || a.hp < A_HP * A_RAGE_HP);
  }
  allyAmarah(n) {
    const a = this.ally; if (!a || a.down > 0) return false;
    if ((a.amarah += n) < AMARAH_MAX) return false;
    a.amarah = 0; a.amarahT = AMARAH_T;
    this.fx.push({ k: "text", x: a.x, y: a.y - 28, t: 1, T: 1, txt: "BARBAR AMARAH!" },
      { k: "ring", x: a.x, y: a.y, r: ALLY.cleave * A_RAGE_R, t: 0.4, T: 0.4,
      col: "#e0443e" });
    return true;
  }
  allyHeal(n) { const a = this.ally;
  if (!a || a.down > 0 || n <= 0) return 0;
  const before = a.hp;
  a.hp = Math.min(A_HP, a.hp + n);
  return a.hp - before;
  }
  allyDown() { const a = this.ally;
  a.hp = 0;
  a.down = A_DOWN;
  a.tx = null;
  a.ty = null;
  a.sw = 0;
  a.sp = 0;
  a.ang = null;
  a.cd = 0;
  a.amarah = 0;
  a.amarahT = 0;
  this.fx.push({ k: "text", x: a.x, y: a.y - 24, t: 1, T: 1, txt: "BARBAR TUMBANG" });
  }
  allyRevive() { const a = this.ally, h = this.hero;
  a.x = Math.max(12, Math.min(MAPW - 12, h.x + 22));
  a.y = Math.max(12, Math.min(MAPH - 12, h.y + 6));
  a.tx = null;
  a.ty = null;
  a.think = 0.2;
  a.hp = A_HP;
  a.amarah = 0;
  a.amarahT = 0;
  this.fx.push({ k: "text", x: a.x, y: a.y - 24, t: 1, T: 1, txt: "BARBAR PULIH" });
  }
  allyTaunt() {
    const a = this.ally; if (!a || a.down > 0 || a.hp <= 0) return false;
    const list = this._tauntBuf || (this._tauntBuf = []);
    list.length = 0;
    for (const e of this.enemies) if (e.hp > 0 && !ENEMIES[e.type].fly &&
      (e.x - a.x) * (e.x - a.x) + (e.y - a.y) * (e.y - a.y) <= TAUNT_R * TAUNT_R) list.push(e);
    if (list.length < 3) return false;
    for (const e of list) e.hold = TAUNT_T;
    a.tauntCd = TAUNT_CD;
    this.fx.push({ k: "ring", x: a.x, y: a.y, r: TAUNT_R, t: 0.35, T: 0.35, col: "#c0392b" });
    this.allyAmarah((this.opt.AMARAH_TAUNT != null
      ? this.opt.AMARAH_TAUNT : AMARAH_TAUNT) * list.length);
    return true;
  }
  setAlly(on) { this.allyOn = !!on;
  this.ally = this.allyOn ? (this.ally || this.newAlly()) : null;
  }
  allyStats() { const k = this.ally.lv - 1, m = 1 + this.bonus.dmg, r = this.allyRage();
  return { dmg: ALLY.dmg * (1 + 0.3 * k) * m * (r ? A_RAGE_DMG : 1), range: ALLY.range,
    cleave: ALLY.cleave * (1 + 0.04 * k) * (r ? A_RAGE_R : 1), cd: ALLY.cd * Math.pow(0.95,
    k) * (r ? A_RAGE_CD : 1), speed: ALLY.speed,
    skillDmg: ALLY.skillDmg * (1 + 0.25 * k) * m * (r ? A_RAGE_DMG : 1),
    skillR: ALLY.skillR * (1 + 0.05 * k) * (r ? A_RAGE_R : 1),
    skillCd: ALLY.skillCd * Math.pow(0.95, k) };
  }
  allyXp(n) { const a = this.ally;
  a.xp += n;
  while (a.lv < HERO_MAXLV && a.xp >= HERO_XP[a.lv]) { a.lv++;
  this.fx.push({ k: "text", x: a.x, y: a.y - 26, t: 0.8, T: 0.8,
    txt: "BARBAR LV " + a.lv + "!" });
  } }
  allySpin(f, knock) {
    const a = this.ally, s = this.allyStats(); let n = 0;
    for (const e of this.enemies) if (e.hp > 0 && !ENEMIES[e.type].fly &&
      (e.x - a.x) * (e.x - a.x) + (e.y - a.y) * (e.y - a.y) <= s.skillR * s.skillR) { this.hit(e,
      s.skillDmg * f, ALLY.pierce, 2);
    if (knock) { this.pushBack(e, PUSH_SPIN);
    e.frz = FRZ_SPIN;
    } n++;
    }
    if (knock) this.pulse(n);
  }
  allyCast() {
    const a = this.ally;
    if (!a || this.over() || a.skillCd > 0 || a.sp > 0) return false;
    const s = this.allyStats();
    this.fx.push({ k: "ring", x: a.x, y: a.y, r: s.skillR, t: 0.4, T: 0.4, col: "#c0392b" },
      { k: "whirl", x: a.x, y: a.y, r: s.skillR, t: ALLY.spinT, T: ALLY.spinT });
    a.sp = ALLY.spinT;
    a.tick = 0.35;
    a.tx = null;
    a.ty = null;
    a.skillCd = s.skillCd;
    this.allySpin(0.6, this.opt.knock !== false);
    return true;
  }
  allyPlan(a, s) {
    let near = 0;
    for (const e of this.enemies) if (e.hp > 0 && !ENEMIES[e.type].fly &&
      (e.x - a.x) * (e.x - a.x) + (e.y - a.y) * (e.y - a.y) <= s.skillR * s.skillR) near++;
    if (near >= 3 && a.skillCd <= 0 && this.allyCast()) return;
    let bi = -1, bs = 0;
    for (let i = 0;
    i < 8;
    i++) { let n = 0;
    for (const e of this.enemies) if (e.hp > 0 && !ENEMIES[e.type].fly &&
      (e.x - ANCHORS[i][0]) * (e.x - ANCHORS[i][0]) +
      (e.y - ANCHORS[i][1]) * (e.y - ANCHORS[i][1]) <= 3600) n++;
    const sc = n - Math.hypot(ANCHORS[i][0] - a.x, ANCHORS[i][1] - a.y) * 0.004;
    if (n > 0 && sc > bs) { bs = sc;
    bi = i;
    } }
    if (bi < 0) {
      let fe = null, fd = Infinity;
      for (const e of this.enemies) if (e.hp > 0 && !ENEMIES[e.type].fly) {
        const d2 = (e.x - a.x) * (e.x - a.x) + (e.y - a.y) * (e.y - a.y);
        if (d2 < fd) { fd = d2; fe = e; }
      }
      if (fe) { let bd = Infinity;
        for (let i = 0; i < 8; i++) {
          const d = (fe.x - ANCHORS[i][0]) * (fe.x - ANCHORS[i][0]) +
            (fe.y - ANCHORS[i][1]) * (fe.y - ANCHORS[i][1]);
          if (d < bd) { bd = d; bi = i; }
        } }
    }
    if (bi >= 0) { a.tx = ANCHORS[bi][0];
    a.ty = ANCHORS[bi][1];
    } else { a.tx = ANCHORS[3][0];
    a.ty = ANCHORS[3][1];
    }
  }
  allyStep(dt) {
    const a = this.ally; if (!a) return; const s = this.allyStats();
    a.cd -= dt;
    a.skillCd = Math.max(0, a.skillCd - dt);
    a.sw = a.sw > 0 ? Math.max(0, a.sw - dt) : 0;
    if (a.down <= 0 && a.hp > 0) {
      a.think -= dt;
      if (this.opt.taunt !== false) a.tauntCd = Math.max(0, (a.tauntCd || 0) - dt);
    }
    a.amarahT = Math.max(0, a.amarahT - dt);
    if (a.down <= 0 && this.opt.taunt !== false && a.tauntCd <= 0) this.allyTaunt();
    if (a.down > 0) { a.down = Math.max(0, a.down - dt);
    if (a.down === 0) this.allyRevive();
    return;
    }
    let touchA = 0;
    for (const e of this.enemies) if (e.hp > 0 && !ENEMIES[e.type].fly &&
      (e.x - a.x) * (e.x - a.x) + (e.y - a.y) * (e.y - a.y) < A_TOUCH_R * A_TOUCH_R) touchA++;
    if (touchA) { a.hp -= (this.opt.A_TOUCH != null ? this.opt.A_TOUCH : A_TOUCH) * touchA * dt;
    if (a.hp <= 0) { this.allyDown();
    return;
    } }
    if (a.sp > 0) { a.sp = Math.max(0, a.sp - dt);
    a.tick -= dt;
    if (a.tick <= 0 && a.sp > 0) { this.allySpin(0.6);
    a.tick = 0.35;
    } return;
    }
    if (a.think <= 0) { a.think = 0.4; this.allyPlan(a, s); }
    if (a.sp > 0) return;
    if (a.tx != null) { const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy),
      st = s.speed * dt;
    if (d <= st) { a.x = a.tx;
    a.y = a.ty;
    a.tx = null;
    a.ty = null;
    } else { a.x += dx / d * st;
    a.y += dy / d * st;
    } }
    if (a.cd <= 0) {
      let best = null, bv = -1;
      for (const e of this.enemies) { if (e.hp <= 0 || ENEMIES[e.type].fly ||
        (e.x - a.x) * (e.x - a.x) + (e.y - a.y) * (e.y - a.y) > s.range * s.range) continue;
      if (e.d > bv) { bv = e.d;
      best = e;
      } }
      if (best) { a.ang = Math.atan2(best.y - a.y, best.x - a.x);
      a.sd = a.sd === -1 ? 1 : -1;
      a.sw = ALLY.swing;
      a.cd = s.cd;
        if (this.allyRage()) {
          for (const e of this.enemies) if (e.hp > 0 && !ENEMIES[e.type].fly &&
            (e.x - a.x) * (e.x - a.x) +
            (e.y - a.y) * (e.y - a.y) <= s.cleave * s.cleave) this.hit(e,
            s.dmg, ALLY.pierce, 2);
          this.fx.push({ k: "ring", x: a.x, y: a.y, r: s.cleave, t: 0.24, T: 0.24,
            col: "#e0443e" }, { k: "whirl", x: a.x, y: a.y, r: s.cleave, t: 0.3, T: 0.3 });
        } else {
          for (const e of this.enemies) if (e.hp > 0 && !ENEMIES[e.type].fly &&
            (e.x - best.x) * (e.x - best.x) +
            (e.y - best.y) * (e.y - best.y) <= s.cleave * s.cleave) this.hit(e,
            s.dmg, ALLY.pierce, 2);
          this.fx.push({ k: "ring", x: best.x, y: best.y, r: s.cleave, t: 0.22, T: 0.22,
            col: "#c0392b" }, { k: "slash", x1: a.x, y1: a.y, x2: best.x, y2: best.y,
            a: a.ang, d: a.sd, r: 12 + ENEMIES[best.type].r, t: 0.22, T: 0.22 });
        } } else a.cd = 0;
    }
  }
  snapAlly() { const a = this.ally;
  return a ? { x: a.x, y: a.y, tx: a.tx, ty: a.ty, lv: a.lv, xp: a.xp, cd: a.cd,
    skillCd: a.skillCd, hp: a.hp, down: a.down, amarah: a.amarah, amarahT: a.amarahT } : null;
  }
  snapshot() {
    return { v: 2, ally: this.snapAlly(), hero: { x: this.hero.x, y: this.hero.y,
      tx: this.hero.tx, ty: this.hero.ty, lv: this.hero.lv, xp: this.hero.xp, cd: this.hero.cd,
      skillCd: this.hero.skillCd, think: this.hero.think,
      mode: this.hero.mode, hp: this.hero.hp, down: this.hero.down },
      bonus: this.bonus, gold: this.gold, lives: this.lives,
      wave: this.wave, status: this.status, time: this.time,
      nid: this.nid, kills: this.kills, splits: this.splits, countdown: this.countdown,
      towers: this.towers.map((t) => ({ id: t.id, type: t.type, c: t.c, r: t.r, lv: t.lv,
        cd: t.cd, spent: t.spent, ang: t.ang })),
      hk: this.hero.kind,
      enemies: this.enemies.map((e) => ({ id: e.id, type: e.type, hp: e.hp, max: e.max,
        hpm: e.hpm, d: e.d, armor: e.armor, danger: e.danger || 0, frz: e.frz ||
        0, hold: e.hold || 0, boost: e.boost || 0, boostCd: e.boostCd || 0, burnT: e.burnT ||
        0, burnDps: e.burnDps || 0, emberT: e.emberT || 0, by: e.by || 0, free: e.free ? 1 : 0 })),
      queue: this.queue.map((q) => ({ t: q.t, type: q.type, hpm: q.hpm })) };
  }
  restore(o) {
    const fin = (x, lo, hi) => typeof x === "number" && isFinite(x) && x >= lo && x <= hi;
    try {
      if (!o || o.v !== 2 || (o.status !== "menunggu" &&
        o.status !== "berjalan")) return false;
      if (!fin(o.gold, 0, 1e7) || !fin(o.lives, 1, 500) || !fin(o.wave, 0, MAXW) ||
        !fin(o.time, 0, 1e7) || !fin(o.nid, 1, 1e9) || !fin(o.kills, 0, 1e9) || !fin(o.splits,
        0, 1e9) || !fin(o.countdown, 0, 100)) return false;
      if (o.status === "menunggu" && o.wave >= MAXW) return false;
      const b = Object.assign({}, ZERO);
      for (const k of Object.keys(ZERO)) { if (!o.bonus || !fin(o.bonus[k], 0,
        1000)) return false;
      b[k] = o.bonus[k];
      }
      if (!Array.isArray(o.towers) || o.towers.length > 100 || !Array.isArray(o.enemies) ||
        o.enemies.length > 2000 || !Array.isArray(o.queue) ||
        o.queue.length > 2000) return false;
      const seen = new Set(), towers = [], enemies = [], queue = [];
      for (const t of o.towers) {
        if (!t || !TOWERS[t.type] || !Number.isInteger(t.c) || !Number.isInteger(t.r) ||
          !this.inGrid(t.c, t.r) || PATH_CELLS.has(t.c + "," + t.r) ||
          seen.has(t.c + "," + t.r)) return false;
        if (!Number.isInteger(t.lv) || !fin(t.lv, 1, 3) || !fin(t.cd, -10, 100) ||
          !fin(t.spent, 0, 1e7) || !fin(t.ang, -10, 10) || !fin(t.id, 1, 1e9)) return false;
        seen.add(t.c + "," + t.r);
        towers.push({ id: t.id, type: t.type, c: t.c, r: t.r, x: t.c * CELL + CELL / 2,
          y: t.r * CELL + CELL / 2, lv: t.lv, cd: t.cd, spent: t.spent, ang: t.ang });
      }
      for (const e of o.enemies) {
        if (!e || !ENEMIES[e.type] || !fin(e.hp, -1e9, 1e9) || !fin(e.max, 1, 1e9) ||
          !fin(e.hpm, 0.5, 1e6) || !fin(e.d, 0, PATH_LEN) || !fin(e.id, 1, 1e9) ||
          !fin(e.armor, 0, 100)) return false;
        if (e.danger !== undefined && !fin(e.danger, 0, 1e9)) return false;
        const optF = (v, lo, hi) => v === undefined || fin(v, lo, hi);
        if (!optF(e.frz, 0, 60) || !optF(e.hold, 0, 60) || !optF(e.boost, 0, 60) ||
          !optF(e.boostCd, 0, 60) || !optF(e.burnT, 0, 60) || !optF(e.burnDps, 0, 1e6) ||
          !optF(e.emberT, 0, 60) || !optF(e.free, 0, 1)) return false;
        if (e.by !== undefined && !fin(e.by, 0, 2)) return false;
        const z = (v) => (v === undefined ? 0 : v);
        const p = ENEMIES[e.type].fly ? flyPos(e.d) : posAt(e.d);
        enemies.push({ id: e.id, type: e.type, hp: e.hp, max: e.max, hpm: e.hpm, d: e.d,
          x: p[0], y: p[1], armor: e.armor, danger: z(e.danger), frz: z(e.frz),
          hold: z(e.hold), boost: z(e.boost),
          boostCd: z(e.boostCd), burnT: z(e.burnT), burnDps: z(e.burnDps),
          emberT: z(e.emberT), by: z(e.by), free: z(e.free) });
      }
      for (const q of o.queue) { if (!q || !ENEMIES[q.type] || !fin(q.t, 0, 1e7) ||
        !fin(q.hpm, 0.5, 1e6)) return false;
      queue.push({ t: q.t, type: q.type, hpm: q.hpm });
      }
      const hh = o.hero, nul = (x) => x === null || fin(x, -10, 1e4);
      if (!hh || !fin(hh.x, 0, MAPW) || !fin(hh.y, 0, MAPH) || !nul(hh.tx) || !nul(hh.ty) ||
        !Number.isInteger(hh.lv) || !fin(hh.lv, 1, HERO_MAXLV) || !fin(hh.xp, 0, 1e7) ||
        !fin(hh.cd, -10, 100) || !fin(hh.skillCd, 0, 1000) || !fin(hh.think, -10, 100) ||
        (hh.mode !== "auto" && hh.mode !== "manual")) return false;
      const hk = HEROES[o.hk] ? o.hk : "pedang";
      const mxHp = HEROES[hk].hp;
      const hero = { x: hh.x, y: hh.y, tx: hh.tx, ty: hh.ty, lv: hh.lv, xp: hh.xp, cd: hh.cd,
        skillCd: hh.skillCd, think: hh.think, mode: hh.mode, kind: hk, hp: fin(hh.hp, 0,
        mxHp) ? hh.hp : mxHp, down: fin(hh.down, 0, H_DOWN) ? hh.down : 0 };
      let ally = null;
      if (o.ally != null) { const aa = o.ally;
      if (!aa || !fin(aa.x, 0, MAPW) || !fin(aa.y, 0, MAPH) || !nul(aa.tx) || !nul(aa.ty) ||
        !Number.isInteger(aa.lv) || !fin(aa.lv, 1, HERO_MAXLV) || !fin(aa.xp, 0, 1e7) ||
        !fin(aa.cd, -10, 100) || !fin(aa.skillCd, 0, 1000)) return false;
      ally = { x: aa.x, y: aa.y, tx: aa.tx, ty: aa.ty, lv: aa.lv, xp: aa.xp, cd: aa.cd,
        skillCd: aa.skillCd, think: 0.4, sw: 0, sd: 1, sp: 0, tick: 0, ang: null, tauntCd: 0,
        hp: fin(aa.hp, 0, A_HP) ? aa.hp : A_HP, down: fin(aa.down, 0, A_DOWN) ? aa.down : 0,
        amarah: fin(aa.amarah, 0, AMARAH_MAX) ? aa.amarah : 0,
        amarahT: fin(aa.amarahT, 0, AMARAH_T) ? aa.amarahT : 0 };
      }
      this.allyOn = !!ally; this.heroKind = hk;
      Object.assign(this, { ally, hero, bonus: b, gold: o.gold, lives: o.lives, wave: o.wave,
        status: o.status, time: o.time,
        nid: o.nid, kills: o.kills, splits: o.splits, countdown: o.countdown,
        towers, enemies, queue, fx: [], awarded: false });
      this.twRebuild(); this.threatUpdate();
      return true;
    } catch (e) { return false; }
  }
  step(dt) {
    if (this.hitstop > 0) { this.hitstop = Math.max(0, this.hitstop - dt); return; }
    if (this.over()) return;
    this.time += dt;
    { let k = 0;
    for (const f of this.fx) { f.t -= dt;
    if (f.t > 0) this.fx[k++] = f;
    else if (f.k === "spark" && this.fxPool.length < 64) this.fxPool.push(f);
    } this.fx.length = k;
    }
    while (this.queue.length && this.queue[0].t <= this.time) this.spawn(this.queue.shift());
    for (const e of this.enemies) {
      const eb = ENEMIES[e.type];
      if (this.opt.enemyAI === false) { e.d += eb.speed * (eb.enrage &&
        e.hp < e.max * 0.5 ? eb.enrage : 1) * dt;
      const p = posAt(e.d);
      e.x = p[0];
      e.y = p[1];
      continue;
      }
      e.flash = Math.max(0, (e.flash || 0) - dt); e.frz = Math.max(0, (e.frz || 0) - dt);
      if (eb.fly) { e.d += eb.speed * FLY_K * (e.frz > 0 ? 0 : 1) * dt;
      const q = flyPos(e.d);
      e.x = q[0];
      e.y = q[1];
      continue;
      }
      if (e.burnT > 0) { e.burnT = Math.max(0, e.burnT - dt);
      const burnBefore = e.hp;
      const burnDmg = (e.burnDps || 0) * dt;
      e.hp -= burnDmg;
      if (burnBefore > 0 && e.hp <= 0) { e.by = 1; e.burnT = 0; e.burnDps = 0; }
      if (burnBefore > 0) this.heroHeal(Math.min(burnDmg, burnBefore) *
        (this.opt.H_LS != null ? this.opt.H_LS : H_LS));
      e.emberT = (e.emberT || 0) - dt;
      if (e.emberT <= 0 && e.hp > 0) { e.emberT = 0.25;
      this.fxSpark(e.x + Math.sin(this.time * 17 + e.id) * 5,
        e.y - 8 + Math.cos(this.time * 13 + e.id) * 4, 0.3);
      } }
      e.boost = Math.max(0, (e.boost || 0) - dt);
      e.boostCd = Math.max(0, (e.boostCd || 0) - dt);
      e.hold = Math.max(0, (e.hold || 0) - dt);
      if (e.boost <= 0 && e.hold <= 0 && e.boostCd <= 0 && eb.kind === "slime" &&
        this.threatAt(e.d) >= HOT_DPS) { e.boost = BOOST_T;
      e.boostCd = BOOST_T + BOOST_CD;
      }
      const mul = e.hold > 0 ? TAUNT_SLOW : e.boost > 0 ? SLIME_BOOST : 1;
      const dd = e.frz > 0 ? 0 : eb.speed * (eb.enrage &&
        e.hp < e.max * 0.5 ? eb.enrage : 1) * mul * dt;
      e.d += dd;
      e.danger = (e.danger || 0) + this.threatAt(e.d) * dt;
      const p = posAt(e.d);
      e.x = p[0];
      e.y = p[1];
    }
    for (const e of this.enemies) if (e.d >= PATH_LEN) {
    if (e.free) { e.hp = -1e9; e.leaked = true; continue; }
    this.lives -= ENEMIES[e.type].leak;
    e.hp = -1e9;
    e.leaked = true;
    }
    for (const t of this.towers) {
      t.cd -= dt; if (t.cd > 0) continue;
      const s = levelStats(t.type, t.lv, this.bonus); let best = null, bv = -1;
      for (const e of this.enemies) { if (e.hp <= 0) continue;
      if ((e.x - t.x) * (e.x - t.x) + (e.y - t.y) * (e.y - t.y) > s.range * s.range) continue;
      const v = TOWERS[t.type].mode === "strong" ? e.hp : e.d;
      if (v > bv) { bv = v;
      best = e;
      } }
      if (!best) { t.cd = 0; continue; }
      t.cd = s.cd; t.ang = Math.atan2(best.y - t.y, best.x - t.x);
        const col = TOWERS[t.type].col;
      if (s.aura) { this.fx.push({ k: "cone", x: t.x, y: t.y, a: t.ang, r: s.range, t: 0.1,
        T: 0.1, col });
      for (const e of this.enemies) if (e.hp > 0 &&
        (e.x - t.x) * (e.x - t.x) + (e.y - t.y) * (e.y - t.y) <= s.range * s.range) this.hit(e,
        s.dmg, s.pierce);
      }
      else if (s.splash) { if (s.pierce) this.fx.push({ k: "line", x1: t.x, y1: t.y,
        x2: best.x, y2: best.y, t: 0.15, T: 0.15, col });
      this.fx.push({ k: "ring", x: best.x, y: best.y, r: s.splash, t: 0.25, T: 0.25, col });
      for (const e of this.enemies) if (e.hp > 0 &&
        (e.x - best.x) * (e.x - best.x) +
        (e.y - best.y) * (e.y - best.y) <= s.splash * s.splash) this.hit(e,
        s.dmg, s.pierce);
      }
      else if (s.chain) {
        const set = new Set([best]); let last = best;
        for (let i = 1;
        i < s.chain;
        i++) { let nx = null, nd = Infinity;
        for (const e of this.enemies) { if (e.hp <= 0 || set.has(e)) continue;
        const dx = e.x - last.x, dy = e.y - last.y, dd = dx * dx + dy * dy;
        if (dd <= s.chainR * s.chainR && dd < nd) { nd = dd;
        nx = e;
        } } if (!nx) break;
        set.add(nx);
        last = nx;
        }
        let px = t.x, py = t.y;
        let ci = 0;
        for (const e of set) { this.hit(e, s.dmg * Math.pow(0.85, ci));
        this.fx.push({ k: "line", x1: px, y1: py, x2: e.x, y2: e.y, t: 0.12, T: 0.12, col });
        px = e.x;
        py = e.y;
        ci++;
        }
      } else { this.hit(best, s.dmg, s.pierce);
      this.fx.push({ k: "line", x1: t.x, y1: t.y, x2: best.x, y2: best.y,
        t: s.pierce > 0.5 ? 0.2 : 0.1, T: s.pierce > 0.5 ? 0.2 : 0.1, col,
        w: s.pierce > 0.5 ? 4 : 0 });
      }
    }
    this.heroStep(dt); if (this.ally) this.allyStep(dt);
    const oldEnemies = this.enemies;
    const next = this._nextBuf || (this._nextBuf = []);
    this._nextBuf = oldEnemies;
    next.length = 0;
    const born = this._bornBuf || (this._bornBuf = []);
    born.length = 0;
    for (const e of oldEnemies) {
      if (e.hp > 0) { next.push(e); continue; }
      const b = ENEMIES[e.type];
      if (e.leaked) {
        if (b.split) {
          this.splits++;
          this.fx.push({ k: "text", x: e.x, y: e.y - 12, t: 0.5, T: 0.5, txt: "PECAH!" });
          b.split.forEach((ct, i) => { const cb = ENEMIES[ct], hp = Math.round(cb.hp * e.hpm),
            d = Math.min(PATH_LEN, Math.max(0,
              e.d + (i - (b.split.length - 1) / 2) * 7)), p = posAt(d);
          (this._bornBuf || (this._bornBuf = [])).push({ id: this.nid++, type: ct, hp, max: hp,
            hpm: e.hpm, d, x: p[0], y: p[1],
            armor: cb.armor, free: true });
          });
        }
        continue;
      }
      this.gold += b.reward;
      this.kills++;
      if (e.by === 1) this.heroKills++;
      this.heroXp(b.reward);
      if (b.split) {
        this.splits++;
        this.fx.push({ k: "text", x: e.x, y: e.y - 12, t: 0.5, T: 0.5, txt: "PECAH!" });
        b.split.forEach((ct, i) => { const cb = ENEMIES[ct], hp = Math.round(cb.hp * e.hpm),
          d = Math.max(0, e.d + (i - (b.split.length - 1) / 2) * 7), p = posAt(d);
        (this._bornBuf || (this._bornBuf = [])).push({ id: this.nid++, type: ct, hp, max: hp,
          hpm: e.hpm, d, x: p[0], y: p[1],
          armor: cb.armor });
        });
      }
    }
    for (const b of born) next.push(b);
    this.enemies = next;
    if (this.lives <= 0) { this.lives = 0; this.status = "kalah"; return; }
    if (this.status === "berjalan" && !this.queue.length && !this.enemies.length) {
      this.gold += 10 + this.wave * 3 + this.bonus.wave;
      this.heroHeal(this.opt.H_WAVE_HEAL != null ? this.opt.H_WAVE_HEAL : H_WAVE_HEAL);
      this.allyHeal(A_HEAL);
      if (this.wave >= MAXW) this.status = "menang";
      else { this.status = "menunggu";
      this.countdown = 4;
      }
    }
  }
}

