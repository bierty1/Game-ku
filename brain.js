/* brain.js - Penjaga Gerbang v1.20.8: HeroBrain, Trainer, HeroEval, AutoTrain, kualitas rekaman, dan cadangan data.
   Tidak menyentuh DOM. Dimuat setelah sim.js dan sebelum tujuh berkas ui-* (mulai ui-core.js, lihat index.html). */
function mlpForward(m, x) {
  const H = m.hidden, A = m.outputs, h = new Array(H), out = new Array(A), act = m.activation === "relu" ? (v) => (v > 0 ? v : 0) : Math.tanh;
  for (let j = 0; j < H; j++) { let s = m.b1[j]; for (let i = 0; i < m.inputs; i++) s += x[i] * m.W1[i * H + j]; h[j] = act(s); }
  for (let k = 0; k < A; k++) { let s = m.b2[k]; for (let j = 0; j < H; j++) s += h[j] * m.W2[j * A + k]; out[k] = s; }
  return out;
}
const HeroBrain = {
  model: null,
  validate(m) {
    const arr = (a, n) => Array.isArray(a) && a.length === n && a.every((v) => typeof v === "number" && isFinite(v));
    if (!m || typeof m !== "object") return "Berkas bukan model.";
    if (m.inputs !== NOBS && m.inputs !== NOBS2) return `Jumlah input harus ${NOBS} (versi 1) atau ${NOBS2} (versi 2), berkas berisi ${m.inputs}.`;
    if (m.outputs !== NACT) return `Jumlah aksi harus ${NACT}, berkas berisi ${m.outputs}.`;
    if (!Number.isInteger(m.hidden) || m.hidden < 1 || m.hidden > 256) return "Ukuran hidden tidak valid (1-256).";
    if (m.activation !== "tanh" && m.activation !== "relu") return "Aktivasi harus tanh atau relu.";
    if (!arr(m.W1, m.inputs * m.hidden) || !arr(m.b1, m.hidden) || !arr(m.W2, m.hidden * NACT) || !arr(m.b2, NACT)) return "Ukuran bobot tidak cocok atau berisi angka tidak valid.";
    return "";
  },
  load(m) { const err = this.validate(m); if (err) return { ok: false, err }; this.model = m; return { ok: true, err: "" }; },
  clear() { this.model = null; },
  act(o) { const y = mlpForward(this.model, o); let bi = 0; for (let k = 1; k < y.length; k++) if (y[k] > y[bi]) bi = k; return bi; }
};
const REC_MAX = 6000, REC_MIN = 200;
const quantObs = (o) => o.map((v) => Math.max(0, Math.min(1000, Math.round(v * 1000))));
const dequantObs = (a) => a.map((v) => v / 1000);
function nearestAnchor(x, y) { let bi = 0, bd = 1e18; ANCHORS.forEach((a, i) => { const d = (a[0] - x) * (a[0] - x) + (a[1] - y) * (a[1] - y); if (d < bd) { bd = d; bi = i; } }); return bi; }
function validateRec(r) {
  if (!r || r.v !== 1 || !Array.isArray(r.s)) return null; const out = [];
  const oldAt = new Set(Array.isArray(r.o) ? r.o.filter((k) => Number.isInteger(k)) : []);
  for (const [si, s] of r.s.entries()) {
    const n = Array.isArray(s) ? s.length - 1 : 0;
    if ((n !== NOBS && n !== NOBS2) || !Number.isInteger(s[0]) || s[0] < 0 || s[0] >= NACT) return null;
    for (let i = 1; i <= n; i++) if (!Number.isInteger(s[i]) || s[i] < 0 || s[i] > 1000) return null;
    const row = [s[0]].concat(padObs(s.slice(1)));
    if (n === NOBS || oldAt.has(si)) row.old = true;
    out.push(row);
  }
  return out.slice(-REC_MAX);
}
const oldIdx = (rows) => { const o = []; rows.forEach((s, i) => { if (s.old === true) o.push(i); }); return o; };
function recPack(rows) { const o = oldIdx(rows), p = { v: 1, s: rows }; if (o.length) p.o = o; return p; }
function smoothLabels(Y, win) {
  if (!win || win < 3) return Y.slice(); const out = Y.slice(), h = (win - 1) >> 1;
  for (let i = 0; i < Y.length; i++) { if (Y[i] === 9) continue; const c = {}; let bm = -1, bc = 0; for (let k = Math.max(0, i - h); k <= Math.min(Y.length - 1, i + h); k++) { const v = Y[k]; if (v === 9) continue; c[v] = (c[v] || 0) + 1; if (c[v] > bc) { bc = c[v]; bm = v; } } if (bc >= 2) out[i] = bm; }
  return out;
}
class Trainer {
  constructor(samples, o) {
    o = o || {}; this.H = Math.max(4, Math.min(128, o.hidden | 0 || 32)); this.epochs = o.epochs || 60; const mix = o.mix == null ? 0 : o.mix; let sd = (o.seed || 7) | 0;
    this.wd = o.wd == null ? 0.001 : o.wd; this.noise = o.noise == null ? 0.03 : o.noise; this.smooth = o.smooth == null ? 0.1 : o.smooth; this.patience = o.patience || 12; this.es = o.early == null ? true : o.early; const filt = o.filter == null ? 3 : o.filter;
    this.rnd = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    this.gauss = () => Math.sqrt(-2 * Math.log(1 - this.rnd())) * Math.cos(2 * Math.PI * this.rnd());
    const shuf = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }; this.shuf = shuf;
    const n = samples.length, A = NACT, H = this.H, I = this.I = (n && samples[0].x && samples[0].x.length) || NOBS; this.X = samples.map((s) => s.x); this.Y = smoothLabels(samples.map((s) => s.y), filt); this.Yraw = samples.map((s) => s.y);
    const nTest = Math.max(1, Math.floor(n * 0.15));
    if (o.split === "acak") { const idx = shuf([...Array(n).keys()]); this.testIdx = idx.slice(0, nTest); this.trainIdx = idx.slice(nTest); }
    else { const all = [...Array(n).keys()]; this.testIdx = all.slice(n - nTest); this.trainIdx = all.slice(0, n - nTest); }
    const cnt = new Array(A).fill(0); this.trainIdx.forEach((i) => cnt[this.Y[i]]++); const cw = cnt.map((c) => (c ? Math.min(4, Math.sqrt(this.trainIdx.length / (c * A))) : 0));
    this.items = []; for (const i of this.trainIdx) { this.items.push([i, this.Y[i], cw[this.Y[i]]]); if (mix > 0) { const ty = heroHeuristic(this.X[i]); this.items.push([i, ty, mix * (cw[ty] || 1)]); } }
    const sc1 = Math.sqrt(2 / (I + H)) * 1.7, sc2 = Math.sqrt(2 / (H + A)) * 1.7, init = o.init && o.init.inputs === I && o.init.hidden === H && o.init.activation === "tanh" && HeroBrain.validate(o.init) === "" ? o.init : null;
    this.W1 = Float64Array.from({ length: I * H }, (_, k) => (init ? init.W1[k] : (this.rnd() * 2 - 1) * sc1)); this.b1 = Float64Array.from({ length: H }, (_, k) => (init ? init.b1[k] : 0));
    this.W2 = Float64Array.from({ length: H * A }, (_, k) => (init ? init.W2[k] : (this.rnd() * 2 - 1) * sc2)); this.b2 = Float64Array.from({ length: A }, (_, k) => (init ? init.b2[k] : 0)); this.fromInit = !!init; this.lr = o.lr || (init ? 0.003 : 0.01);
    this.P = ["W1", "b1", "W2", "b2"]; this.M1 = {}; this.M2 = {}; this.G = {}; this.P.forEach((k) => { this.M1[k] = new Float64Array(this[k].length); this.M2[k] = new Float64Array(this[k].length); this.G[k] = new Float64Array(this[k].length); });
    this.epoch = 0; this.pos = 0; this.order = shuf([...Array(this.items.length).keys()]); this.done = this.items.length === 0; this.t = 0; this.lossSum = 0; this.nb = 0; this.loss = 0;
    this.h = new Float64Array(H); this.z = new Float64Array(A); this.dh = new Float64Array(H); this.xn = new Float64Array(I);
    this.useEs = this.es && this.testIdx.length >= 20; this.best = null; this.bestScore = -1; this.bestEpoch = 0; this.bad = 0;
  }
  forward(x) { const H = this.H, A = NACT, I = this.I, h = this.h, z = this.z; for (let j = 0; j < H; j++) { let s = this.b1[j]; for (let i = 0; i < I; i++) s += x[i] * this.W1[i * H + j]; h[j] = Math.tanh(s); } for (let k = 0; k < A; k++) { let s = this.b2[k]; for (let j = 0; j < H; j++) s += h[j] * this.W2[j * A + k]; z[k] = s; } return z; }
  batch(ids) {
    const H = this.H, A = NACT, I = this.I, G = this.G, e = this.smooth; this.P.forEach((k) => G[k].fill(0)); let loss = 0;
    for (const id of ids) {
      const [si, y, w] = this.items[id]; let x = this.X[si];
      if (this.noise > 0) { const xn = this.xn; for (let i = 0; i < I; i++) { const v = x[i] + this.noise * this.gauss(); xn[i] = v < 0 ? 0 : v > 1 ? 1 : v; } x = xn; }
      const z = this.forward(x), h = this.h, dh = this.dh; dh.fill(0);
      let mx = -1e9; for (let k = 0; k < A; k++) if (z[k] > mx) mx = z[k]; let sm = 0; const p = []; for (let k = 0; k < A; k++) { p[k] = Math.exp(z[k] - mx); sm += p[k]; } for (let k = 0; k < A; k++) p[k] /= sm;
      for (let k = 0; k < A; k++) loss += -((1 - e) * (k === y ? 1 : 0) + e / A) * Math.log(p[k] + 1e-9) * w;
      for (let k = 0; k < A; k++) { const dz = (p[k] - ((1 - e) * (k === y ? 1 : 0) + e / A)) * w; G.b2[k] += dz; for (let j = 0; j < H; j++) { G.W2[j * A + k] += h[j] * dz; dh[j] += this.W2[j * A + k] * dz; } }
      for (let j = 0; j < H; j++) { const d = dh[j] * (1 - h[j] * h[j]); G.b1[j] += d; for (let i = 0; i < I; i++) G.W1[i * H + j] += x[i] * d; }
    }
    this.t++; const b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, this.t), c2 = 1 - Math.pow(b2, this.t), n = ids.length;
    this.P.forEach((k) => { const W = this[k], g = G[k], m1 = this.M1[k], m2 = this.M2[k], dec = (k === "W1" || k === "W2") ? 1 - this.lr * this.wd : 1; for (let q = 0; q < W.length; q++) { const gg = g[q] / n; m1[q] = b1 * m1[q] + (1 - b1) * gg; m2[q] = b2 * m2[q] + (1 - b2) * gg * gg; W[q] = W[q] * dec - this.lr * (m1[q] / c1) / (Math.sqrt(m2[q] / c2) + 1e-8); } });
    return loss / n;
  }
  pred(x) { const z = this.forward(x); let bi = 0; for (let k = 1; k < NACT; k++) if (z[k] > z[bi]) bi = k; return bi; }
  acc(ids) { if (!ids.length) return 0; let ok = 0; for (const i of ids) if (this.pred(this.X[i]) === this.Yraw[i]) ok++; return ok / ids.length; }
  balanced(ids) { const ok = new Array(NACT).fill(0), tot = new Array(NACT).fill(0); for (const i of ids) { const y = this.Yraw[i]; tot[y]++; if (this.pred(this.X[i]) === y) ok[y]++; } let s = 0, n = 0; for (let k = 0; k < NACT; k++) if (tot[k]) { s += ok[k] / tot[k]; n++; } return n ? s / n : 0; }
  snap() { return { W1: this.W1.slice(), b1: this.b1.slice(), W2: this.W2.slice(), b2: this.b2.slice() }; }
  step(ms) {
    const t0 = Date.now();
    while (!this.done && (Date.now() - t0 < ms || ms >= 1e8)) {
      const ids = this.order.slice(this.pos, this.pos + 64); this.pos += 64; this.lossSum += this.batch(ids); this.nb++;
      if (this.pos >= this.order.length) {
        this.epoch++; this.loss = this.lossSum / this.nb; this.lossSum = 0; this.nb = 0; this.pos = 0; this.order = this.shuf(this.order);
        if (this.useEs) { const sc = this.balanced(this.testIdx) + 0.25 * this.acc(this.testIdx); if (sc > this.bestScore + 1e-4) { this.bestScore = sc; this.best = this.snap(); this.bestEpoch = this.epoch; this.bad = 0; } else if (++this.bad >= this.patience) this.done = true; }
        if (this.epoch >= this.epochs) this.done = true;
        if (this.done && this.best) { this.W1 = this.best.W1; this.b1 = this.best.b1; this.W2 = this.best.W2; this.b2 = this.best.b2; }
      }
    }
    return { done: this.done, epoch: this.epoch, epochs: this.epochs, loss: this.loss };
  }
  model() {
    const r5 = (a) => Array.from(a, (v) => Math.round(v * 1e5) / 1e5), cnt = new Array(NACT).fill(0); this.testIdx.forEach((i) => cnt[this.Yraw[i]]++); let um = 0; for (let k = 1; k < NACT; k++) if (cnt[k] > cnt[um]) um = k;
    return { model: "Saraf-Hero (dilatih di HP)", inputs: this.I, hidden: this.H, outputs: NACT, activation: "tanh", W1: r5(this.W1), b1: r5(this.b1), W2: r5(this.W2), b2: r5(this.b2),
      metrics: { sampel: this.X.length, akurasi_latih: +this.acc(this.trainIdx).toFixed(4), akurasi_uji: +this.acc(this.testIdx).toFixed(4), akurasi_seimbang: +this.balanced(this.testIdx).toFixed(4), pembanding_umum: +(cnt[um] / Math.max(1, this.testIdx.length)).toFixed(4), aksi_umum: um, epoch: this.epoch, epoch_terbaik: this.bestEpoch, lanjutan_dari_model: this.fromInit, catatan: "Dilatih dari rekaman permainan manual; uji = blok waktu paling akhir; berhenti di epoch terbaik" } };
  }
}

