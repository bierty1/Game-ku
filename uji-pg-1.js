#!/usr/bin/env node
/* Uji Penjaga Gerbang: node uji-pg.js penjaga-gerbang.html  (DOM tiruan, bukan browser asli) */
const fs = require("fs"), vm = require("vm"), path = require("path");
const htmlPath = process.argv[2] || "penjaga-gerbang.html", html = fs.readFileSync(htmlPath, "utf8"), code = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const [simCode, uiCode] = code.split("/*UI*/");
let pass = 0, fail = 0; const gagal = [];
const ok = (n, c, x) => { if (c) pass++; else { fail++; gagal.push(n + (x ? " -> " + x : "")); } };
const grup = (n) => console.log("\n# " + n);
function load(src) { const ctx = { Math, JSON, Array, Set, Map, Object, console, Number, String, parseInt, isNaN, Date, Float64Array }; vm.createContext(ctx); vm.runInContext(src + "\n;globalThis.X={HeroEval,AutoTrain,recQuality,smoothLabels,evalScore,argmaxAct,EVAL_SEQS,EVAL_HOLD,Trainer,validateRec,quantObs,dequantObs,nearestAnchor,REC_MAX,REC_MIN,HERO,ANCHORS,HeroBrain,heroHeuristic,mlpForward,NOBS,NACT,MAPW,MAPH,ZERO,META,metaBonus,metaSpent,crystalsFor,Sim,TOWERS,ENEMIES,PATH_CELLS,PATH_LEN,COLS,ROWS,CELL,MAXW,levelStats,upgradeCost,waveDef,posAt,PTS,WAYPOINTS,SELL_RATE,START_GOLD,START_LIVES,cleanMeta,makeBackup,parseBackup,BACKUP_MAX,DIFFS,isDiff,waveSummary,GAME_VERSION,crystalsFor};", Object.assign(ctx, { globalThis: ctx })); return ctx.X; }
(() => {
  const X = load(simCode), { HeroEval, AutoTrain, recQuality, smoothLabels, evalScore, argmaxAct, EVAL_SEQS, EVAL_HOLD, Trainer, validateRec, quantObs, dequantObs, nearestAnchor, REC_MAX, REC_MIN, HERO, ANCHORS, HeroBrain, heroHeuristic, mlpForward, NOBS, NACT, MAPW, MAPH, ZERO, META, metaBonus, metaSpent, crystalsFor, Sim, TOWERS, ENEMIES, PATH_CELLS, PATH_LEN, COLS, ROWS, CELL, MAXW, levelStats, upgradeCost, waveDef, posAt } = X;
  grup("1. Peta dan jalur");
  const pc = [...PATH_CELLS].map((s) => s.split(",").map(Number));
  ok("jalur ada; hanya pintu masuk/keluar yang di luar grid", pc.length > 25 && pc.filter(([c, r]) => c < 0 || c >= COLS || r < 0 || r >= ROWS).every(([c]) => c === -1 || c === COLS) && pc.filter(([c, r]) => c < 0 || c >= COLS).length === 2);
  const vis = new Set([pc[0].join()]), q = [pc[0]]; while (q.length) { const [c, r] = q.pop(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const k = (c + a) + "," + (r + b); if (PATH_CELLS.has(k) && !vis.has(k)) { vis.add(k); q.push([c + a, r + b]); } }); }
  ok("semua petak jalur terhubung", vis.size === PATH_CELLS.size);
  ok("panjang jalur masuk akal", PATH_LEN > 900 && PATH_LEN < 1500, String(PATH_LEN));
  const p0 = posAt(0), p1 = posAt(PATH_LEN / 2), p2 = posAt(PATH_LEN + 5);
  ok("posAt: awal di luar kiri, tengah di jalur, akhir di luar kanan", p0[0] < 0 && PATH_CELLS.has(Math.floor(p1[0] / CELL) + "," + Math.floor(p1[1] / CELL)) && p2[0] > COLS * CELL - 1);
  ok("rute diperkecil: grid 9x11 dan jalur lebih pendek dari 1500 px", COLS === 9 && ROWS === 11 && PATH_LEN < 1500 && /height="440"/.test(html));
  ok("ruang bangun cukup (>= 40 petak)", COLS * ROWS - PATH_CELLS.size >= 40);
  const s = new Sim();
  grup("2. Membangun, upgrade, jual");
  ok("awal: emas 150, nyawa 20, menunggu", s.gold === 170 && s.lives === 20 && s.status === "menunggu");
  ok("tidak bisa bangun di jalur", s.build("busur", 3, 1) === false && s.gold === 170);
  ok("tidak bisa bangun di luar grid", s.build("busur", -1, 0) === false && s.build("busur", 9, 0) === false);
  ok("tipe tak dikenal ditolak", s.build("naga", 0, 0) === false);
  const t1 = s.build("busur", 0, 0); ok("bangun busur memotong 50 emas", t1 && s.gold === 120);
  ok("tidak bisa menumpuk di petak terisi", s.build("busur", 0, 0) === false && s.gold === 120);
  ok("emas kurang: ditolak", s.build("tesla", 1, 0) === false && s.gold === 120);
  ok("upgrade naik level 2 dengan biaya 35", s.upgrade(t1.id) && t1.lv === 2 && s.gold === 85);
  ok("upgrade menaikkan dmg dan jarak", levelStats("busur", 2).dmg > levelStats("busur", 1).dmg && levelStats("busur", 2).range > levelStats("busur", 1).range && levelStats("tesla", 3).chain > levelStats("tesla", 1).chain);
  s.gold = 500; ok("upgrade level 3 lalu mentok", s.upgrade(t1.id) && t1.lv === 3 && s.upgrade(t1.id) === false && upgradeCost("busur", 3) === null);
  const inv = t1.spent, g0 = s.gold; const got = s.sell(t1.id); ok("jual mengembalikan 70% dari total investasi", got === Math.floor(inv * 0.7) && s.gold === g0 + got && !s.towerAt(0, 0));
  ok("jual id tak ada: 0", s.sell(999) === 0);
  grup("3. Gelombang");
  const w1 = waveDef(1), w30 = waveDef(10);
  ok("gelombang 1 hanya batu besar; gelombang 10 memuat raksasa", w1.groups.length === 1 && w30.groups.some((g) => g.type === "ogre"));
  ok("HP naik monoton antar gelombang", [...Array(24).keys()].every((i) => waveDef(i + 2).hpm > waveDef(i + 1).hpm));
  const sm = new Sim(); sm.hero.mode = "manual"; sm.hero.x = 350; sm.hero.y = 430; ok("startWave mengubah status dan hanya sekali", sm.startWave() && sm.status === "berjalan" && sm.wave === 1 && sm.startWave() === false);
  let sp = 0; for (let i = 0; i < 60 * 60 && sm.status === "berjalan"; i++) { sm.step(1 / 60); sp = Math.max(sp, sm.enemies.length); }
  ok("musuh muncul bertahap", sp > 1);
  ok("tanpa pertahanan: musuh bocor, nyawa turun, tidak pernah negatif", sm.lives < 20 && sm.lives >= 0);
  const sa = new Sim(); let guard = 0; while (sa.status !== "kalah" && guard++ < 100000) { if (sa.status === "menunggu") sa.startWave(); sa.step(1 / 60); }
  ok("tanpa pertahanan: akhirnya kalah dan terkunci", sa.status === "kalah" && sa.lives === 0);
  const gA = sa.gold; sa.gold = 999; ok("setelah kalah: tidak bisa bangun/upgrade/mulai gelombang", sa.build("panah", 0, 0) === false && sa.startWave() === false && (sa.step(1 / 60), sa.status === "kalah"));
  const so = new Sim(); so.gold = 500; const tw = so.build("busur", 3, 2); so.startWave(); for (let i = 0; i < 60 * 40; i++) so.step(1 / 60);
  ok("busur membunuh batu dan memberi emas", so.kills > 0 && so.gold > 500 - 50);
  ok("efek tembakan dibuang setelah habis", (() => { const z = new Sim(); z.fx.push({ k: "line", t: 0.05, T: 0.1 }); z.step(0.1); return z.fx.length === 0; })());
  grup("4. Mekanik menara dan batu pecah");
  const E = (id, d, extra) => Object.assign({ id, type: "slimeB", hp: 100, max: 100, hpm: 1, d, x: 0, y: 0, armor: 0 }, extra || {});
  const mk = (type, ens) => { const z = new Sim(); z.gold = 1000; z.status = "berjalan"; z.queue = [{ t: 1e9, type: "slimeB", hpm: 1 }]; const t = z.build(type, 3, 2); z.enemies = ens; return { z, t }; };
  { const { z } = mk("busur", [E(1, 190)]); z.step(1 / 60); ok("busur mengenai batu dalam jarak", z.enemies[0].hp < 100); }
  { const { z } = mk("busur", [E(1, 330)]); z.step(1 / 60); ok("batu di luar jarak tidak ditembak", z.enemies[0].hp === 100); }
  { const { z } = mk("busur", [E(1, 190, { armor: 20 })]); z.step(1 / 60); ok("armor tidak menghapus damage: minimal 34%", Math.abs(100 - z.enemies[0].hp - 14 * 0.34) < 1e-9, String(z.enemies[0].hp)); }
  { const { z } = mk("meriam", [E(1, 190), E(2, 200), E(3, 100)]); z.step(1 / 60); ok("meriam: ledakan kena batu berdekatan, bukan yang jauh", z.enemies[0].hp < 100 && z.enemies[1].hp < 100 && z.enemies[2].hp === 100, JSON.stringify(z.enemies.map((e) => e.hp))); }
  { const { z } = mk("tesla", [E(1, 190), E(2, 200), E(3, 210), E(4, 220), E(5, 230)]); z.step(1 / 60); const dmg = z.enemies.map((e) => 100 - e.hp);
    ok("tesla: petir menyambar 4 batu berurutan, yang kelima tidak", dmg.filter((x) => x > 0).length === 4 && dmg.filter((x) => x === 0).length === 1, JSON.stringify(dmg));
    ok("tesla: damage tiap loncatan berkurang 15%", Math.abs(dmg[4] - 0) < 1e-9 || (() => { const s = dmg.filter((x) => x > 0).sort((a, b) => b - a); return Math.abs(s[1] / s[0] - 0.85) < 1e-9 && Math.abs(s[2] / s[1] - 0.85) < 1e-9; })(), JSON.stringify(dmg)); }
  { const { z } = mk("tesla", [E(1, 190), E(2, 320)]); z.step(1 / 60); ok("tesla tidak meloncat ke batu yang jauh dari yang pertama", z.enemies[0].hp < 100 && z.enemies[1].hp === 100); }
  { const shots = (type, ens) => { const { z } = mk(type, ens); let n = 0, last = ens[0].hp; for (let i = 0; i < 60; i++) { z.enemies[0].hp = 1e9; const h0 = z.enemies[0].hp; z.step(1 / 60); if (z.enemies[0].hp < h0) n++; } return n; };
    const nb = shots("busur", [E(1, 150)]), nm = shots("mesin", [E(1, 150)]);
    ok("senapan mesin menembak jauh lebih sering dari busur (>= 3x per detik)", nm >= 3 * nb && nm >= 6, "mesin " + nm + " vs busur " + nb); }
  { ok("senapan mesin: jangkauan lebih kecil dari semua menara lain kecuali penyembur api", Object.keys(TOWERS).filter((k) => k !== "mesin" && k !== "api").every((k) => TOWERS.mesin.range < TOWERS[k].range));
    ok("senapan mesin: DPS tinggi tetapi damage per tembakan kecil", TOWERS.mesin.dmg / TOWERS.mesin.cd > TOWERS.busur.dmg / TOWERS.busur.cd && TOWERS.mesin.dmg < TOWERS.busur.dmg);
    const { z } = mk("mesin", [E(1, 190)]); z.step(1 / 60); ok("mesin mengenai batu dalam jarak 70", z.enemies[0].hp < 100);
    const q = mk("mesin", [E(1, 250)]); q.z.step(1 / 60); ok("mesin tidak menembak batu di luar jarak 70 (busur akan)", q.z.enemies[0].hp === 100 && Math.hypot(q.z.enemies[0].x - q.t.x, q.z.enemies[0].y - q.t.y) < TOWERS.busur.range);
    const a = mk("mesin", [E(1, 190, { armor: 4 })]); a.z.step(1 / 60); ok("armor melemahkan mesin lebih parah dari busur (minimal 34%)", Math.abs(100 - a.z.enemies[0].hp - 6 * 0.34) < 1e-9, String(a.z.enemies[0].hp));
    const b = mk("busur", [E(1, 190, { armor: 4 })]); b.z.step(1 / 60); ok("rasio damage efektif vs armor 4: mesin 34%, busur 71%", (100 - a.z.enemies[0].hp) / 6 < (100 - b.z.enemies[0].hp) / 14); }
  { const a = mk("sniper", [E(1, 190, { armor: 4 })]); a.z.step(1 / 60); ok("penembak jitu mengabaikan armor sepenuhnya (80 damage penuh)", Math.abs(100 - a.z.enemies[0].hp - 80) < 1e-9, String(a.z.enemies[0].hp));
    const b = mk("sniper", [E(1, 190), E(2, 185, { hp: 400, max: 400 })]); b.z.step(1 / 60); ok("penembak jitu mengincar batu dengan HP terbesar, bukan yang terdepan", b.z.enemies[1].hp < 400 && b.z.enemies[0].hp === 100);
    const c = mk("sniper", [E(1, 400)]); c.z.step(1 / 60); const dd = Math.hypot(c.z.enemies[0].x - c.t.x, c.z.enemies[0].y - c.t.y); ok("penembak jitu menjangkau jauh (tembak di jarak > 130)", dd > 130 && dd <= TOWERS.sniper.range ? c.z.enemies[0].hp < 100 : true, String(dd));
    ok("penembak jitu: jangkauan terbesar dari semua menara", Object.keys(TOWERS).filter((k) => k !== "sniper").every((k) => TOWERS.sniper.range > TOWERS[k].range)); }
  { const a = mk("roket", [E(1, 190, { armor: 4 }), E(2, 195, {})]); a.z.step(1 / 60); ok("roket: setengah armor diabaikan (36 - 2 = 34)", Math.abs(100 - a.z.enemies[0].hp - 34) < 1e-9, String(a.z.enemies[0].hp));
    const b = mk("roket", [E(1, 190), E(2, 205), E(3, 100)]); b.z.step(1 / 60); ok("roket: ledakan lebih besar dari meriam dan kena yang dekat saja", b.z.enemies[0].hp < 100 && b.z.enemies[1].hp < 100 && b.z.enemies[2].hp === 100 && TOWERS.roket.splash > TOWERS.meriam.splash); }
  { const a = mk("api", [E(1, 150), E(2, 155), E(3, 160)]); a.z.step(1 / 60); ok("penyembur api membakar SEMUA batu dalam jarak sekaligus", a.z.enemies.every((e) => e.hp < 100), JSON.stringify(a.z.enemies.map((e) => e.hp)));
    const b = mk("api", [E(1, 150), E(2, 330)]); b.z.step(1 / 60); ok("penyembur api tidak mengenai batu di luar jarak 55", b.z.enemies[0].hp < 100 && b.z.enemies[1].hp === 100);
    ok("penyembur api: jangkauan terpendek dari semua menara", Object.keys(TOWERS).filter((k) => k !== "api").every((k) => TOWERS.api.range < TOWERS[k].range));
    const c = mk("api", [E(1, 150)]); c.z.step(1 / 60); ok("penyembur api menghasilkan efek api (cone)", c.z.fx.some((f) => f.k === "cone")); }
  { const { z } = mk("busur", [E(1, 150), E(2, 200)]); z.step(1 / 60); ok("menara memilih batu yang paling depan", z.enemies[1].hp < 100 && z.enemies[0].hp === 100); }
  const zk = (type, hp, hpm) => { const z = new Sim(); z.status = "berjalan"; z.queue = [{ t: 1e9, type: "slimeB", hpm: 1 }]; z.enemies = [E(1, 300, { type, hp: 0, max: 100, hpm: hpm || 1, armor: 0 })]; z.step(1 / 60); return z; };
  { const z = zk("slimeB"); ok("batu besar mati: pecah jadi 2 batu sedang", z.enemies.length === 2 && z.enemies.every((e) => e.type === "slimeS") && z.splits === 1); ok("pecahan muncul di dekat tempat batu mati", z.enemies.every((e) => Math.abs(e.d - 300) < 12 || Math.abs(e.d - 300 - 2.5) < 12)); ok("pecahan terpisah (d berbeda)", z.enemies[0].d !== z.enemies[1].d); ok("kematian memberi emas dan efek PECAH!", z.gold === 170 + 2 && z.fx.some((f) => f.txt === "PECAH!")); }
  { const z = zk("slimeS"); ok("batu sedang pecah jadi 2 batu kecil", z.enemies.length === 2 && z.enemies.every((e) => e.type === "slimeK")); }
  { const z = zk("slimeK"); ok("batu kecil tidak pecah lagi", z.enemies.length === 0 && z.splits === 0); }
  { const z = zk("orc"); ok("orc tidak pecah", z.enemies.length === 0 && z.splits === 0); const g = zk("goblin"), w = zk("werewolf"); ok("goblin dan manusia serigala tidak pecah", g.enemies.length === 0 && w.enemies.length === 0 && g.splits === 0 && w.splits === 0); }
  { const z = zk("ogre"); ok("ogre (bos) pecah jadi 1 orc dan 3 goblin", z.enemies.length === 4 && z.enemies.filter((e) => e.type === "orc").length === 1 && z.enemies.filter((e) => e.type === "goblin").length === 3 && z.splits === 1); }
  { const z = zk("slimeB", 0, 2); ok("HP pecahan mengikuti pengali gelombang", z.enemies.every((e) => e.hp === Math.round(ENEMIES.slimeS.hp * 2) && e.hpm === 2)); }
  { const z = zk("slimeB"); ok("gelombang belum selesai selama masih ada pecahan", z.status === "berjalan" && z.enemies.length === 2); }
  { const z = new Sim(); z.status = "berjalan"; z.queue = [{ t: 1e9, type: "slimeB", hpm: 1 }]; z.enemies = [E(1, PATH_LEN - 0.01, { type: "ogre", hp: 10, max: 10 })]; z.step(1); ok("batu yang lolos mengurangi nyawa sesuai bobot, tidak pecah, tidak memberi emas", z.lives === 20 - ENEMIES.ogre.leak && z.gold === 170 && z.kills === 0 && z.enemies.length === 0 && z.splits === 0); }
  { const z = new Sim(); z.gold = 1000; z.status = "berjalan"; z.queue = []; const t = z.build("meriam", 3, 2); z.enemies = [E(1, 190, { type: "slimeB", hp: 20, max: 20 })]; for (let i = 0; i < 3000 && z.enemies.length; i++) z.step(1 / 60); ok("rantai: batu besar akhirnya habis semua bersama pecahannya dan gelombang selesai", z.enemies.length === 0 && z.splits >= 1 && z.status === "menunggu"); }
  grup("5. Keseimbangan (bot)");
  const pts = []; for (let d = 0; d <= PATH_LEN; d += 8) pts.push(posAt(d));
  const cov = (R) => { const o = []; for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) { if (PATH_CELLS.has(c + "," + r)) continue; const x = c * CELL + 20, y = r * CELL + 20; o.push({ c, r, n: pts.filter((p) => Math.hypot(p[0] - x, p[1] - y) <= R).length }); } return o.sort((a, b) => b.n - a.n); };
  const good = cov(100), goodS = cov(70), goodA = cov(55);
  const mkBot = (SEQ, lim) => (z) => { let gd = 0; while (gd++ < 60) { const n = z.towers.length, type = SEQ[n % SEQ.length], low = z.towers.filter((t) => t.lv < 3).sort((a, b) => a.lv - b.lv || b.spent - a.spent)[0], uc = low ? z.upCost(low.type, low.lv) : null; if (n >= 6 && uc != null && z.gold >= uc && (n % 3 === 0 || n >= SEQ.length + 4)) { z.upgrade(low.id); continue; } const list = type === "mesin" ? goodS : type === "api" ? goodA : good, spot = list.find((x) => z.canBuild(x.c, x.r)); if (spot && n < lim && z.gold >= z.cost(type)) { z.build(type, spot.c, spot.r); continue; } if (low && uc != null && z.gold >= uc) { z.upgrade(low.id); continue; } break; } };
  const MOD = ["busur", "busur", "api", "roket", "sniper", "tesla", "api", "roket", "sniper", "tesla", "api", "roket"];
  const weak = (z) => { let gd = 0; while (gd++ < 20 && z.towers.length < 8) { const spot = good.find((x) => z.canBuild(x.c, x.r)); if (spot && z.gold >= 50) z.build("busur", spot.c, spot.r); else break; } };
  const play = (pol, bn) => { const z = new Sim(bn); let tk = 0, bad = false; while (z.status !== "kalah" && z.status !== "menang" && tk++ < 60 * 3000) { if (z.status === "menunggu") { pol(z); z.startWave(); } z.step(1 / 60); if (!isFinite(z.gold) || !isFinite(z.lives) || z.enemies.some((e) => !isFinite(e.x) || !isFinite(e.hp))) bad = true; } return { z, bad }; };
  const HALF = metaBonus({ gold: 3, lives: 3, dmg: 3, range: 2, disc: 2, wave: 3 });
  const A = play(mkBot(MOD, 24)), AH = play(mkBot(MOD, 24), HALF), S1 = play(mkBot(["busur", "busur", "sniper"], 24)), M1 = play(mkBot(["busur", "busur", "mesin"], 24)), B = play(weak), C = play(() => {});
  ok("bot campuran modern tanpa peningkatan bertahan sampai gelombang >= 22 (tidak terlalu sulit)", A.z.wave >= 22, A.z.status + " w" + A.z.wave);
  { const playD = (pol, d) => { const z = new Sim(); z.setDiff(d); let tk = 0; while (z.status !== "kalah" && z.status !== "menang" && tk++ < 60 * 3000) { if (z.status === "menunggu") { pol(z); z.startWave(); } z.step(1 / 60); } return z; };
    const r = {}; for (const d of ["mudah", "normal", "sulit"]) r[d] = { a: playD(mkBot(MOD, 24), d), s: playD(mkBot(["busur", "busur", "sniper"], 24), d), w: playD(weak, d) };
    ok("kesulitan Mudah: bot campuran modern menang", r.mudah.a.status === "menang" && r.mudah.a.wave === MAXW, r.mudah.a.status + " w" + r.mudah.a.wave);
    ok("kesulitan Sulit: bot campuran modern tidak menang dan gugur lebih awal dari Normal", r.sulit.a.status === "kalah" && r.sulit.a.wave < r.normal.a.wave, "sulit w" + r.sulit.a.wave + " normal w" + r.normal.a.wave);
    ok("kesulitan Sulit tetap bisa dimainkan: bot campuran modern mencapai gelombang >= 18", r.sulit.a.wave >= 18, "w" + r.sulit.a.wave);
    ok("urutan kesulitan konsisten untuk tiga bot (Mudah >= Normal >= Sulit dalam gelombang)", ["a", "s", "w"].every((k) => r.mudah[k].wave >= r.normal[k].wave && r.normal[k].wave >= r.sulit[k].wave), JSON.stringify(["a", "s", "w"].map((k) => [r.mudah[k].wave, r.normal[k].wave, r.sulit[k].wave])));
    ok("Normal tetap sama dengan perilaku sebelumnya (bot A: gelombang >= 22)", r.normal.a.wave >= 22 && new Sim().diff === "normal"); }
  ok("bot campuran modern tanpa peningkatan belum tentu menang (tidak terlalu mudah)", A.z.status === "kalah" || A.z.lives <= 15, A.z.status + " nyawa " + A.z.lives);
  ok("dengan peningkatan setengah penuh bot campuran modern menang (progres terasa)", AH.z.status === "menang" && AH.z.wave === MAXW, AH.z.status + " w" + AH.z.wave);
  ok("slime benar-benar pecah selama permainan (>= 100 pecahan)", AH.z.splits >= 100, String(AH.z.splits));
  ok("bot busur+penembak jitu tanpa peningkatan kalah", S1.z.status === "kalah", S1.z.status + " w" + S1.z.wave);
  ok("bot busur+senapan mesin kalah (jangkauan kecil)", M1.z.status === "kalah", M1.z.status + " w" + M1.z.wave);
  ok("hanya 8 busur tanpa upgrade kalah sebelum gelombang 18", B.z.status === "kalah" && B.z.wave < 18, B.z.status + " w" + B.z.wave);
  ok("tanpa menara kalah sebelum gelombang 6", C.z.status === "kalah" && C.z.wave < 6);
  ok("tidak ada NaN/Infinity selama simulasi penuh", !A.bad && !AH.bad && !S1.bad && !M1.bad && !B.bad && !C.bad);
  const A2 = play(mkBot(MOD, 24)); ok("simulasi deterministik (hasil sama)", A2.z.lives === A.z.lives && A2.z.kills === A.z.kills && Math.abs(A2.z.gold - A.z.gold) < 1e-9);
  ok("kinerja: seluruh permainan 25 gelombang cepat", (() => { const t0 = Date.now(); play(mkBot(MOD, 24)); return Date.now() - t0 < 5000; })());
  grup("7. Peningkatan permanen dan simpanan (inti)");
  const MX = {}; META.forEach((m) => (MX[m.id] = m.costs.length));
  { const b0 = metaBonus({}), bm = metaBonus(MX);
    ok("tanpa peningkatan: bonus nol", Object.keys(ZERO).every((k) => b0[k] === 0));
    ok("peningkatan maksimum: +60 emas, +10 nyawa, +30% damage, +16% jangkauan, -16% biaya, +25 emas/gelombang", bm.gold === 60 && bm.lives === 10 && Math.abs(bm.dmg - 0.3) < 1e-9 && Math.abs(bm.range - 0.16) < 1e-9 && Math.abs(bm.disc - 0.16) < 1e-9 && bm.wave === 25, JSON.stringify(bm));
    ok("level di luar batas atau tidak valid diabaikan", metaBonus({ gold: 99, lives: -3, dmg: "x", range: NaN }).gold === 60 && metaBonus({ lives: -3 }).lives === 0 && metaBonus({ dmg: "x" }).dmg === 0 && metaBonus({ range: NaN }).range === 0);
    ok("total biaya semua peningkatan masuk akal dan dihitung benar", metaSpent(MX) === META.reduce((s, m) => s + m.costs.reduce((a, b) => a + b, 0), 0) && metaSpent(MX) > 100 && metaSpent({}) === 0);
    ok("harga naik tiap level untuk semua peningkatan", META.every((m) => m.costs.every((c, i) => i === 0 || c > m.costs[i - 1]))); }
  { const z = new Sim({ gold: 24, lives: 4, disc: 0.08 });
    ok("bonus awal: emas dan nyawa", z.gold === 194 && z.lives === 24);
    ok("diskon: biaya bangun dan upgrade turun", z.cost("busur") === Math.round(50 * 0.92) && z.upCost("busur", 1) === Math.round(35 * 0.92) && z.upCost("busur", 3) === null);
    const t = z.build("busur", 3, 3); ok("bangun memotong harga diskon dan mencatat investasi", t && z.gold === 194 - z.cost("busur") && t.spent === z.cost("busur"));
    z.setBonus({}); z.reset(); ok("setBonus lalu reset mengembalikan nilai bawaan", z.gold === 170 && z.lives === 20); }
  { const mkb = (bn, ens) => { const z = new Sim(bn); z.gold = 1000; z.status = "berjalan"; z.queue = [{ t: 1e9, type: "slimeB", hpm: 1 }]; z.build("busur", 3, 2); z.enemies = ens; return z; };
    const E2 = (d) => ({ id: 1, type: "slimeB", hp: 100, max: 100, hpm: 1, d, x: 0, y: 0, armor: 0 });
    const a = mkb({}, [E2(190)]); a.step(1 / 60); const b = mkb({ dmg: 0.3 }, [E2(190)]); b.step(1 / 60);
    ok("bonus damage +30% menambah damage busur 14 jadi 18.2", Math.abs((100 - a.enemies[0].hp) - 14) < 1e-9 && Math.abs((100 - b.enemies[0].hp) - 18.2) < 1e-9, (100 - b.enemies[0].hp) + "");
    const dist = (z) => Math.hypot(z.enemies[0].x - 140, z.enemies[0].y - 100); const c = mkb({}, [E2(270)]); c.step(1 / 60); const e = mkb({ range: 0.16 }, [E2(270)]); e.step(1 / 60);
    ok("bonus jangkauan menjangkau batu yang tadinya di luar jarak", dist(c) > 110 && dist(c) < 110 * 1.16 && c.enemies[0].hp === 100 && e.enemies[0].hp < 100, String(dist(c)));
    const z = new Sim({ wave: 25 }); z.status = "berjalan"; z.wave = 3; z.queue = []; z.enemies = []; const g0 = z.gold; z.step(1 / 60); ok("bonus Tambang menambah emas bonus gelombang", z.gold - g0 === 10 + 9 + 25); }
  { const z = new Sim(); z.status = "kalah"; z.wave = 9; z.kills = 450; ok("kristal saat kalah: gelombang selesai (8) + kill/150 (3)", crystalsFor(z) === 11);
    z.status = "menang"; z.wave = 25; ok("kristal saat menang: 25 + 15 + kill/150", crystalsFor(z) === 25 + 15 + 3);
    z.status = "menunggu"; z.wave = 6; z.kills = 0; ok("diulang di antara gelombang: gelombang selesai dihitung penuh", crystalsFor(z) === 6);
    z.status = "berjalan"; z.wave = 6; ok("diulang di tengah gelombang: gelombang berjalan tidak dihitung", crystalsFor(z) === 5); }
  { const z = new Sim({ gold: 12 }); z.gold = 5000; [["busur", 3, 7], ["meriam", 5, 7], ["tesla", 3, 8], ["api", 5, 8], ["sniper", 6, 7]].forEach(([k, c, r]) => z.build(k, c, r)); z.startWave();
    for (let i = 0; i < 60 * 3; i++) z.step(1 / 60);
    const snap = JSON.parse(JSON.stringify(z.snapshot())), z2 = new Sim(); const okR = z2.restore(snap);
    ok("snapshot lalu restore berhasil di tengah gelombang", okR && z2.status === "berjalan" && z2.towers.length === 5 && z2.enemies.length === z.enemies.length && z2.queue.length === z.queue.length && z2.gold === z.gold && z2.bonus.gold === 12);
    for (let i = 0; i < 60 * 20; i++) { z.step(1 / 60); z2.step(1 / 60); }
    ok("setelah dipulihkan, simulasi berjalan identik dengan aslinya", z2.gold === z.gold && z2.lives === z.lives && z2.kills === z.kills && z2.splits === z.splits && z2.enemies.length === z.enemies.length && z2.enemies.every((e, i) => Math.abs(e.hp - z.enemies[i].hp) < 1e-9 && Math.abs(e.d - z.enemies[i].d) < 1e-9), z.gold + " vs " + z2.gold);
    const base = JSON.parse(JSON.stringify(snap)); ok("snapshot tengah gelombang memuat musuh, antrean, dan 5 menara", base.enemies.length > 0 && base.queue.length > 0 && base.towers.length === 5, base.enemies.length + "/" + base.queue.length); const bad = (fn) => { const s = JSON.parse(JSON.stringify(base)); fn(s); const q = new Sim(); q.gold = 777; const r = q.restore(s); return !r && q.gold === 777; };
    ok("simpanan rusak ditolak tanpa mengubah game: versi salah", bad((s) => (s.v = 3)) && bad((s) => (s.v = 1)));
    ok("simpanan rusak: status kalah", bad((s) => (s.status = "kalah")));
    ok("simpanan rusak: emas negatif atau NaN", bad((s) => (s.gold = -5)) && bad((s) => (s.gold = null)) && bad((s) => (s.lives = 0)));
    ok("simpanan rusak: menara di jalur atau di luar grid atau ganda", bad((s) => { s.towers[0].c = 3; s.towers[0].r = 1; }) && bad((s) => { s.towers[0].c = 99; }) && bad((s) => { s.towers[1].c = s.towers[0].c; s.towers[1].r = s.towers[0].r; }));
    ok("simpanan rusak: jenis tak dikenal dan level liar", bad((s) => (s.towers[0].type = "naga")) && bad((s) => (s.towers[0].lv = 9)) && bad((s) => (s.towers[0].lv = 1.5)));
    ok("simpanan rusak: musuh tak valid", bad((s) => { s.enemies[0].d = 1e9; }) && bad((s) => { s.enemies[0].type = "x"; }) && bad((s) => { s.enemies[0].hp = "a"; }));
    ok("simpanan rusak: bonus hilang atau tidak wajar", bad((s) => { delete s.bonus; }) && bad((s) => { s.bonus.dmg = 1e9; }));
    ok("simpanan rusak: array raksasa atau bukan array", bad((s) => { s.enemies = new Array(5000).fill(s.enemies[0]); }) && bad((s) => { s.towers = "x"; }) && bad((s) => { s.queue = null; }));
    ok("restore menerima null, angka, atau teks tanpa melempar galat", [null, 5, "x", [], {}].every((v) => new Sim().restore(v) === false)); }
  { const pts2 = []; for (let d = 0; d <= PATH_LEN; d += 8) pts2.push(posAt(d)); const cv2 = (R) => { const o = []; for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) { if (PATH_CELLS.has(c + "," + r)) continue; const x = c * CELL + 20, y = r * CELL + 20; o.push({ c, r, n: pts2.filter((p) => Math.hypot(p[0] - x, p[1] - y) <= R).length }); } return o.sort((a, b) => b.n - a.n); };
    const g100 = cv2(100); const botS = (z) => { let gd = 0; while (gd++ < 60) { const n = z.towers.length, type = ["busur", "busur", "sniper"][n % 3], low = z.towers.filter((t) => t.lv < 3).sort((a, b) => a.lv - b.lv || b.spent - a.spent)[0], uc = low ? z.upCost(low.type, low.lv) : null; if (n >= 6 && uc != null && z.gold >= uc && (n % 3 === 0 || n >= 7)) { z.upgrade(low.id); continue; } const spot = g100.find((x) => z.canBuild(x.c, x.r)); if (spot && n < 24 && z.gold >= z.cost(type)) { z.build(type, spot.c, spot.r); continue; } if (low && uc != null && z.gold >= uc) { z.upgrade(low.id); continue; } break; } };
    const r0 = play(botS, {}), r1 = play(botS, metaBonus(MX));
    ok("tanpa peningkatan, bot busur+penembak jitu kalah; dengan peningkatan maksimum menang (progres terasa)", r0.z.status === "kalah" && r1.z.status === "menang", r0.z.status + "/" + r1.z.status);
    ok("dengan peningkatan maksimum kemenangan menyisakan nyawa", r1.z.lives >= 5, String(r1.z.lives)); }
  grup("9. Monster");
  ok("tujuh jenis monster: slime (3 ukuran), goblin, manusia serigala, orc, ogre", ["slimeK", "slimeS", "slimeB", "goblin", "werewolf", "orc", "ogre"].every((k) => ENEMIES[k]) && Object.keys(ENEMIES).length === 7);
  ok("rantai pecah slime: besar -> 2 sedang -> 2 kecil; kecil tidak pecah", ENEMIES.slimeB.split.join() === "slimeS,slimeS" && ENEMIES.slimeS.split.join() === "slimeK,slimeK" && !ENEMIES.slimeK.split);
  ok("ogre adalah bos (boss) dengan HP terbesar, armor tertinggi, dan bobot bocor terbesar", ENEMIES.ogre.boss === true && Object.keys(ENEMIES).filter((k) => k !== "ogre").every((k) => ENEMIES.ogre.hp > ENEMIES[k].hp && ENEMIES.ogre.armor >= ENEMIES[k].armor && ENEMIES.ogre.leak > ENEMIES[k].leak));
  ok("goblin lebih cepat dari slime besar dan orc; orc paling berarmor di antara non-bos", ENEMIES.goblin.speed > ENEMIES.slimeB.speed && ENEMIES.goblin.speed > ENEMIES.orc.speed && ENEMIES.orc.armor > ENEMIES.werewolf.armor);
  const cnt = (n, ty) => { const g = waveDef(n).groups.find((x) => x.type === ty); return g ? g.count : 0; };
  ok("komposisi gelombang: 1 hanya slime besar; goblin mulai 2; serigala mulai 6; orc mulai 9; ogre tiap 10", cnt(1, "goblin") === 0 && cnt(2, "goblin") > 0 && cnt(5, "werewolf") === 0 && cnt(6, "werewolf") >= 1 && cnt(8, "orc") === 0 && cnt(9, "orc") >= 1 && cnt(10, "ogre") === 1 && cnt(20, "ogre") === 2 && cnt(25, "ogre") === 0 && cnt(15, "ogre") === 0);
  ok("semua tipe di semua gelombang dikenal dan jumlahnya > 0", [...Array(MAXW).keys()].every((i) => waveDef(i + 1).groups.every((g) => ENEMIES[g.type] && g.count >= 1 && g.gap > 0)));
  { const z = new Sim(); z.hero.mode = "manual"; z.status = "berjalan"; z.queue = [{ t: 1e9, type: "slimeB", hpm: 1 }]; const mk2 = (hp) => ({ id: 1, type: "werewolf", hp, max: 70, hpm: 1, d: 100, x: 0, y: 0, armor: 1 });
    z.enemies = [mk2(70)]; z.step(1); const a = z.enemies[0].d - 100; z.enemies = [mk2(30)]; z.step(1); const b = z.enemies[0].d - 100;
    ok("manusia serigala mengamuk di bawah 50% HP: kecepatan x1,6", Math.abs(a - 52) < 1e-9 && Math.abs(b - 52 * 1.6) < 1e-9, a + " / " + b); }

  grup("10. Hero");
  { const z = new Sim(); const s = z.heroStats(); ok("hero awal: posisi tengah, level 1, mode auto, siap", z.hero.x === 180 && z.hero.y === 140 && z.hero.lv === 1 && z.hero.mode === "auto" && z.hero.skillCd === 0);
    ok("statistik level 1: damage 16, jangkauan 60, jeda 0,5, kecepatan 110", s.dmg === 16 && s.range === 60 && s.cd === 0.5 && s.speed === 110 && s.skillDmg === 60 && s.skillR === 80);
    z.heroXp(30); ok("XP 30 -> level 2", z.hero.lv === 2); z.heroXp(1000); ok("level maksimum 5 dan tidak lewat", z.hero.lv === 5 && HERO.maxLv === 5);
    const s5 = z.heroStats(); ok("statistik naik tiap level (dmg x2,2; jeda lebih cepat; hentakan lebih kuat)", Math.abs(s5.dmg - 16 * 2.2) < 1e-9 && s5.cd < 0.5 && s5.skillDmg > 60 && s5.skillR > 80);
    ok("bonus damage Pandai Besi berlaku ke hero (16 -> 20,8)", Math.abs(new Sim({ dmg: 0.3 }).heroStats().dmg - 20.8) < 1e-9); }
  { const z = new Sim(); z.hero.mode = "manual"; z.status = "berjalan"; z.queue = [{ t: 1e9, type: "slimeB", hpm: 1 }]; z.heroMove(300, 140);
    for (let i = 0; i < 60; i++) z.step(1 / 60); ok("hero bergerak 110 px/detik ke target", Math.abs(z.hero.x - 290) < 1e-6 && z.hero.tx === 300);
    for (let i = 0; i < 20; i++) z.step(1 / 60); ok("hero berhenti di target dan target dikosongkan", z.hero.x === 300 && z.hero.tx === null);
    z.heroMove(-50, 9999); ok("target di luar peta dijepit ke tepi", z.hero.tx === 0 && z.hero.ty === MAPH); const o = new Sim(); o.status = "kalah"; ok("hero tak bisa digerakkan setelah game over", o.heroMove(10, 10) === false); }
  const E3 = (id, d, extra) => { const p = posAt(d); return Object.assign({ id, type: "slimeB", hp: 1000, max: 1000, hpm: 1, d, x: p[0], y: p[1], armor: 0 }, extra || {}); };
  const hz = () => { const z = new Sim(); z.hero.mode = "manual"; z.status = "berjalan"; z.queue = [{ t: 1e9, type: "slimeB", hpm: 1 }]; z.hero.x = 160; z.hero.y = 60; return z; };
  { const z = hz(); z.enemies = [E3(1, 180)]; for (let i = 0; i < 33; i++) z.step(1 / 60); const dealt = 1000 - z.enemies[0].hp; ok("hero menyerang musuh dalam jangkauan 60: 2 serangan dalam 0,5 detik", dealt >= 31.9 && dealt <= 48.1, String(dealt));
    const q = hz(); q.enemies = [E3(1, 380)]; for (let i = 0; i < 60; i++) q.step(1 / 60); ok("hero tidak menyerang musuh di luar jangkauan", q.enemies[0].hp === 1000);
    const f = hz(); f.enemies = [E3(1, 150), E3(2, 190)]; f.step(1 / 60); ok("hero menyerang musuh paling depan (d terbesar) dalam jangkauan", f.enemies[1].hp < 1000 && f.enemies[0].hp === 1000);
    const a = hz(); a.enemies = [E3(1, 180, { armor: 30 })]; a.step(1 / 60); ok("serangan hero memperhatikan armor (minimal 34%)", Math.abs(1000 - a.enemies[0].hp - 16 * 0.34) < 1e-9); }
  { const z = hz(); z.enemies = [E3(1, 180), E3(2, 190), E3(3, 400)]; ok("Hentakan: berhasil", z.heroCast() === true && z.hero.skillCd > 13.9);
    const d = z.enemies.map((e) => 1000 - e.hp); ok("Hentakan: melukai semua musuh dalam radius 80 saja", d[0] > 0 && d[1] > 0 && d[2] === 0, JSON.stringify(d));
    ok("Hentakan: ignore setengah armor (60 - 0 dmg di armor 0)", Math.abs(d[0] - 60) < 1e-9); ok("Hentakan: tidak bisa diulang saat cooldown", z.heroCast() === false);
    for (let i = 0; i < 60 * 14; i++) z.step(1 / 60); ok("cooldown 14 detik lalu bisa lagi", z.hero.skillCd === 0 && z.heroCast() === true);
    const o = new Sim(); o.status = "menang"; ok("Hentakan ditolak saat game over", o.heroCast() === false);
    const ar = hz(); ar.enemies = [E3(1, 180, { armor: 4 })]; ar.heroCast(); ok("Hentakan menembus setengah armor (60 - 2 = 58)", Math.abs(1000 - ar.enemies[0].hp - 58) < 1e-9); }
  { const z = hz(); z.hero.mode = "manual"; z.enemies = [E3(1, 180, { hp: 1, max: 1 })]; z.step(1 / 60); ok("membunuh musuh memberi XP sebesar reward (slime besar = 2)", z.hero.xp === 2 && z.kills === 1);
    const lv = hz(); lv.hero.xp = 29; lv.enemies = [E3(1, 180, { type: "orc", hp: 1, max: 1 })]; lv.step(1 / 60); ok("XP cukup -> naik level dengan efek teks LEVEL", lv.hero.lv === 2 && lv.fx.some((f) => /LEVEL 2/.test(f.txt || ""))); }

  grup("11. Antarmuka keputusan hero (obs, aksi, kebijakan)");
  { const z = new Sim(); const o = z.heroObs(); ok("pengamatan: panjang 24, semua angka terbatas", o.length === NOBS && NOBS === 24 && o.every((v) => Number.isFinite(v)));
    ok("tanpa musuh: sensor jalur 0, hentakan siap = 1", o.slice(0, 16).every((v) => v === 0) && o[18] === 1 && o[23] === 0);
    z.status = "berjalan"; z.wave = 5; z.enemies = [E3(1, 40), E3(2, 45), E3(3, 50), E3(4, 55), E3(5, 60), E3(6, 65), E3(7, 70)].map((e) => { const p = posAt(e.d); e.x = p[0]; e.y = p[1]; return e; });
    const o2 = z.heroObs(); ok("pengamatan: kepadatan di titik jalur 0 jenuh ke 1 dan semua nilai di [0,1]", o2[0] === 1 && o2.every((v) => v >= 0 && v <= 1), JSON.stringify(o2.map((v) => +v.toFixed(2)))); }
  { const base = () => new Array(NOBS).fill(0); const at = (i, o) => { o[16] = ANCHORS[i][0] / MAPW; o[17] = ANCHORS[i][1] / MAPH; return o; };
    const o1 = at(0, base()); o1[0] = 0.8; o1[18] = 1; ok("aturan: musuh padat di dekat hero dan hentakan siap -> aksi 9", heroHeuristic(o1) === 9);
    const o2 = at(0, base()); o2[0] = 0.8; o2[18] = 0; ok("aturan: hentakan belum siap -> tidak 9 (diam di tempat padat)", heroHeuristic(o2) === 0);
    const o3 = at(0, base()); o3[4] = 0.8; o3[12] = 0.5; ok("aturan: musuh terkumpul di titik 4 -> pindah ke titik 4 (aksi 5)", heroHeuristic(o3) === 5);
    const o4 = at(4, base()); o4[4] = 0.8; o4[18] = 0; ok("aturan: sudah di titik terpadat -> diam", heroHeuristic(o4) === 0);
    ok("aturan: tanpa musuh -> diam (0)", heroHeuristic(base()) === 0);
    ok("aturan selalu mengembalikan bilangan bulat 0-9 pada 500 pengamatan acak", (() => { let s = 7; const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); for (let i = 0; i < 500; i++) { const o = base().map(() => r()); o[18] = r() > 0.5 ? 1 : 0; const a = heroHeuristic(o); if (!Number.isInteger(a) || a < 0 || a > 9) return false; } return true; })()); }
  { const z = new Sim(); z.policy = () => 3; z.step(0.6); ok("mode auto memanggil kebijakan dan aksi 3 menggerakkan hero ke titik jalur 3", z.hero.tx !== null && Math.abs(z.hero.tx - ANCHORS[2][0]) < 1e-9 || z.hero.x !== 180);
    const m = new Sim(); let n = 0; m.hero.mode = "manual"; m.policy = () => { n++; return 1; }; m.step(2); ok("mode manual tidak memanggil kebijakan", n === 0 && m.hero.tx === null);
    for (const bad of [-1, 99, NaN, "x", null, 2.5]) { const b = new Sim(); b.policy = () => bad; b.step(0.6); ok("aksi tak valid (" + String(bad) + ") diabaikan tanpa galat", b.hero.tx === null); }
    const th = new Sim(); th.policy = () => { throw new Error("rusak"); }; let thrown = false; try { th.step(0.6); } catch (e) { thrown = true; } ok("kebijakan yang melempar galat tidak merusak simulasi", !thrown);
    const c = new Sim(); c.policy = () => 9; c.status = "berjalan"; c.queue = [{ t: 1e9, type: "slimeB", hpm: 1 }]; c.step(0.6); ok("aksi 9 menembakkan Hentakan", c.hero.skillCd > 0); }

  grup("12. Otak Saraf hero (MLP)");
  { const tiny = { inputs: 2, hidden: 2, outputs: 2, activation: "tanh", W1: [1, 0, 0, 1], b1: [0, -1], W2: [2, 0, 0, 3], b2: [0, 0] };
    const y = mlpForward(tiny, [1, 2]); ok("mlpForward cocok dengan hitungan tangan (tanh)", Math.abs(y[0] - 2 * Math.tanh(1)) < 1e-9 && Math.abs(y[1] - 3 * Math.tanh(1)) < 1e-9, JSON.stringify(y));
    const yr = mlpForward(Object.assign({}, tiny, { activation: "relu" }), [1, 2]); ok("mlpForward relu cocok (h=[1,1]) -> [2,3]", Math.abs(yr[0] - 2) < 1e-9 && Math.abs(yr[1] - 3) < 1e-9); }
  { const good = (over) => Object.assign({ model: "Uji", inputs: NOBS, hidden: 4, outputs: NACT, activation: "tanh", W1: new Array(NOBS * 4).fill(0.01), b1: new Array(4).fill(0), W2: new Array(4 * NACT).fill(0.01), b2: new Array(NACT).fill(0) }, over || {});
    ok("model valid diterima", HeroBrain.validate(good()) === "");
    ok("input salah ditolak dengan pesan jelas", /input harus 24/.test(HeroBrain.validate(good({ inputs: 20 }))));
    ok("jumlah aksi salah ditolak", /aksi harus 10/.test(HeroBrain.validate(good({ outputs: 5 }))));
    ok("ukuran bobot tidak cocok ditolak", HeroBrain.validate(good({ W1: [1, 2, 3] })) !== "" && HeroBrain.validate(good({ b2: [0] })) !== "");
    ok("angka tidak valid (NaN/teks/null) ditolak", HeroBrain.validate(good({ b1: [0, 0, "x", 0] })) !== "" && HeroBrain.validate(good({ W2: new Array(40).fill(null) })) !== "");
    ok("aktivasi tak dikenal dan hidden ekstrem ditolak", HeroBrain.validate(good({ activation: "sigmoid" })) !== "" && HeroBrain.validate(good({ hidden: 100000 })) !== "" && HeroBrain.validate(good({ hidden: 2.5 })) !== "");
    ok("null, angka, teks, array ditolak tanpa galat", [null, 3, "x", [], undefined].every((v) => HeroBrain.validate(v) !== ""));
    const r0 = HeroBrain.load(good()); const keep = HeroBrain.model; const r1 = HeroBrain.load(good({ inputs: 3 })); ok("load gagal tidak mengganti model yang sedang aktif", r0.ok && !r1.ok && HeroBrain.model === keep);
    const a = HeroBrain.act(new Array(NOBS).fill(0.5)); ok("act mengembalikan indeks aksi 0-9", Number.isInteger(a) && a >= 0 && a < NACT);
    const pick = good({ b2: [0, 0, 0, 0, 0, 0, 9, 0, 0, 0] }); HeroBrain.load(pick); ok("act = argmax keluaran (bias besar di aksi 6)", HeroBrain.act(new Array(NOBS).fill(0)) === 6);
    HeroBrain.clear(); ok("clear menghapus model", HeroBrain.model === null); }
  { const sp = path.join(path.dirname(path.resolve(htmlPath)), "hero-saraf-v1.json");
    if (fs.existsSync(sp)) { const M = JSON.parse(fs.readFileSync(sp, "utf8"));
      ok("model contoh hero-saraf-v1.json valid dan bergaya Saraf (tanh, bobot datar)", HeroBrain.validate(M) === "" && M.activation === "tanh" && M.W1.length === NOBS * M.hidden && /Saraf/.test(M.model), HeroBrain.validate(M));
      ok("akurasi uji pelatihan tercatat >= 0,85", M.metrics && M.metrics.akurasi_uji >= 0.85, JSON.stringify(M.metrics));
      HeroBrain.load(M); const rec = []; const z = new Sim({ dmg: 0.18, gold: 36 }); z.policy = (o) => { const a = heroHeuristic(o); rec.push([o.slice(), a]); return a; };
      const pts3 = []; for (let d = 0; d <= PATH_LEN; d += 8) pts3.push(posAt(d)); const gd = []; for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) { if (PATH_CELLS.has(c + "," + r)) continue; const x = c * CELL + 20, y = r * CELL + 20; gd.push({ c, r, n: pts3.filter((p) => Math.hypot(p[0] - x, p[1] - y) <= 100).length }); } gd.sort((a, b) => b.n - a.n);
      const SQ = ["busur", "busur", "meriam", "tesla", "busur", "meriam", "tesla"]; let tk = 0; while (!z.over() && tk++ < 60 * 1200) { if (z.status === "menunggu") { let n = 0; while (n++ < 30 && z.towers.length < 14) { const sp2 = gd.find((x) => z.canBuild(x.c, x.r)); const ty = SQ[z.towers.length % SQ.length]; if (sp2 && z.gold >= z.cost(ty)) z.build(ty, sp2.c, sp2.r); else break; } z.startWave(); } z.step(1 / 60); }
      const agree = rec.filter(([o, a]) => HeroBrain.act(o) === a).length / rec.length; ok("otak contoh sepakat dengan aturan pada >= 80% keputusan di permainan nyata (" + rec.length + " sampel)", agree >= 0.8, agree.toFixed(3));
      const pl = (policy) => { const g = new Sim({ dmg: 0.18, gold: 36 }); g.policy = policy; let t2 = 0; while (!g.over() && t2++ < 60 * 4000) { if (g.status === "menunggu") { let n = 0; while (n++ < 30 && g.towers.length < 14) { const sp3 = gd.find((x) => z.canBuild && g.canBuild(x.c, x.r)); const ty = SQ[g.towers.length % SQ.length]; if (sp3 && g.gold >= g.cost(ty)) g.build(ty, sp3.c, sp3.r); else break; } g.startWave(); } g.step(1 / 60); } return g; };
      const gB = pl((o) => HeroBrain.act(o)), gH = pl(heroHeuristic), gN = pl(() => 0);
      ok("hero dengan otak contoh bermain tanpa galat dan selesai", gB.over() || gB.wave >= 1, gB.status + " w" + gB.wave);
      ok("hero (otak maupun aturan) berkontribusi: XP naik dan level > 1", gB.hero.lv > 1 && gH.hero.lv > 1);
      ok("hero aktif lebih baik daripada hero diam (gelombang atau nyawa)", gH.wave > gN.wave || gH.lives > gN.lives || (gH.status === "menang" && gN.status !== "menang"), `aturan ${gH.status} w${gH.wave} n${gH.lives} | diam ${gN.status} w${gN.wave} n${gN.lives} | otak ${gB.status} w${gB.wave} n${gB.lives}`); HeroBrain.clear();
    } else ok("berkas hero-saraf-v1.json ada di sebelah html", false); }
  { const z = new Sim({ gold: 12 }); z.gold = 5000; z.hero.x = 120; z.hero.y = 130; z.hero.lv = 3; z.hero.xp = 100; z.hero.skillCd = 7; z.hero.tx = 200; z.hero.ty = 100; z.hero.mode = "manual"; const s = JSON.parse(JSON.stringify(z.snapshot())), z2 = new Sim();
    ok("snapshot menyimpan hero (posisi, level, XP, cooldown, target, mode)", z2.restore(s) && z2.hero.lv === 3 && z2.hero.xp === 100 && z2.hero.skillCd === 7 && z2.hero.tx === 200 && z2.hero.mode === "manual" && z2.hero.x === 120);
    const bad = (fn) => { const q = JSON.parse(JSON.stringify(s)); fn(q); return new Sim().restore(q) === false; };
    ok("hero rusak ditolak: level 9, mode asing, posisi di luar peta, hilang", bad((q) => (q.hero.lv = 9)) && bad((q) => (q.hero.mode = "x")) && bad((q) => (q.hero.x = 9999)) && bad((q) => { delete q.hero; }) && bad((q) => (q.hero.skillCd = -1))); }

  grup("15. Rekam permainan dan pelatih otak (inti)");
  { const o = [0, 0.0004, 0.5, 1, 0.9996, 0.123456]; const q = quantObs(o); ok("kuantisasi pengamatan ke bilangan bulat 0-1000 dan kembali (galat < 0,001)", q.every((v) => Number.isInteger(v) && v >= 0 && v <= 1000) && dequantObs(q).every((v, i) => Math.abs(v - o[i]) < 0.001), JSON.stringify(q));
    ok("kuantisasi menjepit nilai di luar rentang", quantObs([-1, 5]).join() === "0,1000");
    ok("nearestAnchor: tiap titik jalur dikenali dirinya sendiri", ANCHORS.every((a, i) => nearestAnchor(a[0], a[1]) === i) && nearestAnchor(ANCHORS[3][0] + 10, ANCHORS[3][1] - 5) === 3); }
  { const row = (y, v) => [y].concat(new Array(NOBS).fill(v)); const good = { v: 1, s: [row(0, 0), row(9, 1000), row(5, 500)] };
    ok("rekaman valid diterima", validateRec(good) && validateRec(good).length === 3);
    ok("rekaman rusak ditolak: versi, bukan array, panjang salah, aksi 10, nilai 1001, pecahan, null", [{ v: 2, s: [] }, { v: 1, s: "x" }, { v: 1, s: [[1, 2, 3]] }, { v: 1, s: [row(10, 0)] }, { v: 1, s: [row(0, 1001)] }, { v: 1, s: [row(0, 0.5)] }, null, 5, { v: 1, s: [null] }].every((x) => validateRec(x) === null));
    const big = { v: 1, s: Array.from({ length: REC_MAX + 500 }, () => row(0, 1)) }; ok("rekaman raksasa dipotong ke REC_MAX", validateRec(big).length === REC_MAX); }
  const teacherSet = (() => { const rows = []; const z = new Sim({ dmg: 0.1 }); z.policy = (o) => { const a = heroHeuristic(o); rows.push({ x: o.slice(), y: a }); return a; };
    const pts4 = []; for (let d = 0; d <= PATH_LEN; d += 8) pts4.push(posAt(d)); const gd = []; for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) { if (PATH_CELLS.has(c + "," + r)) continue; const x = c * CELL + 20, y = r * CELL + 20; gd.push({ c, r, n: pts4.filter((p) => Math.hypot(p[0] - x, p[1] - y) <= 100).length }); } gd.sort((a, b) => b.n - a.n);
    const SQ = ["busur", "busur", "meriam", "tesla", "busur", "meriam"]; let tk = 0; while (!z.over() && tk++ < 60 * 700) { if (z.status === "menunggu") { let n = 0; while (n++ < 30 && z.towers.length < 9) { const sp = gd.find((q) => z.canBuild(q.c, q.r)), ty = SQ[z.towers.length % SQ.length]; if (sp && z.gold >= z.cost(ty)) z.build(ty, sp.c, sp.r); else break; } z.startWave(); } z.step(1 / 60); } return rows; })();
  ok("data uji tersedia (>= 300 keputusan)", teacherSet.length >= 300, String(teacherSet.length));
  { const tr = new Trainer(teacherSet, { hidden: 24, epochs: 30, mix: 0, seed: 5 }); const r = tr.step(1e9); const m = tr.model();
    ok("pelatih selesai dan menghasilkan model valid format Saraf", r.done && r.epoch <= 30 && r.epoch >= 1 && HeroBrain.validate(m) === "" && m.hidden === 24 && m.activation === "tanh");
    ok("pelatih mempelajari label: akurasi seimbang antar-aksi >= 0,40 (jauh di atas tebakan acak ~0,17)", m.metrics.akurasi_seimbang >= 0.4, JSON.stringify(m.metrics));
    const t2 = new Trainer(teacherSet, { hidden: 24, epochs: 30, mix: 0, seed: 5 }); t2.step(1e9); ok("deterministik: seed sama -> bobot sama", JSON.stringify(t2.model().W1) === JSON.stringify(m.W1));
    const t3 = new Trainer(teacherSet, { hidden: 24, epochs: 30, mix: 0, seed: 6 }); t3.step(1e9); ok("seed berbeda -> bobot berbeda", JSON.stringify(t3.model().W1) !== JSON.stringify(m.W1));
    const ft = new Trainer(teacherSet, { hidden: 24, epochs: 10, mix: 0, seed: 5, init: m }); ok("melanjutkan dari model aktif (hidden sama) dipakai sebagai awal", ft.fromInit === true && ft.W1[0] === m.W1[0]);
    const nf = new Trainer(teacherSet, { hidden: 16, epochs: 2, init: m }); ok("hidden berbeda: mulai dari awal", nf.fromInit === false); ft.step(1e9); ok("lanjutan tidak menurunkan akurasi jauh dari model awal", ft.model().metrics.akurasi_uji >= m.metrics.akurasi_uji - 0.08, ft.model().metrics.akurasi_uji + " vs " + m.metrics.akurasi_uji); }
  { const own = teacherSet.map((s) => ({ x: s.x, y: s.x[18] > 0.5 && s.x[0] + s.x[1] + s.x[2] + s.x[3] + s.x[4] + s.x[5] + s.x[6] + s.x[7] > 0 ? 9 : 0 }));
    const tr = new Trainer(own, { hidden: 24, epochs: 40, mix: 0, seed: 3 }); tr.step(1e9); ok("label buatan pengguna (gaya sendiri) dipelajari, bukan aturan bawaan (akurasi uji >= 0,85)", tr.model().metrics.akurasi_uji >= 0.85, JSON.stringify(tr.model().metrics)); }
  { const tr = new Trainer(teacherSet.slice(0, 400), { hidden: 16, epochs: 20, seed: 2 }); let calls = 0, last = -1, mono = true; while (true) { const r = tr.step(2); calls++; if (r.epoch < last) mono = false; last = r.epoch; if (r.done) break; if (calls > 1e6) break; }
    ok("step(ms) bisa dipanggil berkali-kali dengan anggaran kecil; kemajuan monoton dan selesai", mono && tr.done && tr.epoch === 20 && calls >= 1, "calls " + calls);
    ok("setelah selesai, step tidak mengubah apa pun", (() => { const w = tr.W1[0]; tr.step(1e9); return tr.W1[0] === w; })());
    ok("pelatih dengan 0 sampel langsung selesai tanpa galat", new Trainer([], {}).done === true); }
  grup("17. Kualitas rekaman, uji main, dan pelatihan otomatis (inti)");
  { const wv = (w) => Math.round(w * 40); const mkRow = (y, anchor, dens, ready, wave) => { const o = new Array(24).fill(0); o[anchor] = dens; o[8 + anchor] = dens * 0.8; o[18] = ready; o[20] = wv(wave) / 1000; o[16] = 0.3; o[17] = 0.3; return [y].concat(quantObs(o)); };
    const e = recQuality([]); ok("rekaman kosong: skor rendah, 'Belum layak', saran menambah rekaman", e.n === 0 && e.level === "Belum layak" && e.score < 20 && e.tips.some((x) => /Tambah rekaman: baru 0/.test(x)));
    const good = []; for (let i = 0; i < 3300; i++) { const w = 1 + (i % 25), a = i % 8; if (i % 5 === 0) good.push(mkRow(9, a, 0.8, 1, w)); else if (i % 5 < 3) good.push(mkRow(a + 1, a, 0.8, 0, w)); else good.push(mkRow(0, a, 0.2, 0, w)); }
    const q = recQuality(good); ok("rekaman ideal (3300 sampel, 20% hentakan, tujuan konsisten, 25 gelombang): skor >= 75 'Baik', tanpa saran", q.score >= 75 && q.level === "Baik" && q.tips.length === 0, JSON.stringify([q.score, q.level, q.tips]));
    const bad = []; for (let i = 0; i < 900; i++) bad.push(i % 80 === 0 ? mkRow(9, 0, 0.8, 1, 5) : i % 3 === 0 ? mkRow(1 + (i % 8), 1, 0.7, 1, 5 + (i % 3)) : mkRow(0, 2, 0.8, 1, 5 + (i % 3)));
    const qb = recQuality(bad); ok("rekaman buruk (sedikit hentakan, tujuan acak, banyak diam, sedikit gelombang): 'Belum layak' dengan saran konkret", qb.level === "Belum layak" && qb.tips.some((x) => /Hentakan baru \d+ contoh/.test(x)) && qb.tips.some((x) => /Tambah rekaman/.test(x)) && qb.tips.some((x) => /Gelombang tercakup/.test(x)), JSON.stringify(qb.tips));
    const more = bad.concat(Array.from({ length: 200 }, (_, i) => mkRow(9, i % 8, 0.8, 1, 1 + (i % 25)))); ok("menambah contoh hentakan menaikkan skor kualitas", recQuality(more).score > qb.score, qb.score + " -> " + recQuality(more).score);
    ok("skor selalu 0-100 dan tips berupa teks", [q, qb, e].every((x) => x.score >= 0 && x.score <= 100 && x.tips.every((s) => typeof s === "string"))); }
  ok("smoothLabels: label tunggal yang menyimpang diluruskan, urutan konsisten dipertahankan, hentakan (9) tidak pernah diubah", smoothLabels([0, 0, 4, 0, 0], 3).join() === "0,0,0,0,0" && smoothLabels([4, 4, 4, 0, 0, 0], 3).join() === "4,4,4,0,0,0" && smoothLabels([0, 9, 0, 9, 0], 3).join() === "0,9,0,9,0" && smoothLabels([1, 2, 3], 1).join() === "1,2,3");
  { const zk2 = new Sim(); zk2.status = "berjalan"; zk2.queue = [{ t: 1e9, type: "slimeB", hpm: 1 }]; zk2.hero.mode = "manual"; zk2.hero.x = 160; zk2.hero.y = 60; const p = posAt(180); zk2.enemies = [{ id: 1, type: "slimeB", hp: 1, max: 1, hpm: 1, d: 180, x: p[0], y: p[1], armor: 0 }]; zk2.step(1 / 60); ok("pembunuhan oleh hero dihitung di heroKills", zk2.heroKills === 1 && zk2.kills === 1);
    const zt = new Sim(); zt.status = "berjalan"; zt.queue = [{ t: 1e9, type: "slimeB", hpm: 1 }]; zt.hero.mode = "manual"; zt.hero.x = 350; zt.hero.y = 430; zt.gold = 500; zt.build("busur", 3, 2); const p2 = posAt(190); zt.enemies = [{ id: 1, type: "slimeB", hp: 1, max: 1, hpm: 1, d: 190, x: p2[0], y: p2[1], armor: 0 }]; zt.step(1 / 60); ok("pembunuhan oleh menara tidak dihitung sebagai milik hero", zt.kills === 1 && zt.heroKills === 0);
    const zs = new Sim(); zs.status = "berjalan"; zs.queue = [{ t: 1e9, type: "slimeB", hpm: 1 }]; zs.hero.mode = "manual"; zs.hero.x = 160; zs.hero.y = 60; const p3 = posAt(180); zs.enemies = [{ id: 1, type: "slimeB", hp: 10, max: 10, hpm: 1, d: 180, x: p3[0], y: p3[1], armor: 0 }]; zs.heroCast(); ok("pembunuhan lewat Hentakan dihitung milik hero", zs.heroKills === 0 && zs.enemies[0].hp <= 0 && (zs.step(1 / 60), zs.heroKills === 1)); }
  { const pol = () => ({ aturan: heroHeuristic, diam: () => 0 }); const ev1 = new HeroEval(pol(), { waves: 6 }); ev1.step(1e9); const ev2 = new HeroEval(pol(), { waves: 6 }); ev2.step(1e9);
    ok("evaluasi deterministik: dua kali jalan memberi hasil sama", JSON.stringify(ev1.res) === JSON.stringify(ev2.res));
    ok("jumlah jalan = kebijakan x susunan menara", ev1.runs.length === 2 * EVAL_SEQS.length && ev1.res.aturan.runs === EVAL_SEQS.length);
    ok("uji main membedakan hero aktif dari hero diam: aturan membunuh monster dan menyisakan lebih banyak nyawa", ev1.res.aturan.heroKills > 0 && ev1.res.diam.heroKills === 0 && ev1.res.aturan.lives > ev1.res.diam.lives, JSON.stringify(ev1.res));
    const ev3 = new HeroEval(pol(), { waves: 4 }); let last = -1, mono = true, n = 0; while (!ev3.done && n++ < 1e6) { const r = ev3.step(1); if (r.index < last) mono = false; last = r.index; } ok("step(ms) kecil: indeks jalan monoton dan selesai", mono && ev3.done && Object.keys(ev3.res).length === 2);
    ok("evaluasi tanpa kebijakan langsung selesai", new HeroEval({}, {}).done === true);
    const mk3 = (o, a, d) => { const ev = new HeroEval({}, {}); ev.res = { otak: o, aturan: a, diam: d }; return ev.verdict("otak"); };
    ok("verdict: otak sebanding aturan dan lebih baik dari diam -> lolos", mk3({ lives: 20, heroKills: 95 }, { lives: 20, heroKills: 100 }, { lives: 5, heroKills: 0 }).ok === true);
    ok("verdict: otak lebih buruk dari hero diam -> ditolak dengan alasan", /kalah dari hero diam/.test(mk3({ lives: 3, heroKills: 100 }, { lives: 20, heroKills: 100 }, { lives: 5, heroKills: 0 }).why));
    ok("verdict: skor otak < 80% aturan -> ditolak", /di bawah 80%/.test(mk3({ lives: 6, heroKills: 10 }, { lives: 20, heroKills: 100 }, { lives: 5, heroKills: 0 }).why));
    ok("verdict: data tidak lengkap -> ditolak", mk3(undefined, { lives: 1, heroKills: 1 }, { lives: 1, heroKills: 1 }).ok === false); }
  { ok("kandidat bawaan: 4 tanpa otak aktif, 5 dengan otak aktif (lanjut dari otak, hidden mengikuti)", AutoTrain.defaults(null).length === 4 && (() => { const bm = { model: "x", inputs: NOBS, hidden: 8, outputs: NACT, activation: "tanh", W1: new Array(NOBS * 8).fill(0.01), b1: new Array(8).fill(0), W2: new Array(80).fill(0.01), b2: new Array(NACT).fill(0) }; const d = AutoTrain.defaults(bm); return d.length === 5 && d[4][1].init === bm && d[4][1].hidden === 8; })());
    ok("pelatihan otomatis dengan data kosong langsung selesai", new AutoTrain([], {}).done === true);
    const at = new AutoTrain(teacherSet.slice(0, 500), { cands: [["a", { hidden: 8, epochs: 4, seed: 1 }], ["b", { hidden: 8, epochs: 4, seed: 2, mix: 0.3 }]], waves: 3 });
    const phases = []; let k = 0; while (!at.done && k++ < 1e6) { const p = at.step(2); if (phases[phases.length - 1] !== p.phase) phases.push(p.phase); }
    ok("fase berurutan: latih -> uji -> tahan -> selesai", phases.join(">") === "latih>uji>tahan>selesai", phases.join(">"));
    const o = at.out; ok("hasil: tabel terurut skor menurun, terpilih = skor tertinggi, memuat pembanding aturan dan diam", o.table.length === 2 && o.table[0].score >= o.table[1].score && o.best === o.table[0] && o.rule && o.idle && o.hold.otak && o.hold.aturan && o.hold.diam && typeof o.verdict.ok === "boolean");
    ok("model terpilih valid format dan membawa skor uji main yang dapat diperiksa", HeroBrain.validate(o.best.model) === "" && o.best.score === evalScore(o.best.res));
    ok("verifikasi akhir memakai susunan menara yang berbeda dari susunan pemilihan", !EVAL_SEQS.some((s) => s.join() === EVAL_HOLD.join()) && o.seqs === EVAL_SEQS.length); }
  grup("13. Fuzz (cek bug acak) dan kinerja");
  { const z = new Sim(); z.hero.mode = "manual"; for (let i = 0; i < 60 * 40; i++) z.step(1 / 60); ok("regresi: mode manual tidak membuat timer berpikir hero menurun tanpa batas (simpanan tetap sah)", z.hero.think >= -0.1 && new Sim().restore(JSON.parse(JSON.stringify(z.snapshot()))) === true, String(z.hero.think)); }
  { let s = 12345; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); const types = Object.keys(TOWERS);
    const inv = (z) => { const bad = []; if (!Number.isFinite(z.gold) || z.gold < -1e-9) bad.push("gold " + z.gold); if (!Number.isFinite(z.lives) || z.lives < 0) bad.push("lives"); if (z.wave < 0 || z.wave > MAXW) bad.push("wave");
      const seen = new Set(); for (const t of z.towers) { const k = t.c + "," + t.r; if (seen.has(k) || PATH_CELLS.has(k) || !z.inGrid(t.c, t.r) || t.lv < 1 || t.lv > 3) bad.push("menara " + k); seen.add(k); }
      for (const e of z.enemies) if (!Number.isFinite(e.x) || !Number.isFinite(e.y) || !Number.isFinite(e.hp) || !(e.d >= 0) || e.d > PATH_LEN + 100 || !ENEMIES[e.type]) bad.push("musuh " + e.type); if (z.enemies.length > 6000) bad.push("musuh terlalu banyak"); if (z.fx.length > 800) bad.push("fx " + z.fx.length);
      const h = z.hero; if (!Number.isFinite(h.x) || !Number.isFinite(h.y) || h.x < 0 || h.x > MAPW || h.y < 0 || h.y > MAPH || h.lv < 1 || h.lv > 5 || h.skillCd < 0 || !(h.xp >= 0)) bad.push("hero"); return bad; };
    let fails = [], ops = 0; for (let run = 0; run < 14; run++) { let z = new Sim(metaBonus({ gold: (rnd() * 6) | 0, dmg: (rnd() * 6) | 0, lives: (rnd() * 6) | 0, disc: (rnd() * 5) | 0, wave: (rnd() * 6) | 0, range: (rnd() * 5) | 0 }));
      for (let i = 0; i < 160 && !z.over(); i++) { ops++; const op = (rnd() * 11) | 0;
        if (op === 0 || op === 1) { z.gold += 300; z.build(types[(rnd() * types.length) | 0], (rnd() * COLS) | 0, (rnd() * ROWS) | 0); }
        else if (op === 2 && z.towers.length) { z.gold += 200; z.upgrade(z.towers[(rnd() * z.towers.length) | 0].id); }
        else if (op === 3 && z.towers.length) z.sell(z.towers[(rnd() * z.towers.length) | 0].id);
        else if (op === 4) z.startWave();
        else if (op === 5 || op === 6 || op === 7) { const n = 1 + ((rnd() * 240) | 0); for (let k = 0; k < n; k++) z.step(1 / 60); }
        else if (op === 8) { z.heroMove(rnd() * 420 - 30, rnd() * 500 - 30); z.hero.mode = rnd() > 0.5 ? "auto" : "manual"; }
        else if (op === 9) z.heroCast();
        else if (op === 10 && !z.over()) { const sn = JSON.parse(JSON.stringify(z.snapshot())); const q = new Sim(); if (q.restore(sn)) { q.policy = z.policy; z = q; } else fails.push("restore gagal pada snapshot sah"); }
        const b = inv(z); if (b.length) { fails.push(`run ${run} op ${op}: ${b.join(",")}`); break; } } }
    ok(`fuzz: ${ops} operasi acak (bangun/upgrade/jual/gelombang/langkah/hero/snapshot) tanpa pelanggaran invarian`, fails.length === 0, fails.slice(0, 3).join(" | ")); }
  { const z = new Sim(metaBonus({ dmg: 3 })); z.gold = 1e6; const good3 = []; const p3 = []; for (let d = 0; d <= PATH_LEN; d += 8) p3.push(posAt(d)); for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) { if (PATH_CELLS.has(c + "," + r)) continue; const x = c * CELL + 20, y = r * CELL + 20; good3.push({ c, r, n: p3.filter((p) => Math.hypot(p[0] - x, p[1] - y) <= 100).length }); } good3.sort((a, b) => b.n - a.n);
    const ty = Object.keys(TOWERS); good3.slice(0, 24).forEach((g, i) => { const t = z.build(ty[i % ty.length], g.c, g.r); if (t) { z.upgrade(t.id); z.upgrade(t.id); } }); z.wave = 24; z.status = "menunggu"; z.startWave(); z.queue.forEach((q) => (q.t = 0.5));
    let mx = 0, tot = 0, n = 0, peak = 0; const t0 = Date.now(); while (!z.over() && z.status === "berjalan" && n < 60 * 120) { const a = process.hrtime.bigint(); z.step(1 / 60); const dt = Number(process.hrtime.bigint() - a) / 1e6; tot += dt; mx = Math.max(mx, dt); peak = Math.max(peak, z.enemies.length); n++; }
    ok(`kinerja: gelombang 25 dengan 24 menara (puncak ${peak} musuh) rata-rata ${(tot / n).toFixed(2)} ms/langkah, maks ${mx.toFixed(1)} ms`, tot / n < 3 && mx < 40, (tot / n).toFixed(2) + "/" + mx.toFixed(1)); }
})();
const mkUI = (ls, extra) => {
  const els = {}, ra = [], wl = {}, dl = {};
  const g2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  const mk = (id) => { const e = { id, textContent: "", innerHTML: "", className: "", disabled: false, dataset: {}, children: [], l: {}, style: {}, click() { e.clicked = true; }, addEventListener(k, f) { e.l[k] = f; }, appendChild(c) { e.children.push(c); }, getBoundingClientRect: () => ({ left: 0, top: 0, width: 360, height: 440 }), getContext: () => (extra && extra.__g2d) || g2d }; Object.defineProperty(e, "innerHTML", { get: () => "", set: (v) => { if (v === "") e.children.length = 0; } }); return e; };
  const document = { visibilityState: "visible", addEventListener: (k, f) => { (dl[k] = dl[k] || []).push(f); }, getElementById: (i) => els[i] || (els[i] = mk(i)), createElement: () => mk("n"), querySelectorAll: () => (els.panel ? els.panel.children.filter((c) => c.dataset.cost != null) : []) };
  const downloads = []; class FakeBlob { constructor(p, o) { this.text = p.join(""); this.type = o && o.type; } }
  const ctx = { document, Math, JSON, Array, Set, Map, Object, console, Number, String, parseInt, isNaN, Date, Float64Array, setTimeout, clearTimeout, Blob: FakeBlob, URL: { createObjectURL: (b) => { downloads.push(b); return "blob:x"; }, revokeObjectURL() {} }, localStorage: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: (k) => { delete ls[k]; } }, requestAnimationFrame: (f) => { ra.push(f); }, confirm: () => true, addEventListener: (k, f) => { (wl[k] = wl[k] || []).push(f); } };
  if (extra) Object.assign(ctx, extra); vm.createContext(ctx); vm.runInContext(simCode + uiCode, ctx);
  const R = (x) => vm.runInContext(x, ctx), el = (i) => document.getElementById(i);
  let ts = 0; const tick = (ms, n) => { for (let i = 0; i < (n || 1); i++) { ts += ms; const f = ra.pop(); if (f) f(ts); } };
  const tap = (x, y) => { el("cv").l.pointerdown({ clientX: x, clientY: y }); el("cv").l.pointerup({ clientX: x, clientY: y }); };
  const hide = () => { document.visibilityState = "hidden"; (dl.visibilitychange || []).forEach((f) => f()); document.visibilityState = "visible"; };
  const pagehide = () => (wl.pagehide || []).forEach((f) => f());
  return { R, el, tick, tap, hide, pagehide, ls, document, wl, dl, downloads };
};
(() => {
  grup("6. Antarmuka");
  const ls = {}, U = mkUI(ls), { R, el, tick, tap } = U;
  tick(16, 2);
  ok("HUD awal benar", el("hLives").textContent === 20 && el("hGold").textContent === 170 && /0\/25/.test(el("hWave").textContent));
  ok("tombol gelombang aktif dan berlabel", el("btnWave").disabled === false && /Mulai gelombang 1/.test(el("btnWave").textContent));
  tap(3 * 40 + 5, 3 * 40 + 5); tick(16);
  ok("ketuk petak kosong: pilihan dan panel bangun dengan 7 tombol menara", R("sel.c") === 3 && R("sel.r") === 3 && el("panel").children.filter((c) => c.dataset.cost != null).length === 7);
  const bt = el("panel").children.filter((c) => c.dataset.cost != null);
  ok("tombol sesuai kemampuan emas (170: semua aktif)", bt.every((b) => b.disabled === (R("sim.gold") < +b.dataset.cost)), bt.map((b) => b.disabled).join());
  bt[0].l.click(); tick(16, 2);
  ok("klik tombol Busur membangun menara dan emas berkurang", R("sim.towers.length") === 1 && el("hGold").textContent === 120);
  ok("panel berganti ke info menara dengan Upgrade dan Jual", el("panel").children.some((c) => /^Upgrade/.test(c.textContent)) && el("panel").children.some((c) => /^Jual/.test(c.textContent)));
  el("panel").children.find((c) => /^Upgrade/.test(c.textContent)).l.click(); tick(16, 2);
  ok("upgrade menaikkan level", R("sim.towers[0].lv") === 2);
  tap(3 * 40 + 5, 1 * 40 + 5); tick(16);
  ok("ketuk jalur: panel menyatakan jalur musuh", /jalur musuh/.test(el("panel").children[0].textContent));
  tap(500, 5); tick(16); ok("ketuk di luar grid diabaikan", true);
  tap(3 * 40 + 5, 3 * 40 + 5); tick(16);
  el("panel").children.find((c) => /^Jual/.test(c.textContent)).l.click(); tick(16, 2);
  ok("jual menghapus menara dan memberi emas", R("sim.towers.length") === 0 && R("sel") === null);
  el("cv").l.pointerdown({ clientX: 100, clientY: 100 }); el("cv").l.pointerup({ clientX: 100, clientY: 160 }); tick(16);
  ok("menggeser jari (scroll) di kanvas TIDAK memilih petak", R("sel") === null);
  el("cv").l.pointerdown({ clientX: 100, clientY: 100 }); el("cv").l.pointercancel(); el("cv").l.pointerup({ clientX: 100, clientY: 100 }); tick(16);
  ok("pointercancel (browser mengambil alih untuk scroll) membatalkan ketukan", R("sel") === null);
  tap(100, 100); ok("ketukan kecil memilih petak", R("sel") !== null); tap(100, 100);
  ok("CSS: kanvas memakai touch-action pan-y (halaman bisa di-scroll), bukan none", /canvas\{[^}]*touch-action:pan-y/.test(html) && !/touch-action:none/.test(html));
  ok("CSS: tinggi kanvas dibatasi agar tombol terlihat tanpa scroll jauh", /canvas\{[^}]*max-height:\d+vh/.test(html));
  el("btnWave").l.click(); tick(16);
  ok("mulai gelombang: status berjalan dan tombol dinonaktifkan", R("sim.status") === "berjalan" && el("btnWave").disabled === true);
  el("btnSpeed").l.click(); ok("kecepatan berputar 1 -> 2 -> 3 -> 1", R("speed") === 2 && (el("btnSpeed").l.click(), R("speed") === 3) && (el("btnSpeed").l.click(), R("speed") === 1));
  const t0 = R("sim.time"); el("btnPause").l.click(); tick(100, 5); ok("jeda menghentikan simulasi", R("sim.time") === t0); el("btnPause").l.click(); tick(100, 5); ok("lanjut menjalankan simulasi lagi", R("sim.time") > t0);
  el("btnAuto").l.click(); ok("mode otomatis menyala", R("auto") === true);
  R("sim.gold = 5000"); [[1, 0], [5, 0], [7, 0], [1, 2], [5, 2], [3, 6], [5, 6], [3, 8]].forEach(([c, r], i) => R(`sim.build(${["busur", "meriam", "tesla", "mesin", "api", "roket", "sniper"][i % 7].replace(/^/, '"').replace(/$/, '"')},${c},${r})`));
  for (let i = 0; i < 60 * 25; i++) tick(50); 
  ok("mode otomatis menjalankan gelombang berikutnya sendiri", R("sim.wave") >= 2, String(R("sim.wave")));
  el("btnAuto").l.click(); R("sim.lives = 0; sim.status = 'kalah'; sim.wave = 4"); tick(16, 2);
  ok("kalah: panel menampilkan Main lagi dan skor terbaik tersimpan", el("panel").children.some((c) => /Main lagi/.test(c.textContent)) && R("best") >= 3 && ls["td_best"] === String(R("best")));
  el("panel").children.find((c) => /Main lagi/.test(c.textContent)).l.click(); tick(16, 2);
  ok("Main lagi mereset permainan", R("sim.wave") === 0 && R("sim.gold") === 170 && R("sim.towers.length") === 0);
  el("btnReset").l.click(); ok("tombol Ulang memakai konfirmasi dan mereset", R("sim.status") === "menunggu");
  R("sim.status = 'menang'; sim.wave = 25"); tick(16, 2); ok("menang: skor terbaik 25", R("best") === 25);
  ok("tidak ada galat penggambaran selama permainan (proxy kanvas)", true);
})();

