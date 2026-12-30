/* ui-core.js - Penjaga Gerbang v1.20.8: inti tampilan, tombol, suara, dan penyimpanan. Butuh DOM.
   Berkas UI pertama dari tujuh (ui-core.js sampai ui-settings.js). Dimuat setelah brain.js oleh index.html. */
/*UI*/
const $ = (i) => document.getElementById(i);
const cv = $("cv"), W = COLS * CELL, H = ROWS * CELL;
let g = cv.getContext("2d");
const SC = Math.max(1, Math.min(2, (typeof devicePixelRatio === "number" && devicePixelRatio) || 1));
cv.width = W * SC; cv.height = H * SC; g.setTransform(SC, 0, 0, SC, 0, 0);
const bgc = document.createElement("canvas"); bgc.width = W * SC; bgc.height = H * SC; const bgx = bgc.getContext("2d"); bgx.setTransform(SC, 0, 0, SC, 0, 0);
const SAVE_KEY = "pb_save_v1", META_KEY = "pb_meta_v1";
function loadMeta() {
  try { const m = JSON.parse(localStorage.getItem(META_KEY) || "null"); if (m && typeof m === "object") return cleanMeta(m); } catch (e) {}
  return { crystals: 0, earned: 0, games: 0, levels: {} };
}
let meta = loadMeta(), notice = "", lastAward = 0, lastSave = 0;
const sim = new Sim(metaBonus(meta.levels));
try { const raw = localStorage.getItem(SAVE_KEY); if (raw) { if (sim.restore(JSON.parse(raw))) notice = "Permainan dilanjutkan dari simpanan terakhir."; else localStorage.removeItem(SAVE_KEY); } } catch (e) { try { localStorage.removeItem(SAVE_KEY); } catch (x) {} }
const BRAIN_KEY = "pb_brain_v1", PREF_KEY = "pb_prefs_v1";
let heroUse = "aturan", heroMoveOn = false;
try { const m = JSON.parse(localStorage.getItem(BRAIN_KEY) || "null"); if (m) HeroBrain.load(m); } catch (e) {}
try { const p = JSON.parse(localStorage.getItem(PREF_KEY) || "null"); if (p && (p.heroUse === "otak" ? !!HeroBrain.model : p.heroUse === "aturan")) heroUse = p.heroUse; if (p && HEROES[p.heroKind] && sim.status === "menunggu" && !sim.wave) sim.setHero(p.heroKind); } catch (e) {}
if (sim.hero.mode === "manual") heroUse = "manual";
function applyHeroMode() { sim.hero.mode = heroUse === "manual" ? "manual" : "auto"; sim.policy = heroUse === "otak" && HeroBrain.model ? (o) => HeroBrain.act(o) : heroHeuristic; }
function savePrefs() { try { localStorage.setItem(PREF_KEY, JSON.stringify({ heroUse: heroUse === "manual" ? "aturan" : heroUse, heroKind: sim.hero.kind })); } catch (e) {} }
applyHeroMode();
const REC_KEY = "pb_rec_v1";
let evalWaves = 12, rec = [], recOn = false, recLast = 0, recSince = 0, cmdAct = null, trainer = null, trainTimer = null;
try { const r = validateRec(JSON.parse(localStorage.getItem(REC_KEY) || "null")); if (r) rec = r; } catch (e) {}
function saveRec() { try { localStorage.setItem(REC_KEY, JSON.stringify(recPack(rec))); return true; } catch (e) { return false; } }
function recSource() { const old = rec.filter((s) => s.old === true).length; return { old, nu: rec.length - old, text: `${rec.length - old} sampel 32 masukan, ${old} sampel lama 24 masukan (8 masukan baru diisi 0)` }; }
function recInfo() {
  const c = new Array(NACT).fill(0); rec.forEach((s) => c[s[0]]++); const mv = c.slice(1, 9).reduce((a, b) => a + b, 0);
  $("recInfo").textContent = `Rekaman: ${rec.length}/${REC_MAX} sampel • diam ${c[0]} • pindah ${mv} • hentakan ${c[9]}${rec.length < REC_MIN ? ` • butuh minimal ${REC_MIN} untuk melatih` : ""}`;
  if ($("recSrc")) $("recSrc").textContent = `Sumber data: ${recSource().text}.`;
  $("recToggle").textContent = "Rekam: " + (recOn ? "nyala" : "nonaktif");
  const q = recQuality(rec), qe = $("recQual"); qe.style.color = q.score >= 75 ? "var(--ok)" : q.score >= 50 ? "var(--muted)" : "var(--danger)";
  qe.textContent = `Kualitas rekaman: ${q.level} (${q.score}/100)` + (q.tips.length ? "\n• " + q.tips.join("\n• ") : "");
}
function recordTick() {
  const hh = sim.hero; let a = cmdAct; cmdAct = null;
  if (a === null) a = hh.tx != null ? nearestAnchor(hh.tx, hh.ty) + 1 : 0;
  if (a === 0 && sim.enemies.length === 0) return;
  rec.push([a].concat(quantObs(sim.heroObs()))); if (rec.length > REC_MAX) rec.splice(0, rec.length - REC_MAX);
  recInfo();
}
function download(name, text) {
  try { const b = new Blob([text], { type: "application/json" }), u = URL.createObjectURL(b), a = document.createElement("a"); a.href = u; a.download = name; a.click(); setTimeout(() => { try { URL.revokeObjectURL(u); } catch (e) {} }, 3000); return true; } catch (e) { return false; }
}
function trainSay(t, col) { const s = $("trainStat"); s.style.color = col || "var(--muted)"; s.textContent = t; }
let trainCand = null;
function activateBrain(m) { const ld = HeroBrain.load(m); if (!ld.ok) { trainSay("Gagal: " + ld.err, "var(--danger)"); return false; } try { localStorage.setItem(BRAIN_KEY, JSON.stringify(m)); } catch (e) {} heroUse = "otak"; applyHeroMode(); savePrefs(); brainStatus(); return true; }
function showTrainResult(out) {
  const b = out.best, m = b.model, h = out.hold;
  m.metrics.uji_main = { gelombang: out.waves, nyawa: h.otak.lives, hero_bunuh: h.otak.heroKills, aturan_nyawa: h.aturan.lives, aturan_hero_bunuh: h.aturan.heroKills, diam_nyawa: h.diam.lives };
  $("trainTable").textContent = out.table.map((r, i) => `${i === 0 ? "★ " : "  "}${r.name}: skor ${r.score} (nyawa ${r.res.lives}, hero mengalahkan ${r.res.heroKills}) • akurasi label ${Math.round(r.model.metrics.akurasi_uji * 100)}%`).join("\n") + `\nPembanding: aturan bawaan skor ${evalScore(out.rule)} • hero diam skor ${evalScore(out.idle)} (jumlah ${out.seqs} susunan menara)`;
  const sum = `${b.name} • verifikasi ${out.waves} gelombang pada susunan menara baru: nyawa ${h.otak.lives} dan hero mengalahkan ${h.otak.heroKills} (aturan bawaan: ${h.aturan.lives} dan ${h.aturan.heroKills}; hero diam: nyawa ${h.diam.lives}).`;
  if (out.verdict.ok) { if (activateBrain(m)) trainSay("Selesai, otak baru aktif. Dipilih: " + sum, "var(--ok)"); }
  else { trainCand = m; $("trainForce").style.display = "inline-flex"; trainSay(`Otak terbaik TIDAK diaktifkan: ${out.verdict.why}. ${sum} Otak lama tetap dipakai; tekan "Aktifkan paksa" bila tetap ingin.`, "var(--danger)"); }
}
function runTrain() {
  if (!trainer) return; const r = trainer.step(30);
  if (!r.done) { trainSay(r.text); trainTimer = setTimeout(runTrain, 0); return; }
  const out = trainer.out; trainer = null; trainTimer = null; $("trainGo").disabled = false; showTrainResult(out);
}
let saveDirty = false, saveKey = "";
function saveStateKey() { const h = sim.hero, a = sim.ally; return [sim.status, sim.wave, sim.lives, Math.floor(sim.gold), sim.towers.length, sim.kills, Math.floor(sim.time / 10), h.lv, h.down > 0 ? 1 : 0, a ? a.lv + ":" + (a.down > 0 ? 1 : 0) : "-"].join("|"); }
function persist() { saveDirty = false; saveKey = saveStateKey(); try { if (sim.over() || (sim.wave === 0 && !sim.towers.length)) localStorage.removeItem(SAVE_KEY); else localStorage.setItem(SAVE_KEY, JSON.stringify(sim.snapshot())); } catch (e) {} }
function saveMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) {} }
function award() { if (sim.awarded) return 0; sim.awarded = true; const n = crystalsFor(sim); meta.crystals += n; meta.earned += n; if (sim.wave > 0) meta.games++; saveMeta(); lastAward = n; return n; }
let sel = null, speed = 1, paused = false, auto = false, acc = 0, lastT = 0, panelKey = "", prevStatus = sim.status, flash = 0;
let best = 0; try { best = parseInt(localStorage.getItem("td_best") || "0") || 0; } catch (e) {}
function noteBest() {
  let w = sim.status === "kalah" ? sim.wave - 1 : sim.wave; if (sim.status === "berjalan") w = sim.wave - 1;
  if (w > best) { best = w; try { localStorage.setItem("td_best", String(best)); } catch (e) {} }
}