const EVAL_HOLD = ["busur", "busur", "busur", "meriam", "tesla", "busur", "api", "meriam"];
const EVAL_SEQS = [["busur", "busur", "meriam", "busur", "tesla", "meriam", "busur", "tesla"], ["busur", "mesin", "busur", "api", "meriam", "busur", "roket", "tesla"]];
const argmaxAct = (m, o) => { const y = mlpForward(m, o); let bi = 0; for (let k = 1; k < y.length; k++) if (y[k] > y[bi]) bi = k; return bi; };
const evalScore = (r) => r.lives * 15 + r.heroKills;
class HeroEval {
  constructor(policies, o) {
    o = o || {}; this.waves = o.waves || 12; this.dt = o.dt || 1 / 20; this.seqs = o.seqs || EVAL_SEQS; this.names = Object.keys(policies); this.pol = policies;
    this.runs = []; for (const nm of this.names) for (let s = 0; s < this.seqs.length; s++) this.runs.push([nm, s]); this.res = {}; this.i = -1; this.sim = null; this.done = this.runs.length === 0; this.steps = 0;
    const pts = []; for (let d = 0; d <= PATH_LEN; d += 8) pts.push(posAt(d)); this.cells = [];
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) { if (PATH_CELLS.has(c + "," + r)) continue; const x = c * CELL + CELL / 2, y = r * CELL + CELL / 2; this.cells.push({ c, r, n: pts.filter((p) => { const dx = p[0] - x, dy = p[1] - y; return dx * dx + dy * dy <= 10000; }).length }); }
    this.cells.sort((a, b) => b.n - a.n || a.c - b.c || a.r - b.r); this.next();
  }
  next() { this.i++; if (this.i >= this.runs.length) { this.done = true; this.sim = null; return; } this.sim = new Sim({}); this.sim.policy = this.pol[this.runs[this.i][0]]; }
  bot(z) { const seq = this.seqs[this.runs[this.i][1]]; let g = 0; while (g++ < 20 && z.towers.length < seq.length) { const ty = seq[z.towers.length], sp = this.cells.find((x) => z.canBuild(x.c, x.r)); if (sp && z.gold >= z.cost(ty)) z.build(ty, sp.c, sp.r); else break; } }
  step(ms) {
    const t0 = Date.now();
    while (!this.done && (Date.now() - t0 < ms || ms >= 1e8)) {
      const z = this.sim;
      if (z.status === "menunggu") { if (z.wave >= this.waves) { this.finish(); continue; } this.bot(z); z.startWave(); }
      for (let k = 0; k < 40 && !z.over(); k++) { z.step(this.dt); this.steps++; if (z.status === "menunggu") break; }
      if (z.over()) this.finish();
    }
    const j = Math.max(0, Math.min(this.i, this.runs.length - 1));
    return { done: this.done, index: j, total: this.runs.length, name: this.runs.length ? this.runs[j][0] : "" };
  }
  finish() { const z = this.sim, nm = this.runs[this.i][0], r = this.res[nm] || (this.res[nm] = { lives: 0, wave: 0, kills: 0, heroKills: 0, runs: 0, over: 0 }); r.lives += z.lives; r.wave += z.wave; r.kills += z.kills; r.heroKills += z.heroKills; r.runs++; if (z.over()) r.over++; this.next(); }
  verdict(name) {
    const b = this.res[name], r = this.res.aturan, d = this.res.diam; if (!b || !r || !d) return { ok: false, why: "Uji belum lengkap." };
    if (b.lives < d.lives) return { ok: false, why: `hero dengan otak ini kalah dari hero diam (nyawa ${b.lives} vs ${d.lives})` };
    if (evalScore(b) < 0.8 * evalScore(r)) return { ok: false, why: `skor uji main ${evalScore(b)} di bawah 80% aturan bawaan (${evalScore(r)})` };
    return { ok: true, why: "" };
  }
}
class AutoTrain {
  static defaults(brain) {
    const c = [["h16 campur 30% (a)", { hidden: 16, mix: 0.3, seed: 1 }], ["h16 campur 30% (b)", { hidden: 16, mix: 0.3, seed: 2 }], ["h32 campur 30%", { hidden: 32, mix: 0.3, seed: 1 }], ["h16 murni gaya Anda", { hidden: 16, mix: 0, seed: 1 }]];
    if (brain && HeroBrain.validate(brain) === "") c.push(["lanjut dari otak aktif", { hidden: brain.hidden, mix: 0.3, seed: 1, init: brain, epochs: 30 }]); return c;
  }
  constructor(samples, o) { o = o || {}; this.samples = samples; this.cands = o.cands || AutoTrain.defaults(o.brain); this.waves = o.waves || 12; this.k = 0; this.tr = null; this.models = []; this.phase = "latih"; this.ev = null; this.done = this.cands.length === 0 || samples.length === 0; this.out = null; this.t0 = Date.now(); }
  step(ms) {
    const t0 = Date.now();
    while (!this.done && (Date.now() - t0 < ms || ms >= 1e8)) {
      if (this.phase === "latih") {
        if (!this.tr) this.tr = new Trainer(this.samples, this.cands[this.k][1]);
        this.tr.step(Math.max(5, ms - (Date.now() - t0)));
        if (this.tr.done) { this.models.push({ name: this.cands[this.k][0], model: this.tr.model() }); this.tr = null; this.k++; if (this.k >= this.cands.length) { this.phase = "uji"; const pol = { aturan: heroHeuristic, diam: () => 0 }; this.models.forEach((m, i) => (pol["m" + i] = (o) => argmaxAct(m.model, o))); this.ev = new HeroEval(pol, { waves: this.waves }); } }
      } else if (this.phase === "uji") { this.ev.step(Math.max(5, ms - (Date.now() - t0))); if (this.ev.done) this.pick(); }
      else { this.ev2.step(Math.max(5, ms - (Date.now() - t0))); if (this.ev2.done) this.finalize(); }
    }
    return this.progress();
  }
  progress() {
    if (this.done) return { done: true, phase: "selesai", text: "Selesai." };
    if (this.phase === "latih") return { done: false, phase: "latih", text: `Melatih kandidat ${Math.min(this.k + 1, this.cands.length)}/${this.cands.length} (${this.cands[Math.min(this.k, this.cands.length - 1)][0]})${this.tr ? `, epoch ${this.tr.epoch}` : ""}` };
    if (this.phase === "tahan") return { done: false, phase: "tahan", text: "Verifikasi akhir pada susunan menara yang belum dipakai memilih..." };
    const p = this.ev ? this.ev.i : 0; return { done: false, phase: "uji", text: `Menguji di simulasi (${Math.min(p + 1, this.ev.runs.length)}/${this.ev.runs.length})` };
  }
  pick() {
    const ev = this.ev, table = this.models.map((m, i) => ({ name: m.name, model: m.model, res: ev.res["m" + i], score: evalScore(ev.res["m" + i]) })); table.sort((a, b) => b.score - a.score);
    this.table = table; this.rule = ev.res.aturan; this.idle = ev.res.diam; const best = table[0].model;
    this.phase = "tahan"; this.ev2 = new HeroEval({ otak: (o) => argmaxAct(best, o), aturan: heroHeuristic, diam: () => 0 }, { waves: this.waves, seqs: [EVAL_HOLD] });
  }
  finalize() { const v = this.ev2.verdict("otak"); this.out = { best: this.table[0], table: this.table, rule: this.rule, idle: this.idle, hold: { otak: this.ev2.res.otak, aturan: this.ev2.res.aturan, diam: this.ev2.res.diam }, verdict: v, waves: this.waves, seqs: this.ev.seqs.length }; this.done = true; }
}
function recQuality(S) {
  const n = S.length, c = new Array(NACT).fill(0); S.forEach((s) => c[s[0]]++);
  const mv = c.slice(1, 9).reduce((a, b) => a + b, 0); let top1 = 0, top2 = 0, ready = 0, dense = 0; const waves = new Set();
  for (const s of S) {
    const x = s.slice(1); waves.add(Math.round(x[20] * MAXW / 1000));
    if (s[0] >= 1 && s[0] <= 8) { const d = x.slice(0, 8).map((v, i) => [v + 0.5 * x[8 + i], i]).sort((a, b) => b[0] - a[0]); if (d[0][1] === s[0] - 1) top1++; if (d[0][1] === s[0] - 1 || d[1][1] === s[0] - 1) top2++; }
    if (x[18] > 500) { ready++; if (Math.max(...x.slice(0, 8)) >= 500 && s[0] !== 9) dense++; }
  }
  const share0 = n ? c[0] / n : 0, cons = mv >= 30 ? top1 / mv : 0, cons2 = mv >= 30 ? top2 / mv : 0, missed = ready ? dense / ready : 0, nw = waves.size;
  const parts = { jumlah: 30 * Math.min(1, n / 3000), hentakan: 25 * Math.min(1, c[9] / 150), konsisten: 20 * Math.min(1, cons / 0.6), seimbang: 10 * (1 - Math.max(0, Math.min(1, (share0 - 0.5) / 0.4))), cakupan: 15 * Math.min(1, nw / 15) };
  const score = Math.round(Object.values(parts).reduce((a, b) => a + b, 0)), tips = [];
  if (n < 200) tips.push(`Tambah rekaman: baru ${n}, minimal 200 untuk bisa melatih.`); else if (n < 3000) tips.push(`Tambah rekaman: ${n} dari target 3000.`);
  if (c[9] < 150) tips.push(`Hentakan baru ${c[9]} contoh, target 150. Pakai Hentakan tiap kali musuh bergerombol.`);
  if (mv >= 30 && cons < 0.5) tips.push(`Tujuan gerak hanya ${Math.round(cons * 100)}% di titik terpadat. Pilih satu aturan dan ulangi terus.`);
  if (share0 > 0.7) tips.push(`${Math.round(share0 * 100)}% sampel 'diam'. Gerakkan hero lebih aktif ke titik yang ramai.`);
  if (ready >= 50 && missed > 0.5) tips.push(`Hentakan terlewat di ${Math.round(missed * 100)}% saat siap dan musuh padat.`);
  if (nw < 15) tips.push(`Gelombang tercakup ${nw} dari ${MAXW}. Rekam dari gelombang awal sampai akhir.`);
  return { n, counts: c, move: mv, share0, top1: cons, top2: cons2, missed, waves: nw, parts, score, level: score >= 75 ? "Baik" : score >= 50 ? "Cukup" : "Belum layak", tips };
}
const BACKUP_APP = "penjaga-gerbang", BACKUP_MAX = 8000000;
function cleanMeta(m) {
  const z = { crystals: 0, earned: 0, games: 0, levels: {} }, f = (x) => (typeof x === "number" && isFinite(x) && x >= 0 ? Math.floor(Math.min(x, 1e9)) : 0);
  if (m && typeof m === "object") { z.crystals = f(m.crystals); z.earned = f(m.earned); z.games = f(m.games); for (const d of META) z.levels[d.id] = Math.min(d.costs.length, f(m.levels && m.levels[d.id])); }
  return z;
}
function makeBackup(s) {
  return { app: BACKUP_APP, v: 1, ver: GAME_VERSION, t: s.t || "", meta: s.meta, brain: s.brain || null, rec: s.rec && s.rec.length ? s.rec : null, recOld: s.rec && s.rec.length && oldIdx(s.rec).length ? oldIdx(s.rec) : undefined, heroUse: s.heroUse === "otak" ? "otak" : "aturan" };
}
function parseBackup(text) {
  if (typeof text !== "string" || !text.trim()) return { ok: false, err: "Berkas kosong." };
  if (text.length > BACKUP_MAX) return { ok: false, err: "Berkas terlalu besar (maks 8 MB)." };
  let j; try { j = JSON.parse(text); } catch (e) { return { ok: false, err: "Bukan JSON yang valid." }; }
  if (!j || typeof j !== "object" || Array.isArray(j)) return { ok: false, err: "Isi berkas bukan cadangan Penjaga Gerbang." };
  if (j.app === undefined && j.v === 1 && Array.isArray(j.s)) {
    const r = validateRec(j); if (!r) return { ok: false, err: "Rekaman rusak: ada baris yang tidak sesuai format." };
    if (!r.length) return { ok: false, err: "Rekaman kosong." };
    return { ok: true, kind: "rekaman", rec: r, meta: null, brain: null, warn: [] };
  }
  if (j.app === undefined && j.inputs !== undefined && j.hidden !== undefined) {
    const e = HeroBrain.validate(j); if (e) return { ok: false, err: e };
    return { ok: true, kind: "otak", brain: j, meta: null, rec: null, warn: [] };
  }
  if (j.app !== BACKUP_APP) return { ok: false, err: "Bukan berkas cadangan Penjaga Gerbang." };
  if (j.v !== 1) return { ok: false, err: "Versi cadangan tidak dikenal." };
  const out = { ok: true, kind: "cadangan", meta: null, brain: null, rec: null, heroUse: j.heroUse === "otak" ? "otak" : "aturan", warn: [] };
  if (j.meta !== undefined && j.meta !== null) { if (typeof j.meta !== "object") return { ok: false, err: "Bagian kristal rusak." }; out.meta = cleanMeta(j.meta); }
  if (j.brain) { const e = HeroBrain.validate(j.brain); if (e) out.warn.push("Otak dilewati: " + e); else out.brain = j.brain; }
  if (j.rec) { const r = validateRec({ v: 1, s: j.rec, o: j.recOld }); if (!r) out.warn.push("Rekaman dilewati: data rusak."); else if (r.length) out.rec = r; }
  if (!out.meta && !out.brain && !out.rec) return { ok: false, err: "Cadangan tidak berisi data yang bisa dipakai." + (out.warn.length ? " " + out.warn.join(" ") : "") };
  return out;
}