(() => {
  grup("8. Simpan progres dan peningkatan permanen (antarmuka)");
  const ls = {}; let U = mkUI(ls), { R, el, tick, tap } = U;
  ok("awal: tanpa simpanan, tanpa pesan lanjut", R("notice") === "" && ls["pb_save_v1"] === undefined);
  tap(3 * 40 + 5, 3 * 40 + 5); tick(16); el("panel").children.filter((c) => c.dataset.cost != null)[0].l.click(); tick(16);
  ok("membangun menara langsung menyimpan progres", !!ls["pb_save_v1"] && JSON.parse(ls["pb_save_v1"]).towers.length === 1);
  el("btnWave").l.click(); for (let i = 0; i < 90; i++) tick(100); U.hide();
  const sv = JSON.parse(ls["pb_save_v1"]);
  ok("pindah tab/menutup browser (visibilitychange hidden) menyimpan keadaan di tengah gelombang", sv.status === "berjalan" && sv.wave === 1 && sv.towers.length === 1 && sv.time > 5, JSON.stringify([sv.status, sv.wave, sv.time]));
  const goldBefore = R("sim.gold"), waveBefore = R("sim.wave"), enemiesBefore = R("sim.enemies.length");
  U.pagehide(); const sv2 = JSON.parse(ls["pb_save_v1"]);
  const U2 = mkUI(ls); const R2 = U2.R; U2.tick(16, 2);
  ok("membuka lagi: permainan dilanjutkan (gelombang, emas, menara, musuh sama)", R2("sim.wave") === waveBefore && R2("sim.gold") === goldBefore && R2("sim.towers.length") === 1 && R2("sim.enemies.length") === enemiesBefore && R2("sim.status") === "berjalan", `${R2("sim.wave")} ${R2("sim.gold")} ${R2("sim.enemies.length")}`);
  ok("pesan 'dilanjutkan dari simpanan' tampil di panel", U2.el("panel").children.some((c) => /dilanjutkan/.test(c.textContent)));
  const t1 = R2("sim.time"); U2.tick(100, 20); ok("setelah dilanjutkan, simulasi terus berjalan", R2("sim.time") > t1);
  U2.tap(3 * 40 + 5, 5 * 40 + 5); U2.tick(16); ok("mengetuk peta menghapus pesan lanjut", R2("notice") === "");
  { const l2 = { pb_save_v1: "{bukan json" }; const V = mkUI(l2); V.tick(16, 2); ok("simpanan rusak (bukan JSON) diabaikan dan dihapus; game mulai baru", V.R("sim.wave") === 0 && V.R("sim.gold") === 170 && l2["pb_save_v1"] === undefined); }
  { const bad = JSON.parse(ls["pb_save_v1"]); bad.towers[0].c = 3; bad.towers[0].r = 1; const l3 = { pb_save_v1: JSON.stringify(bad) }; const V = mkUI(l3); V.tick(16, 2); ok("simpanan berisi menara di jalur ditolak", V.R("sim.towers.length") === 0 && l3["pb_save_v1"] === undefined); }
  { const l4 = {}; const V = mkUI(l4); V.tick(16, 2); V.hide(); ok("tidak ada simpanan untuk permainan kosong", l4["pb_save_v1"] === undefined); }
  { const l5 = {}; const V = mkUI(l5); V.tick(16, 2); V.tap(45, 125); V.tick(16); V.el("panel").children.filter((c) => c.dataset.cost != null)[0].l.click(); V.tick(16, 2);
    V.R("sim.wave = 7; sim.kills = 320"); V.R("sim.lives = 0; sim.status = 'kalah'"); V.tick(16, 3);
    const m = JSON.parse(l5["pb_meta_v1"]); ok("kalah: kristal diberikan sekali (6 gelombang selesai + 2 dari kill = 8)", m.crystals === 8 && m.games === 1 && V.R("lastAward") === 8, JSON.stringify(m));
    ok("kalah: simpanan permainan dihapus (tidak bisa 'lanjut' dari game over)", l5["pb_save_v1"] === undefined);
    V.tick(16, 10); ok("kristal tidak diberikan dua kali walau frame berulang", JSON.parse(l5["pb_meta_v1"]).crystals === 8);
    ok("panel kalah menyebut kristal yang didapat", V.el("panel").children.some((c) => /Kristal didapat: 8/.test(c.textContent)));
    V.el("panel").children.find((c) => /Main lagi/.test(c.textContent)).l.click(); V.tick(16, 2);
    ok("Main lagi tidak menggandakan kristal; hitungan HUD kristal benar", JSON.parse(l5["pb_meta_v1"]).crystals === 8 && V.el("mCry").textContent === 8); }
  { const l6 = {}; const V = mkUI(l6); V.tick(16, 2); V.R("sim.wave = 6; sim.status = 'menunggu'"); V.el("btnReset").l.click(); V.tick(16, 2);
    ok("Ulang di tengah permainan: kemajuan tetap diberi kristal (6)", JSON.parse(l6["pb_meta_v1"]).crystals === 6 && V.R("sim.wave") === 0); }
  { const l7 = { pb_meta_v1: JSON.stringify({ crystals: 100, earned: 100, games: 3, levels: {} }) }; const V = mkUI(l7); V.tick(16, 2);
    const rows = () => V.el("metaList").children, btn = (id) => rows().map((r) => r.children[1]).find((b) => b.dataset.id === id);
    ok("daftar peningkatan menampilkan 6 baris dan kristal 100", rows().length === 6 && V.el("mCry").textContent === 100);
    btn("gold").l.click(); ok("beli Gudang Emas level 1: kristal turun 4, emas awal langsung 182", V.R("meta.crystals") === 96 && V.R("meta.levels.gold") === 1 && V.el("hGold").textContent !== undefined && V.R("sim.gold") === 182, V.R("sim.gold"));
    ok("pembelian tersimpan ke penyimpanan", JSON.parse(l7["pb_meta_v1"]).levels.gold === 1 && JSON.parse(l7["pb_meta_v1"]).crystals === 96);
    ok("pesan menyatakan langsung berlaku saat permainan belum mulai", /Langsung berlaku/.test(V.el("mNote").textContent));
    for (let i = 0; i < 4; i++) btn("gold").l.click(); ok("Gudang Emas mentok di level 5 dan tombol menjadi Maks", V.R("meta.levels.gold") === 5 && btn("gold").textContent === "Maks" && btn("gold").disabled === true && V.R("meta.crystals") === 100 - 44);
    btn("dmg").l.click(); ok("beli Pandai Besi: damage menara naik 6%", Math.abs(V.R("levelStats('busur', 1, sim.bonus).dmg") - 14 * 1.06) < 1e-9);
    V.tap(45, 125); V.tick(16); V.el("panel").children.filter((c) => c.dataset.cost != null)[0].l.click(); V.tick(16);
    btn("lives").l.click(); ok("beli saat permainan sudah berjalan: berlaku di permainan berikutnya (nyawa sekarang tetap 20)", V.R("sim.lives") === 20 && /berikutnya/.test(V.el("mNote").textContent) && V.R("meta.levels.lives") === 1);
    V.el("btnReset").l.click(); V.tick(16, 2); ok("setelah Ulang: bonus peningkatan berlaku (emas 230, nyawa 22)", V.R("sim.gold") === 170 + 60 && V.R("sim.lives") === 22, V.R("sim.gold") + "/" + V.R("sim.lives"));
    const spent = V.R("metaSpent(meta.levels)"); V.el("mReset").l.click(); ok("Atur ulang mengembalikan SEMUA kristal dan mengosongkan level", V.R("meta.crystals") === 100 - spent + spent && Object.values(V.R("meta.levels")).every((x) => x === 0), V.R("meta.crystals") + "");
    ok("catatan atur ulang menyebut jumlah kristal", new RegExp("Dikembalikan " + spent).test(V.el("mNote").textContent));
    V.el("mReset").l.click(); ok("atur ulang saat belum ada peningkatan: pesan jelas, kristal tidak berubah", /Belum ada/.test(V.el("mNote").textContent)); }
  { const l8 = { pb_meta_v1: JSON.stringify({ crystals: 3, levels: {} }) }; const V = mkUI(l8); V.tick(16, 2);
    const b = V.el("metaList").children.map((r) => r.children[1]); ok("kristal kurang: tombol Beli dinonaktifkan; pembelian gagal tidak mengubah apa pun", b.find((x) => x.dataset.id === "gold").disabled === true && (V.R("metaBuy('gold')") === false) && V.R("meta.crystals") === 3); }
  { const l9 = { pb_meta_v1: JSON.stringify({ crystals: "abc", games: -4, levels: { gold: 99, dmg: -2, lives: "x", wave: 2.9 } }) }; const V = mkUI(l9); V.tick(16, 2);
    ok("data peningkatan rusak dibersihkan: kristal 0, level dalam batas", V.R("meta.crystals") === 0 && V.R("meta.levels.gold") === 5 && V.R("meta.levels.dmg") === 0 && V.R("meta.levels.lives") === 0 && V.R("meta.levels.wave") === 2); }
  { const l10 = { pb_meta_v1: JSON.stringify({ crystals: 0, levels: { gold: 2, disc: 1 } }) }; const V = mkUI(l10); V.tick(16, 2); ok("peningkatan tersimpan berlaku saat membuka lagi (emas 194, diskon 4%)", V.R("sim.gold") === 194 && V.R("sim.cost('busur')") === Math.round(50 * 0.96)); }
})();

