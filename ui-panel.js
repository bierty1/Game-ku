/* ui-panel.js - Penjaga Gerbang v1.20.8: HUD, panel menara, rekaman dan pelatihan otak, serta loop frame. Butuh DOM.
   Berkas UI keenam dari tujuh. Dimuat setelah ui-scene.js oleh index.html. */
const hc = {};
function setText(id, v) { if (hc[id] !== v) { hc[id] = v; $(id).textContent = v; } }
function setDis(id, v) { const k = id + ":d"; if (hc[k] !== v) { hc[k] = v; $(id).disabled = v; } }
function heroModeLabel() { return heroUse === "manual" ? "Hero: Manual" : heroUse === "otak" ? "Hero: Otak Saraf" : "Hero: Otomatis"; }
let hudT = 0, hudKey = "";
const waveHudCache = {};
function waveHud(n) {
  if (!waveHudCache[n]) waveHudCache[n] = { summary: waveSummary(n), dragon: waveDef(n).groups.some((q) => q.type === "dragon") };
  return waveHudCache[n];
}
function hud(ts) {
  setText("hLives", sim.lives); setText("hGold", Math.floor(sim.gold)); setText("hWave", sim.wave + "/" + MAXW); setText("hBest", best);
  const w = sim.status === "menunggu" && sim.wave < MAXW;
  setDis("btnWave", !w); setText("btnWave", w ? (auto && sim.countdown > 0 ? `Gelombang ${sim.wave + 1} (${Math.ceil(sim.countdown)})` : `Mulai gelombang ${sim.wave + 1}`) : (sim.status === "berjalan" ? "Gelombang berjalan..." : "Selesai"));
  setText("btnSpeed", "Kecepatan x" + speed); setText("btnPause", paused ? "Lanjut" : "Jeda"); setText("btnAuto", "Otomatis: " + (auto ? "nyala" : "nonaktif"));
  const hh = sim.hero, hb = sim.heroDef();
  setText("btnHeroPick", hb.nm + " " + hb.ic); setDis("btnHeroPick", sim.status !== "menunggu");
  setText("btnHeroMode", heroModeLabel()); setText("btnHeroMove", "Gerakkan Hero: " + (heroMoveOn ? "nyala" : "nonaktif"));
  setText("btnSkill", hh.skillCd > 0 ? `${hb.skillNm} ${Math.ceil(hh.skillCd)}s` : `${hb.skillNm} (siap)`); setDis("btnSkill", hh.skillCd > 0 || sim.over());
  setDis("selDiff", !idle()); setDis("btnAlly", !idle());
  hudSlow(ts);
}
function hudSlow(ts) {
  const key = sim.status + "|" + sim.wave + "|" + sim.hero.kind + "|" + (sim.ally ? 1 : 0);
  if (key === hudKey && ts - hudT < 200) return;
  hudKey = key; hudT = ts;
  const hh = sim.hero, hb = sim.heroDef(), nx = hh.lv < HERO_MAXLV ? HERO_XP[hh.lv] : "maks";
  const wn = sim.status === "menunggu" && sim.wave < MAXW ? sim.wave + 1 : sim.status === "berjalan" ? sim.wave : 0;
  const wi = wn ? waveHud(wn) : null;
  setText("waveInfo", wn ? `${sim.status === "berjalan" ? "Sekarang" : "Berikutnya"} \u2022 Gelombang ${wn}: ${wi.summary}${wn % 10 === 0 ? " \u2022 BOS" : ""}${wi.dragon ? " \u2022 NAGA (terbang, menara saja)" : ""}` : "");
  setText("heroInfo", `${hb.short} Lv ${hh.lv}/${HERO_MAXLV} • XP ${Math.floor(hh.xp)}/${nx} • HP ${Math.ceil(hh.hp)}/${sim.heroMaxHp()}${hh.down > 0 ? ` • tumbang ${Math.ceil(hh.down)}s` : ""} • damage ${sim.heroStats().dmg.toFixed(0)} • ${hb.skillNm} ${hb.skillCd}s` + (sim.ally ? ` • Barbar Lv ${sim.ally.lv}/${HERO_MAXLV} • HP ${Math.ceil(sim.ally.hp)}/${sim.allyMaxHp()}${sim.ally.down > 0 ? ` • pulih ${Math.ceil(sim.ally.down)}s` : sim.allyRage() ? " • AMUKAN" : ""} • amarah ${Math.round(sim.ally.amarah)}/${AMARAH_MAX}${sim.ally.amarahT > 0 ? ` • AMARAH ${Math.ceil(sim.ally.amarahT)}s` : ""} • damage ${sim.allyStats().dmg.toFixed(0)}` : ""));
}
let panelBtns = [];
function showPanel() {
  const p = $("panel"); p.innerHTML = ""; panelBtns = [];
  const add = (tag, txt, cls) => { const e = document.createElement(tag); e.textContent = txt; if (cls) e.className = cls; p.appendChild(e); return e; };
  if (sim.over()) {
    add("div", sim.status === "menang" ? `Semua ${MAXW} gelombang bertahan. Basis selamat. Kristal didapat: ${lastAward}.` : `Basis jebol di gelombang ${sim.wave}. Gelombang terbaik yang diselesaikan: ${best}. Kristal didapat: ${lastAward}.`, "muted");
    const b = add("button", "Main lagi", "btn btn-primary"); b.addEventListener("click", resetGame); return;
  }
  if (!sel) { add("div", notice || "Ketuk petak kosong untuk membangun menara, atau ketuk menara untuk upgrade dan jual. Slime pecah jadi dua, jadi dua lagi. Hero bertarung otomatis; atur lewat tombol di bawah peta.", "muted"); return; }
  const t = sim.towerAt(sel.c, sel.r);
  if (!t) {
    if (!sim.canBuild(sel.c, sel.r)) { add("div", "Petak ini jalur musuh.", "muted"); return; }
    add("div", "Bangun menara:", "muted");
    for (const k of Object.keys(TOWERS)) { const b = TOWERS[k], c = sim.cost(k), s1 = levelStats(k, 1, sim.bonus), bt = add("button", `${b.nm} ${c} • dmg ${+s1.dmg.toFixed(1)} • jarak ${Math.round(s1.range)} • ${b.desc}`, "btn tw"); bt.dataset.cost = c; panelBtns.push(bt); bt.addEventListener("click", () => { sim.build(k, sel.c, sel.r); persist(); }); }
  } else {
    const s = levelStats(t.type, t.lv, sim.bonus), b = TOWERS[t.type];
    add("div", `${b.nm} level ${t.lv}/3 • dmg ${s.dmg.toFixed(0)} • jarak ${s.range.toFixed(0)} • jeda ${s.cd.toFixed(2)} dtk${s.splash ? " • ledakan " + s.splash.toFixed(0) : ""}`, "muted");
    const uc = sim.upCost(t.type, t.lv);
    const u = add("button", uc == null ? "Level maksimum" : `Upgrade ${uc}`, "btn btn-primary"); u.id = "btnUp"; u.dataset.cost = uc == null ? 1e9 : uc; panelBtns.push(u); u.addEventListener("click", () => { sim.upgrade(t.id); persist(); });
    const sv = add("button", `Jual +${Math.floor(t.spent * SELL_RATE)}`, "btn btn-danger"); sv.addEventListener("click", () => { sim.sell(t.id); sel = null; persist(); });
  }
}
function refreshPanel() { for (const b of panelBtns) { const d = sim.gold < +b.dataset.cost; if (b.disabled !== d) b.disabled = d; } }
function resetGame() { if (!sim.awarded && sim.wave > 0) award(); sim.setBonus(metaBonus(meta.levels)); sim.reset(); applyHeroMode(); sel = null; acc = 0; panelKey = ""; prevStatus = sim.status; notice = ""; persist(); metaRender(); }
function metaRender() {
  $("mCry").textContent = meta.crystals;
  const L = $("metaList"); L.innerHTML = "";
  for (const m of META) {
    const lv = Math.min(m.costs.length, meta.levels[m.id] | 0), row = document.createElement("div"); row.className = "mrow";
    const tx = document.createElement("div"); tx.textContent = `${m.nm} ${lv}/${m.costs.length} • ${m.desc}`; row.appendChild(tx);
    const b = document.createElement("button"); b.className = "btn btn-sm"; b.dataset.id = m.id;
    if (lv >= m.costs.length) { b.textContent = "Maks"; b.disabled = true; } else { b.textContent = "Beli " + m.costs[lv]; b.disabled = meta.crystals < m.costs[lv]; }
    b.addEventListener("click", () => metaBuy(m.id)); row.appendChild(b); L.appendChild(row);
  }
}
const idle = () => sim.wave === 0 && !sim.towers.length && !sim.over();
function metaBuy(id) {
  const m = META.find((x) => x.id === id), lv = meta.levels[id] | 0; if (!m || lv >= m.costs.length || meta.crystals < m.costs[lv]) return false;
  meta.crystals -= m.costs[lv]; meta.levels[id] = lv + 1; saveMeta();
  const now = idle(); if (now) { sim.setBonus(metaBonus(meta.levels)); sim.reset(); applyHeroMode(); }
  $("mNote").textContent = now ? "Langsung berlaku." : "Berlaku mulai permainan berikutnya."; metaRender(); return true;
}
function keyNow() { const t = sel && sim.towerAt(sel.c, sel.r); return [notice ? "n" : "", sim.status === "kalah" || sim.status === "menang" ? sim.status : "x", sel ? sel.c + "," + sel.r : "-", t ? t.id + ":" + t.lv : "k"].join("|"); }
function frame(ts) {
  const dt = lastT ? Math.min(0.1, (ts - lastT) / 1000) : 0; lastT = ts;
  if (sim.shake > 0) sim.shake = Math.max(0, sim.shake - dt);
  if (!paused) {
    if (auto && sim.status === "menunggu" && sim.wave < MAXW) { sim.countdown -= dt; if (sim.countdown <= 0) sim.startWave(); }
    acc += dt * speed; let n = 0; while (acc >= 1 / 60 && n++ < 400) { sim.step(1 / 60); acc -= 1 / 60; }
  }
  sndScan(); fxCap();
  if (sim.time < recLast) recLast = sim.time;
  if (recOn && heroUse === "manual" && sim.status === "berjalan" && !paused && sim.time - recLast >= 0.5) { recLast = sim.time; recordTick(); if (++recSince >= 40) { recSince = 0; saveRec(); } }
  if (sim.status !== prevStatus) { prevStatus = sim.status; noteBest(); persist(); }
  if (sim.over() && !sim.awarded) { award(); metaRender(); persist(); panelKey = ""; }
  const sk = saveStateKey();
  if (sk !== saveKey) { saveKey = sk; saveDirty = true; }
  if (saveDirty && ts - lastSave >= 1000) { lastSave = ts; persist(); }
  const k = keyNow(); if (k !== panelKey) { panelKey = k; showPanel(); }
  refreshPanel(); hud(ts); draw(); requestAnimationFrame(frame);
}
let down = null;
cv.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; });
cv.addEventListener("pointercancel", () => { down = null; });
cv.addEventListener("pointerup", (e) => {
  if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down = null; if (dx * dx + dy * dy > 100) return;
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height, c = Math.floor(x / CELL), rr = Math.floor(y / CELL);
  if (heroMoveOn) { if (!sim.heroMove(x, y)) return; cmdAct = nearestAnchor(x, y) + 1; if (heroUse !== "manual") { heroUse = "manual"; applyHeroMode(); } return; }
  if (!sim.inGrid(c, rr)) return; notice = ""; sel = sel && sel.c === c && sel.r === rr ? null : { c, r: rr };
});
$("recToggle").addEventListener("click", () => { recOn = !recOn; recSince = 0; if (!recOn) saveRec(); recInfo(); if (recOn && heroUse !== "manual") trainSay("Rekaman hanya berjalan saat mode Hero: Manual. Tekan tombol mode sampai 'Hero: Manual'."); });
$("recClear").addEventListener("click", () => { rec = []; try { localStorage.removeItem(REC_KEY); } catch (e) {} recInfo(); trainSay("Rekaman dihapus."); });
$("recExport").addEventListener("click", () => { if (!rec.length) { trainSay("Belum ada rekaman."); return; } trainSay(download("rekaman-hero.json", JSON.stringify(recPack(rec))) ? "Rekaman diekspor." : "Peramban ini tidak mendukung unduhan.", "var(--muted)"); });
$("brainExport").addEventListener("click", () => { if (!HeroBrain.model) { trainSay("Belum ada otak untuk diekspor."); return; } trainSay(download("hero-saraf-saya.json", JSON.stringify(HeroBrain.model)) ? "Otak diekspor." : "Peramban ini tidak mendukung unduhan."); });
$("trainStop").addEventListener("click", () => { if (!trainer) return; clearTimeout(trainTimer); trainer = null; trainTimer = null; $("trainGo").disabled = false; trainSay("Pelatihan dihentikan. Otak lama tidak diubah."); });
$("trainForce").addEventListener("click", () => { if (!trainCand) return; if (activateBrain(trainCand)) trainSay("Otak diaktifkan secara paksa. Pantau hasilnya; tombol 'Hapus otak' mengembalikan aturan bawaan.", "var(--muted)"); trainCand = null; $("trainForce").style.display = "none"; });
$("trainGo").addEventListener("click", () => {
  if (trainer) return; saveRec(); recOn = false; recInfo();
  if (rec.length < REC_MIN) { trainSay(`Rekaman baru ${rec.length} sampel; butuh minimal ${REC_MIN}. Nyalakan Rekam, pakai mode Hero: Manual, lalu main beberapa gelombang.`, "var(--danger)"); return; }
  const samples = rec.map((s) => ({ y: s[0], x: dequantObs(s.slice(1)) })), manual = $("trainMode").value === "manual"; let cands;
  if (manual) { const hv = +$("trainHidden").value, hid = hv || (HeroBrain.model ? HeroBrain.model.hidden : 32); cands = [[`manual hidden ${hid}`, { hidden: hid, epochs: +$("trainEpochs").value || 40, mix: (+$("trainMix").value || 0) / 100, init: HeroBrain.model, seed: (Date.now() % 1000000) | 1 }]]; }
  trainer = new AutoTrain(samples, { brain: HeroBrain.model, cands, waves: evalWaves }); trainCand = null; $("trainForce").style.display = "none"; $("trainTable").textContent = ""; $("trainGo").disabled = true;
  trainSay(manual ? "Memulai pelatihan manual..." : `Memulai pelatihan otomatis (${trainer.cands.length} kandidat, lalu diuji di simulasi)...`); trainTimer = setTimeout(runTrain, 0);
});
$("btnHeroMode").addEventListener("click", () => { const order = ["aturan", "manual"].concat(HeroBrain.model ? ["otak"] : []); heroUse = order[(Math.max(0, order.indexOf(heroUse)) + 1) % order.length]; applyHeroMode(); savePrefs(); });
$("btnHeroPick").addEventListener("click", () => {
  const order = Object.keys(HEROES), nx = order[(Math.max(0, order.indexOf(sim.hero.kind)) + 1) % order.length];
  if (!sim.setHero(nx)) return;
  savePrefs(); applyHeroMode(); persist();
});
$("btnHeroMove").addEventListener("click", () => { heroMoveOn = !heroMoveOn; });
$("btnSkill").addEventListener("click", () => { if (sim.heroCast()) cmdAct = 9; });
function brainStatus() { const st = $("heroStat"), m = HeroBrain.model; st.style.color = "var(--muted)";
  st.textContent = m ? `Otak aktif: ${m.model || "tanpa nama"} • hidden ${m.hidden} • ${m.activation} • input ${m.inputs} (${m.inputs === NOBS2 ? "versi 2: 24 lama + 8 baru" : "versi 1: 24 lama"}) • data: ${recSource().text}` : "Belum ada otak. Hero memakai aturan bawaan."; }
