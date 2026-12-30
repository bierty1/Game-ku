/* ui-settings.js - Penjaga Gerbang v1.20.8: setelan, suara, cadangan data, dan awal permainan. Butuh DOM.
   Berkas UI terakhir dari tujuh. Dimuat terakhir oleh index.html. */
const SET_KEY = "pb_set_v1"; let setg = { snd: true, fx: "penuh", diff: "normal", seen: false, ally: false };
try { const s = JSON.parse(localStorage.getItem(SET_KEY) || "null"); if (s && typeof s === "object") { setg.snd = s.snd !== false; setg.fx = s.fx === "rendah" ? "rendah" : "penuh"; setg.diff = isDiff(s.diff) ? s.diff : "normal"; setg.seen = s.seen === true; setg.ally = s.ally === true; } } catch (e) {}
const saveSet = () => { try { localStorage.setItem(SET_KEY, JSON.stringify(setg)); } catch (e) {} };
sim.setDiff(setg.diff); if (idle()) sim.setAlly(setg.ally); else setg.ally = sim.allyOn;
function refreshSet() { setText("btnSound", "Suara: " + (setg.snd ? "nyala" : "nonaktif")); setText("btnFx", "Efek: " + setg.fx); setText("btnAlly", "Hero ke-2 Barbarian: " + (sim.allyOn ? "nyala" : "nonaktif")); $("selDiff").value = setg.diff; }
const AC = typeof AudioContext !== "undefined" ? AudioContext : typeof webkitAudioContext !== "undefined" ? webkitAudioContext : null;
const SND = { kill: [[620, 0.07, "triangle", 0.06, 880]], leak: [[160, 0.25, "sawtooth", 0.07, 90]], wave: [[330, 0.12, "square", 0.04], [440, 0.12, "square", 0.04, 0, 0.12], [550, 0.2, "square", 0.04, 0, 0.24]], build: [[300, 0.06, "square", 0.05, 500]], upgrade: [[440, 0.08, "triangle", 0.06], [660, 0.1, "triangle", 0.06, 0, 0.08]], skill: [[120, 0.3, "sawtooth", 0.1, 40]], level: [[523, 0.1, "triangle", 0.07], [659, 0.1, "triangle", 0.07, 0, 0.1], [784, 0.18, "triangle", 0.07, 0, 0.2]], win: [[523, 0.15, "triangle", 0.08], [659, 0.15, "triangle", 0.08, 0, 0.15], [784, 0.15, "triangle", 0.08, 0, 0.3], [1047, 0.4, "triangle", 0.08, 0, 0.45]], lose: [[392, 0.25, "sawtooth", 0.07, 196], [196, 0.5, "sawtooth", 0.07, 98, 0.25]] };
const SND_GAP = { kill: 60, leak: 150, build: 40 };
const Snd = {
  ctx: null, last: {},
  unlock() { if (!AC || !setg.snd) return; try { if (!this.ctx) this.ctx = new AC(); if (this.ctx.state === "suspended" && this.ctx.resume) this.ctx.resume(); } catch (e) { this.ctx = null; } },
  tone(f, d, type, vol, to, at) { const c = this.ctx; if (!c) return; try { const t0 = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain(); o.type = type || "sine"; o.frequency.setValueAtTime(f, t0); if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + d); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + d + 0.02); } catch (e) {} },
  play(n) { if (!setg.snd || !this.ctx || !SND[n]) return; const now = Date.now(); if (now - (this.last[n] || 0) < (SND_GAP[n] || 0)) return; this.last[n] = now; SND[n].forEach((s) => this.tone(s[0], s[1], s[2], s[3], s[4], s[5])); }
};
const sndSnap = () => ({ kills: sim.kills, lives: sim.lives, wave: sim.wave, status: sim.status, towers: sim.towers.length, tlv: sim.towers.reduce((a, t) => a + t.lv, 0), skill: sim.hero.skillCd, hl: sim.hero.lv });
let sndPrev = sndSnap();
function sndScan() {
  const n = sndSnap(), p = sndPrev; sndPrev = n; if (!setg.snd || !Snd.ctx) return;
  if (n.status !== p.status && (n.status === "menang" || n.status === "kalah")) { Snd.play(n.status === "menang" ? "win" : "lose"); return; }
  if (n.lives < p.lives) Snd.play("leak");
  if (n.wave > p.wave) Snd.play("wave");
  if (n.kills > p.kills) Snd.play("kill");
  if (n.towers > p.towers) Snd.play("build"); else if (n.towers === p.towers && n.tlv > p.tlv) Snd.play("upgrade");
  if (n.skill > p.skill + 1) Snd.play("skill");
  if (n.hl > p.hl) Snd.play("level");
}
function fxFull() { return setg.fx !== "rendah"; }
function fxCap() { const cap = fxFull() ? 160 : 14; if (sim.fx.length > cap) { const drop = sim.fx.splice(0, sim.fx.length - cap); for (const f of drop) if (f.k === "spark" && sim.fxPool.length < 64) sim.fxPool.push(f); } }
document.addEventListener("pointerup", () => Snd.unlock()); document.addEventListener("click", () => Snd.unlock());
$("btnSound").addEventListener("click", () => { setg.snd = !setg.snd; saveSet(); if (setg.snd) { Snd.unlock(); Snd.play("build"); } refreshSet(); });
$("btnAlly").addEventListener("click", () => { if (!idle()) return; setg.ally = !setg.ally; saveSet(); sim.setAlly(setg.ally); persist(); refreshSet(); });
$("btnFx").addEventListener("click", () => { setg.fx = setg.fx === "penuh" ? "rendah" : "penuh"; saveSet(); refreshSet(); });
$("selDiff").addEventListener("change", (e) => { const v = e.target.value; if (idle() && isDiff(v)) { setg.diff = v; sim.setDiff(v); saveSet(); } refreshSet(); });
$("verLine").textContent = "Penjaga Gerbang v" + GAME_VERSION;
$("hWave").textContent = "0/" + MAXW;
if (!setg.seen) { $("helpBox").open = true; setg.seen = true; saveSet(); }
refreshSet();
try { if (typeof navigator !== "undefined" && navigator.serviceWorker && typeof location !== "undefined" && (location.protocol === "https:" || location.hostname === "localhost")) navigator.serviceWorker.register("sw.js").catch(() => {}); } catch (e) {}
let bkPending = null;
const bkSay = (t, col) => { const s = $("bkStat"); s.style.color = col || "var(--muted)"; s.textContent = t; };
const bkDrop = () => { bkPending = null; $("bkApply").style.display = "none"; };
const lvSum = (m) => Object.values(m.levels).reduce((a, b) => a + b, 0);
$("bkExport").addEventListener("click", () => {
  const b = makeBackup({ t: new Date().toISOString(), meta, brain: HeroBrain.model, rec, heroUse }), good = download("penjaga-gerbang-cadangan.json", JSON.stringify(b));
  bkSay(good ? `Cadangan diekspor: ${meta.crystals} kristal, ${lvSum(meta)} peningkatan, ${rec.length} sampel rekaman, ${HeroBrain.model ? "dengan otak hero" : "tanpa otak hero"}.` : "Peramban ini tidak mendukung unduhan.", good ? "var(--ok)" : "var(--danger)");
});
$("bkImport").addEventListener("click", () => { try { $("bkFile").click(); } catch (e) {} });
$("bkFile").addEventListener("change", async (e) => {
  const f = e.target.files && e.target.files[0]; if (!f) return; bkDrop();
  try {
    if (f.size > BACKUP_MAX) bkSay("Gagal: berkas terlalu besar (maks 8 MB).", "var(--danger)");
    else {
      const r = parseBackup(await f.text());
      if (!r.ok) bkSay("Gagal: " + r.err, "var(--danger)");
      else {
        bkPending = r; $("bkApply").style.display = "inline-flex"; const L = [];
        if (r.meta) L.push(`• Kristal ${r.meta.crystals}, ${lvSum(r.meta)} peningkatan (menimpa: ${meta.crystals} kristal, ${lvSum(meta)} peningkatan)`);
        if (r.brain) L.push(`• Otak hero: ${r.brain.model || "tanpa nama"}, hidden ${r.brain.hidden} (menimpa otak aktif)`);
        if (r.rec) L.push(r.kind === "rekaman" ? `• Rekaman ${r.rec.length} sampel akan digabung ke ${rec.length} sampel yang ada (maks ${REC_MAX})` : `• Rekaman ${r.rec.length} sampel (menimpa ${rec.length} sampel)`);
        r.warn.forEach((w) => L.push("• " + w));
        bkSay("Berkas dibaca:\n" + L.join("\n") + "\nTekan 'Terapkan impor' untuk melanjutkan.");
      }
    }
  } catch (err) { bkSay("Gagal membaca berkas: " + err.message, "var(--danger)"); }
  try { e.target.value = ""; } catch (x) {}
});
$("bkApply").addEventListener("click", () => {
  const r = bkPending; if (!r) return; const done = []; let later = false;
  if (r.meta) { meta = r.meta; saveMeta(); if (idle()) { sim.setBonus(metaBonus(meta.levels)); sim.reset(); applyHeroMode(); } else later = true; metaRender(); done.push("kristal dan peningkatan"); }
  if (r.brain && activateBrain(r.brain)) { if (r.kind === "cadangan" && r.heroUse !== "otak") { heroUse = "aturan"; applyHeroMode(); savePrefs(); brainStatus(); } done.push("otak hero"); }
  if (r.rec) { rec = (r.kind === "rekaman" ? rec.concat(r.rec) : r.rec.slice()).slice(-REC_MAX); saveRec(); recInfo(); done.push(`rekaman (${rec.length} sampel)`); }
  bkDrop(); bkSay("Diterapkan: " + done.join(", ") + "." + (later ? " Peningkatan permanen berlaku mulai permainan berikutnya (tekan Ulang)." : ""), "var(--ok)");
});
metaRender(); brainStatus(); recInfo(); renderBg(); requestAnimationFrame(frame);