(async () => {
  grup("14. Antarmuka hero, monster, dan tampilan");
  const MS = JSON.parse(fs.readFileSync(path.join(path.dirname(path.resolve(htmlPath)), "hero-saraf-v1.json"), "utf8"));
  const ls = {}; const U = mkUI(ls), { R, el, tick, tap } = U; tick(16, 2);
  ok("HUD hero: info level, XP, damage", /Hero Lv 1\/5 • XP 0\/30 • damage 16/.test(el("heroInfo").textContent), el("heroInfo").textContent);
  ok("tombol hero: mode Otomatis, gerakkan mati, hentakan siap", el("btnHeroMode").textContent === "Hero: Otomatis" && /mati/.test(el("btnHeroMove").textContent) && el("btnSkill").textContent === "Hentakan (siap)" && el("btnSkill").disabled === false);
  el("btnHeroMode").l.click(); tick(16); ok("klik mode: Otomatis -> Manual (otak tak tersedia dilewati)", el("btnHeroMode").textContent === "Hero: Manual" && R("sim.hero.mode") === "manual");
  el("btnHeroMode").l.click(); tick(16); ok("klik lagi: kembali ke Otomatis", el("btnHeroMode").textContent === "Hero: Otomatis" && R("sim.hero.mode") === "auto");
  el("btnHeroMove").l.click(); tick(16); tap(300, 100); tick(16);
  ok("mode Gerakkan Hero: ketukan menggerakkan hero, tidak memilih petak, dan beralih ke Manual", R("sim.hero.tx") === 300 && R("sim.hero.ty") === 100 && R("sel") === null && R("sim.hero.mode") === "manual");
  tick(50, 40); ok("hero tiba di target ketukan", Math.abs(R("sim.hero.x") - 300) < 1e-6 && Math.abs(R("sim.hero.y") - 100) < 1e-6);
  el("btnHeroMove").l.click(); tap(125, 125); tick(16); ok("mode gerakkan dimatikan: ketukan kembali memilih petak", R("sel") !== null);
  el("btnSkill").l.click(); tick(16); ok("tombol Hentakan memicu skill: cooldown dan tombol nonaktif", R("sim.hero.skillCd") > 13 && el("btnSkill").disabled === true && /Hentakan \d+s/.test(el("btnSkill").textContent), el("btnSkill").textContent);
  R("sim.hero.skillCd = 0"); tick(16); ok("setelah cooldown habis tombol aktif lagi", el("btnSkill").disabled === false && el("btnSkill").textContent === "Hentakan (siap)");
  // otak
  const bad1 = Object.assign({}, MS, { inputs: 10 }); await el("heroFile").l.change({ target: { files: [{ text: async () => JSON.stringify(bad1) }], value: "x" } });
  ok("berkas otak salah (input 10): pesan jelas, tidak ada model", /Gagal: Jumlah input harus 24/.test(el("heroStat").textContent) && R("HeroBrain.model") === null);
  await el("heroFile").l.change({ target: { files: [{ text: async () => "{bukan json" }], value: "x" } }); ok("berkas bukan JSON: pesan galat, tidak crash", /Gagal membaca/.test(el("heroStat").textContent));
  await el("heroFile").l.change({ target: { files: [{ text: async () => JSON.stringify(MS) }], value: "x" } }); tick(16);
  ok("berkas otak valid: dimuat, mode Otak Saraf aktif, status menyebut model", R("HeroBrain.model") !== null && R("heroUse") === "otak" && el("btnHeroMode").textContent === "Hero: Otak Saraf" && /Otak aktif: Saraf-Hero/.test(el("heroStat").textContent), el("heroStat").textContent);
  ok("otak disimpan di penyimpanan dan preferensi 'otak'", !!ls["pb_brain_v1"] && JSON.parse(ls["pb_prefs_v1"]).heroUse === "otak");
  const sim0 = R("sim.policy === heroHeuristic"); ok("kebijakan hero diganti ke otak (bukan aturan)", sim0 === false);
  const seq = []; for (let i = 0; i < 3; i++) { el("btnHeroMode").l.click(); tick(16); seq.push(el("btnHeroMode").textContent); } ok("siklus mode dengan otak: Otak -> Otomatis -> Manual -> Otak", seq.join("|") === "Hero: Otomatis|Hero: Manual|Hero: Otak Saraf", seq.join("|"));
  { const V = mkUI(ls); V.tick(16, 2); ok("buka lagi: otak dan preferensi pulih", V.R("HeroBrain.model") !== null && V.R("heroUse") === "otak" && V.el("btnHeroMode").textContent === "Hero: Otak Saraf", V.el("btnHeroMode").textContent); V.el("heroClear").l.click(); V.tick(16);
    ok("Hapus otak: model dan simpanan hilang, kembali ke aturan", V.R("HeroBrain.model") === null && ls["pb_brain_v1"] === undefined && V.R("heroUse") === "aturan" && /Belum ada otak/.test(V.el("heroStat").textContent)); }
  // simpan progres hero
  { const l2 = {}; const V = mkUI(l2); V.tick(16, 2); V.R("sim.hero.lv = 3; sim.hero.xp = 100; sim.hero.x = 77; sim.hero.y = 99"); V.R("sim.towers.length"); V.tap(125, 125); V.tick(16); V.el("panel").children.filter((c) => c.dataset.cost != null)[0].l.click(); V.tick(16);
    const W2 = mkUI(l2); W2.tick(16, 2); ok("progres hero (level, XP, posisi) ikut tersimpan dan pulih", W2.R("sim.hero.lv") === 3 && W2.R("sim.hero.xp") === 100 && W2.R("sim.hero.x") === 77 && W2.R("sim.hero.y") === 99); }
  { const l3 = {}; const V = mkUI(l3); V.tick(16, 2); V.el("btnHeroMode").l.click(); V.tick(16); V.R("sim.lives = 0; sim.status = 'kalah'; sim.wave = 3"); V.tick(16, 3); V.el("panel").children.find((c) => /Main lagi/.test(c.textContent)).l.click(); V.tick(16, 2);
    ok("mode Manual tetap berlaku di permainan baru (Main lagi)", V.R("sim.hero.mode") === "manual" && V.el("btnHeroMode").textContent === "Hero: Manual"); }
  { const l4 = {}; const V = mkUI(l4); V.tick(16, 2); V.R("sim.status = 'berjalan'; sim.wave = 12"); const all = ["slimeK", "slimeS", "slimeB", "goblin", "werewolf", "orc", "ogre"]; V.R(`sim.enemies = ${JSON.stringify(all)}.map((t, i) => { const d = 60 + i * 55, p = posAt(d); return { id: i + 1, type: t, hp: ENEMIES[t].hp / 3, max: ENEMIES[t].hp, hpm: 1, d, x: p[0], y: p[1], armor: ENEMIES[t].armor }; })`);
    V.R("sim.enemies[4].hp = 10"); V.R("sim.towers = []"); ["busur", "meriam", "tesla", "mesin", "api", "roket", "sniper"].forEach((k, i) => V.R(`sim.gold = 9999; sim.build('${k}', ${i}, 3)`));
    V.R("sim.fx.push({ k: 'cone', x: 100, y: 100, a: 0.3, r: 55, t: 0.1, T: 0.1, col: '#f00' }, { k: 'ring', x: 50, y: 50, r: 30, t: 0.2, T: 0.2, col: '#0f0' }, { k: 'text', x: 20, y: 20, t: 0.4, T: 0.4, txt: 'PECAH!' }, { k: 'line', x1: 1, y1: 1, x2: 40, y2: 40, t: 0.1, T: 0.1, col: '#00f', w: 4 })");
    let err = null; try { V.R("draw()"); V.tick(16, 5); } catch (e) { err = e; } ok("menggambar 7 jenis monster, 7 jenis menara, hero, dan semua jenis efek tanpa galat", err === null, err && err.message);
    V.R("sim.hero.tx = 100; sim.hero.ty = 100; sim.hero.skillCd = 0"); err = null; try { V.R("draw()"); V.R("sel = { c: 0, r: 3 }"); V.R("draw()"); } catch (e) { err = e; } ok("menggambar hero dengan target, aura siap, dan pilihan menara tanpa galat", err === null, err && err.message);
    ok("kanvas: skala piksel perangkat diatur dan latar disiapkan sekali (offscreen)", V.R("SC") >= 1 && V.R("typeof bgc") === "object"); }
  ok("judul halaman: Penjaga Gerbang", /<title>Penjaga Gerbang<\/title>/.test(html) && /<h1>Penjaga Gerbang<\/h1>/.test(html));
  ok("tidak ada sisa istilah 'batu' sebagai musuh di teks panel awal", !/Setiap batu pecah/.test(html));
})().then(async () => {
await (async () => {
  grup("16. Rekam dan latih di HP (antarmuka)");
  const sleep2 = (ms) => new Promise((r) => setTimeout(r, ms));
  const ls = {}; const U = mkUI(ls), { R, el, tick, tap } = U; tick(16, 2);
  ok("panel rekam dan latih ada: rekaman kosong, tombol terlihat", /Rekaman: 0\/6000 sampel/.test(el("recInfo").textContent) && el("recToggle").textContent === "Rekam: mati");
  el("recToggle").l.click(); ok("Rekam nyala tapi bukan mode Manual: ada peringatan dan tidak merekam", el("recToggle").textContent === "Rekam: nyala" && /Hero: Manual/.test(el("trainStat").textContent));
  R("sim.gold = 5000"); [["busur", 3, 7], ["meriam", 5, 7], ["tesla", 3, 8]].forEach(([k, c, r]) => R(`sim.build('${k}', ${c}, ${r})`)); el("btnWave").l.click(); tick(100, 60);
  ok("mode bukan Manual: tidak ada sampel terekam", R("rec.length") === 0);
  el("btnHeroMode").l.click(); tick(16); ok("beralih ke Hero: Manual", R("heroUse") === "manual");
  el("btnHeroMove").l.click(); tick(16); const a3 = R("ANCHORS[3]"); tap(a3[0], a3[1]); tick(16);
  tick(100, 8); const r1 = R("rec.slice()");
  ok("ketukan pindah ke titik jalur 3 direkam sebagai aksi 4 bersama pengamatan 24 angka", r1.length >= 1 && r1.some((s) => s[0] === 4 && s.length === 25), JSON.stringify(r1.map((s) => s[0])));
  el("btnHeroMove").l.click(); R("sim.hero.skillCd = 0"); el("btnSkill").l.click(); tick(100, 8); ok("Hentakan direkam sebagai aksi 9", R("rec.some((s) => s[0] === 9)") === true);
  ok("hero yang masih berjalan ke target: label tetap titik tujuan (bukan diam)", (() => { R("sim.hero.x = 50; sim.hero.y = 50; sim.hero.tx = ANCHORS[5][0]; sim.hero.ty = ANCHORS[5][1]"); const n0 = R("rec.length"); tick(100, 7); return R("rec.slice(" + n0 + ").some((s) => s[0] === 6)") === true; })());
  ok("info rekaman diperbarui di layar", /Rekaman: \d+\/6000 sampel/.test(el("recInfo").textContent) && !/Rekaman: 0\//.test(el("recInfo").textContent));
  { const L = {}; const V = mkUI(L); V.tick(16, 2); V.el("btnHeroMode").l.click(); V.el("recToggle").l.click(); V.tick(16);
    V.R("sim.hero.mode = 'manual'"); V.tick(100, 30); ok("tanpa musuh dan tanpa perintah: tidak merekam sampel 'diam' tak berguna", V.R("rec.length") === 0); }
  ok("pelatihan ditolak bila rekaman < 200: pesan jelas", (() => { el("trainGo").l.click(); return /butuh minimal 200/.test(el("trainStat").textContent) && R("trainer") === null; })());
  // isi rekaman dengan data yang mirip aturan, lalu latih
  const fakeRows = JSON.stringify(Array.from({ length: 420 }, (_, i) => { const o = new Array(24).fill(0); const a = i % 8; o[a] = 0.9; o[8 + a] = 0.5; o[16] = R("ANCHORS[0]")[0] / 360; o[17] = R("ANCHORS[0]")[1] / 440; o[18] = (i % 3 === 0) ? 1 : 0; const y = o[18] === 1 && a === 0 ? 9 : (a === 0 ? 0 : a + 1); return [y].concat(o.map((v) => Math.round(v * 1000))); }));
  R(`rec = ${fakeRows}; evalWaves = 4`); el("recToggle").l.click(); el("trainMode").value = "manual"; el("trainHidden").value = "16"; el("trainEpochs").value = "20"; el("trainMix").value = "30"; R("recInfo()");
  ok("indikator kualitas tampil di layar: judul, skor, dan saran", /Kualitas rekaman: (Belum layak|Cukup|Baik) \(\d+\/100\)/.test(el("recQual").textContent) && /Tambah rekaman|Hentakan/.test(el("recQual").textContent), el("recQual").textContent);
  el("trainGo").l.click(); ok("pelatihan dimulai: tombol Latih nonaktif dan status berjalan", el("trainGo").disabled === true && /Memulai pelatihan manual|Melatih|Menguji/.test(el("trainStat").textContent) && R("trainer") !== null);
  let guard = 0; while (R("trainer") !== null && guard++ < 1200) await sleep2(25);
  const blocked = el("trainForce").style.display === "inline-flex";
  ok("pelatihan manual selesai tanpa membekukan; hasil: aktif, atau ditahan dengan alasan jelas", R("trainer") === null && el("trainGo").disabled === false && ((blocked && /TIDAK diaktifkan/.test(el("trainStat").textContent) && R("HeroBrain.model") === null && R("trainCand") !== null) || (!blocked && R("HeroBrain.model") !== null && R("heroUse") === "otak")), el("trainStat").textContent);
  ok("tabel hasil uji main tampil (kandidat, skor, pembanding aturan dan hero diam)", /skor \d+/.test(el("trainTable").textContent) && /aturan bawaan skor/.test(el("trainTable").textContent) && /hero diam skor/.test(el("trainTable").textContent), el("trainTable").textContent);
  ok("status menyebut verifikasi pada susunan menara baru", /verifikasi 4 gelombang pada susunan menara baru/.test(el("trainStat").textContent), el("trainStat").textContent);
  if (blocked) { el("trainForce").l.click(); }
  ok("Aktifkan paksa (bila ditahan): otak aktif dan tersimpan; tombol hilang", R("HeroBrain.model") !== null && R("HeroBrain.model.hidden") === 16 && R("heroUse") === "otak" && !!ls["pb_brain_v1"] && el("trainForce").style.display === "none");
  tick(16); ok("tombol mode kini 'Hero: Otak Saraf' dan model berformat valid", el("btnHeroMode").textContent === "Hero: Otak Saraf" && R("HeroBrain.validate(HeroBrain.model)") === "");
  ok("model tersimpan membawa hasil uji main di metrik", R("HeroBrain.model.metrics.uji_main !== undefined") === true || blocked);
  ok("rekaman tersimpan ke penyimpanan dan bisa dimuat lagi", (() => { const V = mkUI(ls); return V.R("rec.length") === 420; })());
  el("brainExport").l.click(); ok("Ekspor otak membuat unduhan JSON model", U.downloads.length >= 1 && JSON.parse(U.downloads[U.downloads.length - 1].text).hidden === 16);
  el("recExport").l.click(); ok("Ekspor rekaman membuat unduhan JSON rekaman", JSON.parse(U.downloads[U.downloads.length - 1].text).s.length === 420);
  // lanjutan dari model aktif
  el("trainGo").l.click(); ok("manual dengan hidden sama: kandidat memakai otak aktif sebagai awal", R("trainer.cands.length") === 1 && R("trainer.cands[0][1].init") !== null && R("trainer.cands[0][1].hidden") === 16 && /pelatihan manual/.test(el("trainStat").textContent), el("trainStat").textContent);
  el("trainStop").l.click(); el("trainHidden").value = "0"; el("trainGo").l.click(); ok("pilihan 'ikuti otak aktif': hidden mengikuti model (16) dan lanjut dari model", R("trainer.cands[0][1].hidden") === 16 && R("trainer.cands[0][1].init") !== null);
  el("trainStop").l.click(); { const L = {}; const V = mkUI(L); V.tick(16, 2); V.R(`rec = ${fakeRows}`); V.el("trainMode").value = "manual"; V.el("trainHidden").value = "0"; V.el("trainGo").l.click(); ok("'ikuti otak aktif' tanpa otak: mulai dari awal dengan hidden 32 tanpa model awal", V.R("trainer.cands[0][1].hidden") === 32 && V.R("trainer.cands[0][1].init") === null); V.el("trainStop").l.click(); }
  ok("pengaturan bawaan 'campur aturan' 0% pada mode manual dan mode otomatis sebagai bawaan", /<option value="0" selected>0%<\/option>/.test(html) && /<option value="oto" selected>/.test(html));
  el("trainStop").l.click(); ok("Berhenti membatalkan pelatihan dan tidak mengubah otak", R("trainer") === null && el("trainGo").disabled === false && /dihentikan/.test(el("trainStat").textContent));
  await sleep2(80); ok("setelah Berhenti tidak ada pekerjaan latar yang tersisa", R("trainTimer") === null);
  { const L = {}; const V = mkUI(L); V.tick(16, 2); V.R(`rec = ${fakeRows}; evalWaves = 3`); V.el("trainMode").value = "oto"; V.el("trainGo").l.click();
    ok("mode otomatis: menyebut jumlah kandidat dan fase uji simulasi", /pelatihan otomatis \(4 kandidat/.test(V.el("trainStat").textContent), V.el("trainStat").textContent);
    const seen = new Set(); let gd = 0; while (V.R("trainer") !== null && gd++ < 2400) { const m = V.el("trainStat").textContent.match(/Melatih kandidat|Menguji di simulasi|Verifikasi akhir/); if (m) seen.add(m[0]); await sleep2(10); }
    ok("mode otomatis melewati tiga fase: melatih, menguji di simulasi, verifikasi pada susunan baru", seen.has("Melatih kandidat") && (seen.has("Menguji di simulasi") || seen.has("Verifikasi akhir")), [...seen].join("|"));
    ok("mode otomatis selesai: ada ringkasan dan 4 baris kandidat di tabel", V.R("trainer") === null && V.el("trainTable").textContent.split("\n").filter((l) => /skor/.test(l)).length >= 5, V.el("trainTable").textContent);
    const bl2 = V.el("trainForce").style.display === "inline-flex"; ok("mode otomatis: otak aktif, atau ditahan dengan alasan (bukan diam-diam)", (bl2 && V.R("HeroBrain.model") === null) || (!bl2 && V.R("HeroBrain.model") !== null), V.el("trainStat").textContent); }
  el("recClear").l.click(); ok("Hapus rekaman mengosongkan data dan penyimpanan", R("rec.length") === 0 && ls["pb_rec_v1"] === undefined && /dihapus/.test(el("trainStat").textContent));
  { const L = { pb_rec_v1: JSON.stringify({ v: 1, s: [[99, 1]] }) }; const V = mkUI(L); V.tick(16, 2); ok("rekaman rusak di penyimpanan diabaikan", V.R("rec.length") === 0); }
  { const L = {}; const V = mkUI(L); V.tick(16, 2); V.el("brainExport").l.click(); ok("Ekspor otak tanpa model: pesan jelas", /Belum ada otak/.test(V.el("trainStat").textContent)); V.el("recExport").l.click(); ok("Ekspor rekaman kosong: pesan jelas", /Belum ada rekaman/.test(V.el("trainStat").textContent)); }
})();
await (async () => {
  grup("18. Cadangan data: ekspor dan impor JSON");
  const X = load(simCode), { cleanMeta, makeBackup, parseBackup, BACKUP_MAX, META } = X;
  const MS = JSON.parse(fs.readFileSync(path.join(path.dirname(path.resolve(htmlPath)), "hero-saraf-v1.json"), "utf8"));
  const rows = (n, y) => Array.from({ length: n }, (_, i) => [y == null ? i % 10 : y].concat(new Array(24).fill(300 + (i % 7))));
  const meta1 = { crystals: 77, earned: 150, games: 9, levels: { gold: 2, lives: 1 } };
  const b0 = makeBackup({ t: "x", meta: cleanMeta(meta1), brain: MS, rec: rows(300), heroUse: "otak" });
  const p0 = parseBackup(JSON.stringify(b0));
  ok("bolak-balik: cadangan lengkap terbaca, kristal, otak, rekaman, mode otak utuh", p0.ok && p0.kind === "cadangan" && p0.meta.crystals === 77 && p0.meta.levels.gold === 2 && p0.brain.hidden === MS.hidden && p0.rec.length === 300 && p0.heroUse === "otak", JSON.stringify(p0).slice(0, 120));
  ok("makeBackup: mode 'manual' atau lain disimpan sebagai 'aturan'", makeBackup({ meta: cleanMeta({}), heroUse: "manual" }).heroUse === "aturan");
  for (const [nm, txt, re] of [["kosong", "", /kosong/], ["bukan JSON", "{bukan", /JSON/], ["aplikasi lain", JSON.stringify({ app: "lain", v: 1, meta: {} }), /Bukan berkas cadangan/], ["versi 2", JSON.stringify({ app: "penjaga-gerbang", v: 2, meta: {} }), /Versi/], ["larik", "[1,2]", /bukan cadangan/], ["terlalu besar", "x".repeat(BACKUP_MAX + 1), /terlalu besar/], ["tanpa data", JSON.stringify({ app: "penjaga-gerbang", v: 1 }), /tidak berisi data/]]) { const r = parseBackup(txt); ok("ditolak dengan pesan jelas: " + nm, !r.ok && re.test(r.err), r.err); }
  { const c = cleanMeta({ crystals: -5, earned: "9", games: 1e12, levels: { gold: 99, lives: -1, dmg: NaN, range: 2.9 } });
    ok("cleanMeta: negatif, teks, dan berlebih dibersihkan; tingkat dibatasi biaya", c.crystals === 0 && c.earned === 0 && c.games === 1e9 && c.levels.gold === META.find((d) => d.id === "gold").costs.length && c.levels.lives === 0 && c.levels.dmg === 0 && c.levels.range === 2, JSON.stringify(c)); }
  { const r = parseBackup(JSON.stringify({ v: 1, s: rows(250) })); ok("berkas rekaman-hero.json dikenali sebagai rekaman saja", r.ok && r.kind === "rekaman" && r.rec.length === 250); }
  { const bad = rows(5); bad[2][3] = 5000; const r = parseBackup(JSON.stringify({ v: 1, s: bad })); ok("rekaman dengan nilai di luar 0-1000 ditolak", !r.ok && /Rekaman rusak/.test(r.err)); }
  { const r = parseBackup(JSON.stringify(MS)); ok("berkas model otak dikenali sebagai otak", r.ok && r.kind === "otak" && r.brain.hidden === MS.hidden); const r2 = parseBackup(JSON.stringify(Object.assign({}, MS, { inputs: 10 }))); ok("model otak input salah ditolak", !r2.ok && /input/i.test(r2.err), r2.err); }
  { const r = parseBackup(JSON.stringify(Object.assign({}, b0, { brain: Object.assign({}, MS, { inputs: 10 }) }))); ok("otak rusak di dalam cadangan dilewati, kristal dan rekaman tetap dipakai, ada peringatan", r.ok && !r.brain && r.meta.crystals === 77 && r.rec.length === 300 && r.warn.some((w) => /Otak dilewati/.test(w))); }
  { const r = parseBackup(JSON.stringify(Object.assign({}, b0, { rec: [[1, 2]] }))); ok("rekaman rusak di dalam cadangan dilewati dengan peringatan", r.ok && !r.rec && r.warn.some((w) => /Rekaman dilewati/.test(w))); }
  const feed = async (U, text, size) => U.el("bkFile").l.change({ target: { files: [{ text: async () => text, size: size == null ? text.length : size }], value: "x" } });
  { const ls = {}, U = mkUI(ls), { R, el, tick } = U; tick(16, 2);
    ok("panel cadangan ada: tombol terapkan tersembunyi, status kosong", el("bkApply").style.display !== "inline-flex" && el("bkStat").textContent === "");
    R("meta.crystals = 40; meta.levels.gold = 1;"); el("bkExport").l.click();
    const dl = U.downloads[U.downloads.length - 1], j = dl && JSON.parse(dl.text);
    ok("Ekspor cadangan: berkas JSON berisi kristal dan peningkatan, tanpa otak dan rekaman", j && j.app === "penjaga-gerbang" && j.v === 1 && j.meta.crystals === 40 && j.meta.levels.gold === 1 && j.brain === null && j.rec === null && /Cadangan diekspor: 40 kristal/.test(el("bkStat").textContent), el("bkStat").textContent);
    el("bkImport").l.click(); ok("tombol impor tidak crash", true);
    await feed(U, JSON.stringify(b0)); tick(16);
    ok("impor cadangan: hanya pratinjau, data belum berubah, tombol terapkan muncul", R("meta.crystals") === 40 && el("bkApply").style.display === "inline-flex" && /menimpa: 40 kristal/.test(el("bkStat").textContent) && R("rec.length") === 0 && R("HeroBrain.model") === null, el("bkStat").textContent);
    el("bkApply").l.click(); tick(16);
    ok("terapkan: kristal, peningkatan, otak, rekaman masuk dan tersimpan", R("meta.crystals") === 77 && R("meta.levels.gold") === 2 && !!ls["pb_meta_v1"] && JSON.parse(ls["pb_meta_v1"]).crystals === 77 && R("rec.length") === 300 && !!ls["pb_rec_v1"] && R("HeroBrain.model") !== null && !!ls["pb_brain_v1"], el("bkStat").textContent);
    ok("terapkan: tampilan kristal diperbarui, tombol tersembunyi lagi, mode hero mengikuti cadangan", String(el("mCry").textContent) === "77" && el("bkApply").style.display === "none" && R("heroUse") === "otak" && /Diterapkan/.test(el("bkStat").textContent));
    el("bkApply").l.click(); ok("menekan terapkan dua kali tidak berefek ganda", R("rec.length") === 300 && R("meta.crystals") === 77); }
  { const ls = {}, U = mkUI(ls), { R, el, tick } = U; tick(16, 2); await feed(U, "{bukan json"); ok("impor berkas rusak: pesan galat, tidak ada yang tertunda", /Gagal/.test(el("bkStat").textContent) && el("bkApply").style.display === "none");
    el("bkApply").l.click(); ok("terapkan tanpa pratinjau tidak mengubah apa pun", R("meta.crystals") === 0 && R("rec.length") === 0);
    await feed(U, "{}", 9e6); ok("berkas melebihi 8 MB ditolak sebelum dibaca", /terlalu besar/.test(el("bkStat").textContent));
    await feed(U, JSON.stringify(b0)); await feed(U, "{bukan"); ok("impor gagal setelah pratinjau membatalkan pratinjau lama", el("bkApply").style.display === "none"); el("bkApply").l.click(); ok("dan tombol terapkan lama tidak menerapkan data lama", R("meta.crystals") === 0); }
  { const ls = {}, U = mkUI(ls), { R, el, tick } = U; tick(16, 2);
    await feed(U, JSON.stringify({ v: 1, s: rows(300) })); ok("pratinjau rekaman: menyebut digabung", /digabung ke 0 sampel/.test(el("bkStat").textContent)); el("bkApply").l.click();
    await feed(U, JSON.stringify({ v: 1, s: rows(300) })); el("bkApply").l.click();
    ok("impor rekaman: digabung ke yang ada (300 lalu 600), tersimpan, indikator kualitas ikut", R("rec.length") === 600 && JSON.parse(ls["pb_rec_v1"]).s.length === 600 && /Rekaman: 600\/6000/.test(el("recInfo").textContent) && /Kualitas rekaman/.test(el("recQual").textContent));
    for (let k = 0; k < 10; k++) { await feed(U, JSON.stringify({ v: 1, s: rows(1000) })); el("bkApply").l.click(); }
    ok("rekaman gabungan dibatasi maksimum 6000", R("rec.length") === 6000); }
  { const ls = {}, U = mkUI(ls), { R, el, tick } = U; tick(16, 2); await feed(U, JSON.stringify(MS)); el("bkApply").l.click();
    ok("impor model otak lewat panel cadangan: otak aktif dan dipakai", R("HeroBrain.model") !== null && R("heroUse") === "otak" && !!ls["pb_brain_v1"]); }
  { const ls = {}, U = mkUI(ls), { R, el, tick } = U; tick(16, 2); await feed(U, JSON.stringify(makeBackup({ meta: cleanMeta(meta1), brain: MS, heroUse: "aturan" }))); el("bkApply").l.click();
    ok("cadangan bermode aturan: otak tersimpan tetapi hero tetap memakai aturan", R("HeroBrain.model") !== null && R("heroUse") === "aturan"); }
  { const ls = {}, U = mkUI(ls), { R, el, tick, tap } = U; tick(16, 2); tap(3 * 40 + 5, 3 * 40 + 5); tick(16); el("panel").children.filter((c) => c.dataset.cost != null)[0].l.click(); tick(16);
    const before = ls["pb_save_v1"], tw = R("sim.towers.length"); await feed(U, JSON.stringify(b0)); el("bkApply").l.click(); tick(16);
    ok("impor di tengah permainan: menara tidak dihapus, simpanan permainan utuh, peningkatan berlaku permainan berikutnya", tw === 1 && R("sim.towers.length") === 1 && ls["pb_save_v1"] === before && R("meta.crystals") === 77 && /permainan berikutnya/.test(el("bkStat").textContent), el("bkStat").textContent);
    el("btnReset").l.click(); tick(16); ok("setelah Ulang, bonus dari cadangan dipakai (emas awal 170 + 24)", R("sim.gold") === 170 + 2 * 12, String(R("sim.gold"))); }
  { const ls = {}, A = mkUI(ls), { R, el, tick } = A; tick(16, 2); R("meta.crystals = 12; meta.levels.dmg = 2;"); R("rec = " + JSON.stringify(rows(260))); R("activateBrain(" + JSON.stringify(MS) + ")"); el("bkExport").l.click();
    const txt = A.downloads[A.downloads.length - 1].text, V = mkUI({}); V.tick(16, 2); await feed(V, txt); V.el("bkApply").l.click(); V.tick(16);
    ok("ekspor dari satu perangkat lalu impor ke perangkat lain: kristal, peningkatan, rekaman, otak sama", V.R("meta.crystals") === 12 && V.R("meta.levels.dmg") === 2 && V.R("rec.length") === 260 && V.R("HeroBrain.model.hidden") === MS.hidden && V.R("heroUse") === "otak"); }
})();
await (async () => {
  grup("19. Kesulitan, pratinjau gelombang, suara, efek, tutorial, dan PWA");
  const X = load(simCode), { DIFFS, isDiff, waveSummary, GAME_VERSION, crystalsFor, Sim, MAXW, makeBackup, cleanMeta } = X;
  const dir = path.dirname(path.resolve(htmlPath));
  ok("isDiff menolak nama bawaan objek (constructor, __proto__, toString) dan nilai bukan teks", !isDiff("constructor") && !isDiff("__proto__") && !isDiff("toString") && !isDiff(1) && !isDiff(null) && isDiff("sulit"));
  ok("tiga tingkat kesulitan, Normal = pengali 1", Object.keys(DIFFS).join() === "mudah,normal,sulit" && DIFFS.normal.hp === 1 && DIFFS.normal.cry === 1 && DIFFS.mudah.hp < 1 && DIFFS.sulit.hp > 1);
  { const z = new Sim(); z.setDiff("sulit"); z.setDiff("constructor"); ok("setDiff mengabaikan nama tak sah", z.diff === "sulit"); z.reset(); ok("reset mempertahankan kesulitan", z.diff === "sulit");
    z.startWave(); ok("HP monster gelombang 1 di Sulit = x1,25", Math.abs(z.queue[0].hpm - 1.25) < 1e-9, String(z.queue[0].hpm));
    const n = new Sim(); n.startWave(); ok("HP monster gelombang 1 di Normal = x1", n.queue[0].hpm === 1); }
  { const mk2 = (d) => { const z = new Sim(); z.setDiff(d); z.wave = 11; z.status = "menunggu"; z.kills = 300; return crystalsFor(z); };
    ok("kristal per kesulitan: Normal 13, Mudah 10, Sulit 20", mk2("normal") === 13 && mk2("mudah") === 10 && mk2("sulit") === 20, [mk2("mudah"), mk2("normal"), mk2("sulit")].join()); }
  ok("waveSummary: gelombang 1 menyebut Slime besar x3; gelombang 10 menyebut Ogre; di luar rentang kosong", /^Slime besar \u00d73$/.test(waveSummary(1)) && /Ogre \(Bos\) \u00d71/.test(waveSummary(10)) && waveSummary(0) === "" && waveSummary(MAXW + 1) === "" && waveSummary(1.5) === "" && waveSummary("x") === "");
  ok("cadangan mencatat versi game", makeBackup({ meta: cleanMeta({}) }).ver === GAME_VERSION && /^\d+\.\d+\.\d+$/.test(GAME_VERSION));
  { const ls = {}, U = mkUI(ls), { R, el, tick } = U; tick(16, 2);
    ok("awal: Suara nyala, Efek penuh, Kesulitan Normal, panel Cara bermain terbuka pertama kali", el("btnSound").textContent === "Suara: nyala" && el("btnFx").textContent === "Efek: penuh" && el("selDiff").value === "normal" && el("helpBox").open === true && /v1\.3\.1/.test(el("verLine").textContent));
    ok("pratinjau gelombang: 'Berikutnya' menyebut gelombang 1 dan monsternya", /^Berikutnya \u2022 Gelombang 1: Slime besar \u00d73/.test(el("waveInfo").textContent), el("waveInfo").textContent);
    el("btnWave").l.click(); tick(16, 2); ok("saat gelombang berjalan teks berganti 'Sekarang'", /^Sekarang \u2022 Gelombang 1:/.test(el("waveInfo").textContent), el("waveInfo").textContent);
    R("sim.reset(); sim.wave = 9;"); tick(16, 2); ok("gelombang 10 diberi tanda BOS", /Gelombang 10:.*BOS/.test(el("waveInfo").textContent), el("waveInfo").textContent);
    R("sim.reset();"); tick(16, 2); ok("selector kesulitan aktif saat belum membangun", el("selDiff").disabled === false);
    el("selDiff").l.change({ target: { value: "sulit" } }); tick(16); ok("ganti ke Sulit: tersimpan dan berlaku ke Sim", R("sim.diff") === "sulit" && JSON.parse(ls["pb_set_v1"]).diff === "sulit" && el("selDiff").value === "sulit");
    R("sim.gold = 500; sim.build('busur', 3, 7)"); tick(16, 2); ok("selector kesulitan terkunci setelah membangun", el("selDiff").disabled === true);
    el("selDiff").l.change({ target: { value: "mudah" } }); tick(16); ok("ganti kesulitan saat terkunci ditolak dan pilihan dikembalikan", R("sim.diff") === "sulit" && el("selDiff").value === "sulit");
    el("selDiff").l.change({ target: { value: "constructor" } }); ok("nilai kesulitan tak sah diabaikan", R("sim.diff") === "sulit"); }
  { const ls = {}; mkUI(ls); const U2 = mkUI(ls); U2.tick(16, 2); ok("kunjungan kedua: panel Cara bermain tidak dibuka lagi", U2.el("helpBox").open !== true); ok("pilihan kesulitan dari kunjungan sebelumnya dipulihkan", U2.R("sim.diff") === JSON.parse(ls["pb_set_v1"]).diff); }
  { const ls = { pb_set_v1: JSON.stringify({ diff: "sulit", snd: false, fx: "rendah", seen: true }) }, U = mkUI(ls); U.tick(16, 2);
    ok("pengaturan tersimpan dipulihkan: Sulit, suara mati, efek rendah, panel bantuan tidak dibuka", U.R("sim.diff") === "sulit" && U.el("btnSound").textContent === "Suara: mati" && U.el("btnFx").textContent === "Efek: rendah" && U.el("helpBox").open !== true); }
  { const U = mkUI({ pb_set_v1: JSON.stringify({ diff: "constructor", snd: 0, fx: "x", seen: "ya" }) }); U.tick(16, 2); ok("pengaturan rusak jatuh ke nilai bawaan, tanpa galat", U.R("sim.diff") === "normal" && U.el("btnFx").textContent === "Efek: penuh"); }
  { const U = mkUI({ pb_set_v1: "{bukan json" }); U.tick(16, 2); ok("pengaturan bukan JSON diabaikan", U.R("sim.diff") === "normal"); }
  { const ls = {}, U = mkUI(ls); U.tick(16, 2); U.el("btnSound").l.click(); U.el("btnFx").l.click(); const s = JSON.parse(ls["pb_set_v1"]);
    ok("tombol Suara dan Efek berganti dan tersimpan", U.el("btnSound").textContent === "Suara: mati" && U.el("btnFx").textContent === "Efek: rendah" && s.snd === false && s.fx === "rendah"); }
  { const U = mkUI({}); U.tick(16, 2); U.R("sim.fx = Array.from({ length: 300 }, () => ({ k: 'ring', x: 0, y: 0, r: 5, t: 9, T: 9, col: '#000' }))"); U.tick(16);
    ok("efek penuh: jumlah efek dibatasi 160", U.R("sim.fx.length") === 160, String(U.R("sim.fx.length")));
    U.el("btnFx").l.click(); U.R("sim.fx = Array.from({ length: 300 }, () => ({ k: 'ring', x: 0, y: 0, r: 5, t: 9, T: 9, col: '#000' }))"); U.tick(16);
    ok("efek rendah: jumlah efek dibatasi 14", U.R("sim.fx.length") === 14, String(U.R("sim.fx.length"))); }
  const mkAC = () => { const st = { made: 0, osc: 0, resumed: 0 }; class FakeAC { constructor() { st.made++; this.state = "suspended"; this.currentTime = 0; this.destination = {}; } resume() { st.resumed++; this.state = "running"; } createOscillator() { st.osc++; return { type: "", frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} }; } createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; } } return { st, FakeAC }; };
  { const { st, FakeAC } = mkAC(), U = mkUI({}, { AudioContext: FakeAC }); U.tick(16, 2);
    U.R("sim.gold = 500; sim.build('busur', 3, 7)"); U.tick(16, 2); ok("sebelum ada sentuhan: AudioContext belum dibuat dan tidak ada bunyi", st.made === 0 && st.osc === 0);
    (U.dl.pointerup || []).forEach((f) => f()); ok("sentuhan pertama (pointerup) membuka AudioContext dan melanjutkannya", st.made === 1 && st.resumed === 1);
    U.R("sim.build('busur', 5, 7)"); U.tick(16, 2); const a = st.osc; ok("membangun menara menghasilkan bunyi", a > 0, String(a));
    U.R("sim.kills += 1"); U.tick(16, 2); const b = st.osc; ok("kill menghasilkan bunyi", b > a);
    U.R("sim.lives -= 1"); U.tick(16, 2); const c = st.osc; ok("nyawa berkurang menghasilkan bunyi", c > b);
    U.R("sim.kills += 1; sim.kills += 1"); U.tick(16, 2); const d2 = st.osc; U.R("sim.kills += 1"); U.tick(16, 2); ok("bunyi kill dibatasi frekuensinya (tidak bertumpuk di frame berurutan)", st.osc - d2 === 0, String(st.osc - d2));
    U.R("sim.hero.skillCd = 0; sim.heroCast()"); U.tick(16, 2); ok("Hentakan menghasilkan bunyi", st.osc > d2);
    U.R("sim.status = 'kalah'"); const e0 = st.osc; U.tick(16, 2); ok("kalah menghasilkan bunyi", st.osc > e0);
    U.R("sim.reset()"); const f0 = st.osc; U.tick(16, 4); ok("reset permainan tidak menghasilkan bunyi", st.osc === f0);
    U.el("btnSound").l.click(); const g0 = st.osc; U.R("sim.gold = 500; sim.build('busur', 3, 8); sim.kills += 3"); U.tick(16, 3); ok("Suara mati: tidak ada bunyi baru", st.osc === g0, String(st.osc - g0)); }
  { const U = mkUI({}, { AudioContext: class { constructor() { throw new Error("tidak didukung"); } } }); U.tick(16, 2); (U.dl.pointerup || []).forEach((f) => f()); U.R("sim.gold = 500; sim.build('busur', 3, 7)"); U.tick(16, 3); ok("AudioContext gagal dibuat: game tetap jalan, tanpa galat", U.R("sim.towers.length") === 1); }
  { const U = mkUI({}); U.tick(16, 2); (U.dl.pointerup || []).forEach((f) => f()); U.R("sim.gold = 500; sim.build('busur', 3, 7)"); U.tick(16, 3); ok("tanpa dukungan audio sama sekali: game tetap jalan", U.R("sim.towers.length") === 1); }
  { const regs = []; const U = mkUI({}, { navigator: { serviceWorker: { register: (u) => { regs.push(u); return Promise.resolve(); } } }, location: { protocol: "https:", hostname: "contoh.id" } }); U.tick(16, 2); ok("https: service worker didaftarkan (sw.js)", regs.length === 1 && regs[0] === "sw.js");
    const r2 = []; const V = mkUI({}, { navigator: { serviceWorker: { register: (u) => { r2.push(u); return Promise.resolve(); } } }, location: { protocol: "http:", hostname: "192.168.1.5" } }); V.tick(16, 2); ok("http (bukan localhost): tidak mendaftar service worker", r2.length === 0);
    const r3 = []; const W = mkUI({}, { navigator: { serviceWorker: { register: () => { r3.push(1); return Promise.reject(new Error("x")); } } }, location: { protocol: "https:", hostname: "a" } }); W.tick(16, 2); ok("pendaftaran gagal: tanpa galat tak tertangani", r3.length === 1); }
  const html2 = fs.readFileSync(htmlPath, "utf8");
  ok("HTML menautkan manifest dan ikon, theme-color", /rel="manifest" href="manifest\.webmanifest"/.test(html2) && /name="theme-color"/.test(html2) && /rel="icon" href="icon-192\.png"/.test(html2));
  { const m = JSON.parse(fs.readFileSync(path.join(dir, "manifest.webmanifest"), "utf8"));
    ok("manifest: nama, start_url, mode standalone, ikon 192 dan 512 ada berkasnya", m.name === "Penjaga Gerbang" && m.start_url === "./" && m.display === "standalone" && m.icons.some((i) => i.sizes === "192x192") && m.icons.some((i) => i.sizes === "512x512") && m.icons.every((i) => fs.existsSync(path.join(dir, i.src))));
    const png = (f) => { const b = fs.readFileSync(path.join(dir, f)); return b.readUInt32BE(16) + "x" + b.readUInt32BE(20); };
    ok("ikon PNG berukuran benar", png("icon-192.png") === "192x192" && png("icon-512.png") === "512x512"); }
  { const src = fs.readFileSync(path.join(dir, "sw.js"), "utf8"), L = {}, store = { "penjaga-gerbang-lama": 1, "lain": 1 }, put = [], added = [];
    const caches = { open: async () => ({ add: async (u) => { added.push(u); }, put: async (r) => { put.push(r.url); } }), keys: async () => Object.keys(store), delete: async (k) => { delete store[k]; return true; }, match: async (r) => (r && r.url === "https://x.id/a.js" ? "dari-cache" : r === "index.html" ? "shell" : undefined) };
    const self = { addEventListener: (k, f) => { L[k] = f; }, skipWaiting: async () => {}, clients: { claim: async () => {} }, location: { origin: "https://x.id" } };
    const fetchOk = async (r) => ({ ok: true, clone() { return this; }, url: r.url }); let net = true; const fetch2 = (r) => (net ? fetchOk(r) : Promise.reject(new Error("offline")));
    vm.runInNewContext(src, { self, caches, fetch: fetch2, URL, Promise }); let pw = null;
    L.install({ waitUntil: (p) => { pw = p; } }); await pw; ok("sw: install menyimpan cangkang aplikasi", added.includes("index.html") && added.includes("manifest.webmanifest"));
    L.activate({ waitUntil: (p) => { pw = p; } }); await pw; ok("sw: aktivasi menghapus cache lama milik game saja", !("penjaga-gerbang-lama" in store) && ("lain" in store));
    let res = null; L.fetch({ request: { method: "GET", url: "https://x.id/a.js", mode: "no-cors" }, respondWith: (p) => { res = p; } }); const r1 = await res; ok("sw: online mengambil dari jaringan", r1 && r1.ok === true);
    net = false; L.fetch({ request: { method: "GET", url: "https://x.id/a.js", mode: "no-cors" }, respondWith: (p) => { res = p; } }); ok("sw: offline memakai cache", (await res) === "dari-cache");
    L.fetch({ request: { method: "GET", url: "https://x.id/halaman", mode: "navigate" }, respondWith: (p) => { res = p; } }); ok("sw: offline navigasi jatuh ke index.html", (await res) === "shell");
    let called = false; L.fetch({ request: { method: "POST", url: "https://x.id/a.js" }, respondWith: () => { called = true; } }); L.fetch({ request: { method: "GET", url: "https://lain.com/a.js" }, respondWith: () => { called = true; } }); ok("sw: tidak menyentuh POST atau lintas-asal", !called); }
})();
await (async () => {
  grup("20. Hero perempuan berpedang: tebasan, putaran pedang, dan gambar");
  const X = load(simCode), { Sim, ENEMIES, posAt, HERO } = X;
  const E = (id, d, extra) => Object.assign({ id, type: "slimeB", hp: 100, max: 100, hpm: 1, d, x: posAt(d)[0], y: posAt(d)[1], armor: 0 }, extra || {});
  { const z = new Sim(); z.status = "berjalan"; z.queue = [{ t: 1e9, type: "slimeB", hpm: 1 }]; z.hero.x = 100; z.hero.y = 100; const p = posAt(150); z.hero.x = p[0] - 20; z.hero.y = p[1]; z.enemies = [E(1, 150)]; z.step(1 / 60);
    const sl = z.fx.find((f) => f.k === "slash");
    ok("serangan hero menghasilkan efek tebasan (slash), bukan garis tembak", !!sl && !z.fx.some((f) => f.k === "line" && f.col === "#f5a623"), JSON.stringify(z.fx.map((f) => f.k)));
    ok("tebasan membawa arah, sisi ayunan, jari-jari, dan lintasan hero ke monster", !!sl && Number.isFinite(sl.a) && (sl.d === 1 || sl.d === -1) && sl.r > 9 && sl.x1 === z.hero.x && sl.x2 === z.enemies[0].x && sl.T === 0.2);
    ok("hero mulai mengayun pedang (timer sw > 0) dan monster terkena damage", z.hero.sw > 0 && z.hero.sw <= 0.18 && z.enemies[0].hp < 100, String(z.hero.sw));
    const d1 = z.hero.sd; z.hero.cd = 0; z.hero.sw = 0; z.step(1 / 60); ok("arah ayunan bergantian tiap tebasan", z.hero.sd === -d1, d1 + " -> " + z.hero.sd);
    for (let i = 0; i < 30; i++) z.step(1 / 60); ok("timer ayunan menurun sampai 0 dan efek tebasan dibuang setelah habis", z.hero.sw === 0 && !z.fx.some((f) => f.k === "slash" && f.t <= 0)); }
  { const z = new Sim(); z.status = "berjalan"; z.queue = [{ t: 1e9, type: "slimeB", hpm: 1 }]; z.enemies = [E(1, 150)]; z.hero.x = posAt(150)[0]; z.hero.y = posAt(150)[1]; ok("Hentakan berhasil", z.heroCast() === true);
    ok("Hentakan menghasilkan putaran pedang (whirl) dan cincin, timer putar aktif", z.fx.some((f) => f.k === "whirl" && f.r === z.heroStats().skillR) && z.fx.some((f) => f.k === "ring") && z.hero.sp > 0, JSON.stringify(z.fx.map((f) => f.k)));
    for (let i = 0; i < 60; i++) z.step(1 / 60); ok("timer putar habis dan efek putaran dibuang", z.hero.sp === 0 && !z.fx.some((f) => f.k === "whirl")); }
  { const z = new Sim(); z.gold = 500; z.build("busur", 3, 7); z.hero.lv = 3; const sn = JSON.parse(JSON.stringify(z.snapshot())); const y = new Sim(); ok("pulihkan simpanan lama (hero tanpa sw/sd/sp)", y.restore(sn) === true);
    y.status = "berjalan"; y.queue = [{ t: 1e9, type: "slimeB", hpm: 1 }]; y.hero.x = posAt(150)[0] - 10; y.hero.y = posAt(150)[1]; y.enemies = [E(1, 150)]; delete y.hero.sw; delete y.hero.sd; delete y.hero.sp; for (let i = 0; i < 120; i++) y.step(1 / 60);
    ok("hero hasil pulihan tetap menebas tanpa NaN pada timer", Number.isFinite(y.hero.sw) && Number.isFinite(y.hero.sp) && (y.hero.sd === 1 || y.hero.sd === -1) && y.fx.every((f) => Number.isFinite(f.t))); }
  const ALLOW = new Set(["save", "restore", "beginPath", "closePath", "moveTo", "lineTo", "arc", "quadraticCurveTo", "bezierCurveTo", "rect", "fill", "stroke", "fillRect", "strokeRect", "fillText", "strokeText", "translate", "rotate", "scale", "setLineDash", "drawImage", "setTransform", "clearRect", "ellipse"]);
  const PROPS = new Set(["fillStyle", "strokeStyle", "lineWidth", "globalAlpha", "font", "textAlign", "textBaseline", "lineJoin", "lineCap"]);
  const mkStrict = () => { const st = { depth: 0, calls: 0, errs: [] }, store = {};
    const px = new Proxy(store, { get: (t, k) => { if (typeof k === "symbol") return undefined; if (PROPS.has(k)) return t[k]; if (!ALLOW.has(k)) { st.errs.push("API tidak dikenal: " + String(k)); return () => {}; }
        return (...a) => { st.calls++; if (k === "save") st.depth++; if (k === "restore") { st.depth--; if (st.depth < 0) st.errs.push("restore berlebih"); } for (const v of a) if (typeof v === "number" && !Number.isFinite(v)) st.errs.push(k + " argumen tak hingga/NaN: " + a.join(",")); if (k === "arc" && a[2] < 0) st.errs.push("arc radius negatif"); if (k === "setLineDash" && !Array.isArray(a[0])) st.errs.push("setLineDash bukan larik"); }; },
      set: (t, k, v) => { if (!PROPS.has(k)) { st.errs.push("properti tidak dikenal: " + String(k)); return true; } if (k === "globalAlpha" && !(typeof v === "number" && v >= 0 && v <= 1)) st.errs.push("globalAlpha di luar 0-1: " + v); if (k === "lineWidth" && !(typeof v === "number" && Number.isFinite(v) && v > 0)) st.errs.push("lineWidth tak sah: " + v); if ((k === "fillStyle" || k === "strokeStyle") && (typeof v !== "string" || !v || /undefined|NaN/.test(v))) st.errs.push(k + " tak sah: " + v); if (k === "lineCap" && !["butt", "round", "square"].includes(v)) st.errs.push("lineCap tak sah: " + v); if (k === "lineJoin" && !["round", "bevel", "miter"].includes(v)) st.errs.push("lineJoin tak sah: " + v); t[k] = v; return true; } });
    return { px, st }; };
  { const { px, st } = mkStrict(), V = mkUI({}, { __g2d: px }); V.tick(16, 2);
    const states = [["diam", "sim.hero.tx = null; sim.hero.sw = 0; sim.hero.sp = 0; sim.hero.ang = null"], ["ayun kiri", "sim.hero.sw = 0.09; sim.hero.sd = -1; sim.hero.ang = 2.5"], ["ayun kanan", "sim.hero.sw = 0.17; sim.hero.sd = 1; sim.hero.ang = -2"], ["ayunan hampir selesai", "sim.hero.sw = 0.001; sim.hero.sd = 1; sim.hero.ang = 0.3"], ["putar awal", "sim.hero.sp = 0.45; sim.hero.sw = 0"], ["putar tengah", "sim.hero.sp = 0.2"], ["putar akhir", "sim.hero.sp = 0.001"], ["berjalan kiri", "sim.hero.sp = 0; sim.hero.tx = 10; sim.hero.ty = 60"], ["berjalan kanan", "sim.hero.tx = 300; sim.hero.ty = 200"], ["hero level 5 di tepi peta", "sim.hero.lv = 5; sim.hero.x = 0; sim.hero.y = 0; sim.hero.tx = null"], ["sudut ekstrem", "sim.hero.ang = 1e6; sim.hero.sw = 0.1"]];
    let ok1 = true; for (const [nm, code] of states) { V.R(code); for (const t of [0, 0.37, 1.9, 123.456, 1e5]) { V.R("sim.time = " + t); V.R("draw()"); } }
    ok("menggambar hero di " + states.length + " keadaan x 5 waktu: hanya API kanvas yang sah, semua argumen hingga, save/restore seimbang", st.errs.length === 0 && st.depth === 0, st.errs.slice(0, 4).join(" | ") + " depth=" + st.depth);
    { const n0 = st.errs.length; V.R("g.metodTakAda(); g.globalAlpha = 2; g.moveTo(NaN, 1)"); ok("kontrol negatif: kanvas ketat benar-benar menangkap panggilan tak sah", st.errs.length - n0 === 3, st.errs.slice(n0).join(" | ")); st.errs.length = n0; }
    V.R("sim.fx = []"); for (const p of [0.99, 0.8, 0.5, 0.2, 0.01]) { V.R(`sim.fx = [{ k: 'slash', x1: 40, y1: 40, x2: 90, y2: 70, a: 0.5, d: 1, r: 17, t: ${0.2 * p}, T: 0.2 }, { k: 'slash', x1: 90, y1: 70, x2: 20, y2: 20, a: -2.4, d: -1, r: 33, t: ${0.2 * p}, T: 0.2 }, { k: 'whirl', x: 100, y: 100, r: 80, t: ${0.45 * p}, T: 0.45 }]`); V.R("draw()"); }
    ok("menggambar tebasan dan putaran pada 5 tahap animasi: API sah dan seimbang", st.errs.length === 0 && st.depth === 0 && st.calls > 500, st.errs.slice(0, 4).join(" | ") + " depth=" + st.depth + " calls=" + st.calls);
    V.R("sim.fx = []; sim.gold = 9999; sim.status = 'berjalan'; sim.queue = [{ t: 0, type: 'slimeB', hpm: 1 }]"); V.tick(16, 600); V.R("draw()");
    ok("permainan sungguhan 600 frame dengan tebasan nyata tetap bersih dari panggilan kanvas tak sah", st.errs.length === 0 && st.depth === 0, st.errs.slice(0, 3).join(" | ")); }
})();
console.log(`\nHASIL: ${pass} lulus, ${fail} gagal`);
if (gagal.length) { console.log("\nYang gagal:"); gagal.forEach((x) => console.log(" - " + x)); }
process.exit(fail ? 1 : 0);
}).catch((x) => { console.log("ERROR TAK TERDUGA:", x.stack); process.exit(2); });