$("heroFile").addEventListener("change", async (e) => {
  const f = e.target.files && e.target.files[0]; if (!f) return; const st = $("heroStat");
  try {
    const m = JSON.parse(await f.text()), r = HeroBrain.load(m);
    if (!r.ok) { st.style.color = "var(--danger)"; st.textContent = "Gagal: " + r.err; return; }
    try { localStorage.setItem(BRAIN_KEY, JSON.stringify(m)); } catch (x) {}
    heroUse = "otak"; applyHeroMode(); savePrefs(); brainStatus(); st.style.color = "var(--ok)";
  } catch (err) { st.style.color = "var(--danger)"; st.textContent = "Gagal membaca berkas: " + err.message; }
  try { e.target.value = ""; } catch (x) {}
});
$("heroClear").addEventListener("click", () => { HeroBrain.clear(); try { localStorage.removeItem(BRAIN_KEY); } catch (e) {} if (heroUse === "otak") heroUse = "aturan"; applyHeroMode(); savePrefs(); brainStatus(); });
$("btnWave").addEventListener("click", () => { sim.startWave(); persist(); });
$("mReset").addEventListener("click", () => {
  const sp = metaSpent(meta.levels); if (!sp) { $("mNote").textContent = "Belum ada peningkatan yang dibeli."; return; }
  meta.crystals += sp; meta.levels = {}; for (const d of META) meta.levels[d.id] = 0; saveMeta(); if (idle()) { sim.setBonus(metaBonus(meta.levels)); sim.reset(); applyHeroMode(); }
  $("mNote").textContent = `Dikembalikan ${sp} kristal. Bagikan ulang sesukamu.`; metaRender();
});
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") persist(); });
addEventListener("pagehide", persist);
$("btnSpeed").addEventListener("click", () => { speed = speed === 1 ? 2 : speed === 2 ? 3 : 1; });
$("btnPause").addEventListener("click", () => { paused = !paused; });
$("btnAuto").addEventListener("click", () => { auto = !auto; });
$("btnReset").addEventListener("click", () => { if (confirm("Mulai ulang permainan?")) resetGame(); });