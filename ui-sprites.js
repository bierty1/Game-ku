/* ui-sprites.js - Penjaga Gerbang v1.20.8: gambar monster, naga, serta sprite hero dan Barbarian. Butuh DOM.
   Berkas UI ketiga dari tujuh. Dimuat setelah ui-draw.js oleh index.html. */
const MSPR = {"slimeK":["..OOOO..",".OwgggO.","OgEggEgO","OggggggO","OddddddO",".OOOOOO."],"slimeS":["...OOOOOO...","..OwgggggO..",".OwgggggggO.","OggEggggEggO","OggggggggggO","OgggddddgggO","OddddddddddO",".OOOOOOOOOO."],"slimeB":["....OOOOOO....","..OOggggggOO..",".OgwggggggggO.","OgwggggggggggO","OggEggggggEggO","OggEggggggEggO","OgggddMMddgggO","OddddddddddddO","OddddddddddddO",".OOOOOOOOOOOO."],"goblin":["...OOOOOO...","..OGGGGGGO..","OOGGGGGGGGOO","OGGYGGGGYGGC",".OGGGGGGGGOC","..OGMMMMGO.C","..OTTTTTTO.C",".OTTTTTTTTOC",".OTTTTTTTTOC","..OTTTTTTO.C","..OGGOOGGO..",".OKKKOOKKKO."],"werewolf":["..OO......OO..","..OFO....OFO..",".OOFFFFFFFFOO.",".OFFFFFFFFFFO.","OFFYFFFFFFYFFO","OFFFFFFFFFFFFO","OFFFLLLLLLFFFO",".OFFLLLLLLFFO.","..OFLWLLWLFO..",".OFFFFFFFFFFO.","OFFFFFFFFFFFFO","OFFFFFFFFFFFFO",".OFFO....OFFO.",".OWWO....OWWO."],"orc":["...OOOOOOOOOO...","..OHHHHHHHHHHO..",".OHHHHHHHHHHHHO.",".OGGGGGGGGGGGGO.","OGGRGGGGGGGGRGGO","OGGGGGGGGGGGGGGO","OGGWMMMMMMMMWGGO",".OGGGGGGGGGGGGO.","OAAAAAAAAAAAAAAO","OAAAAAAAAAAAAAAO","OGAAAAAAAAAAAAGO","OGAAATTTTTTAAAGO",".OAAAAAAAAAAAAO.","..OTTTTOOTTTTO..","..OTTTTOOTTTTO..","..OKKKKOOKKKKO.."],"ogre":[".OB................BO.",".OBO..............OBO.","..OBOOOOOOOOOOOOOOBO..","..OBFFFFFFFFFFFFFFBO..","..OFFFFFFFFFFFFFFFFO..",".OFFDDDFFFFFFFFDDDFFO.",".OFFWRFFFFFFFFFFRWFFO.",".OFFFFFFFFFFFFFFFFFFO.",".OFFFFLLLLLLLLLLFFFFO.",".OFFFLLMMMMMMMMLLFFFO.",".OFFFLWMMMMMMMMWLFFFO.","..OFFFFFFFFFFFFFFFFO..",".OOFFFFFFFFFFFFFFFFOO.","OFFFFFFFFFFFFFFFFFFFFO","OFFFFFFFFFFFFFFFFFFFFO","OFFFFLLLLLLLLLLLLFFFFO","OFFFFLLLLLLLLLLLLFFFFO","ODDDDDDDDGGGGDDDDDDDDO","..OPPPPPPPPPPPPPPPPO..","..OPPPPPPPPPPPPPPPPO..","..OFFFFFO....OFFFFFO..","..OFFFFFO....OFFFFFO..","..OKKKKKKO..OKKKKKKO..","..OOOOOOOO..OOOOOOOO.."]};
const MPAL = {
  slime: { g: "#8bd16f", d: "#5fae4c", w: "#e3f8d8", E: "#2a2a2a", M: "#2f5d2a" },
  goblin: { G: "#79c35a", Y: "#ffe066", M: "#2a2a2a", T: "#9a7b4f", K: "#5d4037", C: "#8d6e63" },
  wolf: { F: "#8a7968", L: "#c9b8a4", Y: "#ffe066", W: "#ffffff" },
  orc: { G: "#58863f", H: "#8e99a3", A: "#7a5b3a", R: "#c0392b", W: "#ffffff", M: "#2a2a2a", T: "#5d4037", K: "#3e2c20" },
  ogre: { F: "#c59a6a", L: "#e2c29a", D: "#6d4c41", W: "#ffffff", R: "#c0392b", M: "#3a1d12", B: "#e0d6c3", G: "#f5a623", P: "#7b5a3a", K: "#5d4037" }
};
const msc = {};
const MSQ = { slimeK: 3, slimeS: 4, slimeB: 3 };
function monSprite(type, enr, fr) {
  const key = type + (enr ? "!" : "") + fr; if (msc[key]) return msc[key];
  let rows = MSPR[type].slice(), kind = ENEMIES[type].kind;
  if (kind === "slime") { if (fr) rows.splice(MSQ[type], 1); }
  else { const L = rows[rows.length - 1], h = L.length / 2; rows[rows.length - 1] = fr ? ".".repeat(h) + L.slice(h) : L.slice(0, h) + ".".repeat(h); }
  const pal = Object.assign({ O: "#2a2a2a" }, MPAL[kind]); if (enr) { pal.F = "#b5594a"; pal.Y = "#ff3b30"; }
  const K = 2 * SC, c = document.createElement("canvas"); c.width = rows[0].length * K; c.height = rows.length * K; const q = c.getContext("2d");
  for (let r = 0; r < rows.length; r++) for (let i = 0; i < rows[r].length; i++) { const ch = rows[r][i]; if (ch !== "." && pal[ch]) { q.fillStyle = pal[ch]; q.fillRect(i * K, r * K, K, K); } }
  return (msc[key] = c);
}
function drawStateIcon(kind, x, y) {
  g.lineCap = "round";
  for (const pass of [0, 1]) {
    g.strokeStyle = pass ? (kind === ST_NGEBUT ? "#eaf7ff" : "#bfe6ff") : INK; g.lineWidth = pass ? 1.5 : 3;
    if (kind === ST_NGEBUT) { for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(x, y - 4 + i * 4, 7 - i * 2, -Math.PI * 0.85, -Math.PI * 0.15); g.stroke(); } }
    else { g.beginPath(); g.ellipse(x - 3.4, y - 5, 4.2, 2.6, -0.5, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.ellipse(x + 3.4, y - 2, 4.2, 2.6, -0.5, 0, Math.PI * 2); g.stroke(); }
  }
  g.lineCap = "butt";
}
function drawNagaWarn(a) {
  const x = Math.max(12, Math.min(W - 12, FLY_A[0])), y = 12;
  g.globalAlpha = a; g.fillStyle = "#ffffff"; g.strokeStyle = INK; g.lineWidth = 1.5;
  g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = DRG.wing; g.beginPath(); g.moveTo(x - 1, y - 1); g.lineTo(x - 8, y - 7); g.lineTo(x + 1, y - 2); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(x + 1, y - 1); g.lineTo(x + 8, y - 7); g.lineTo(x + 2, y - 2); g.closePath(); g.fill();
  g.fillStyle = DRG.out; g.fillRect(x - 6, y - 1, 12, 5); g.fillStyle = DRG.belly; g.fillRect(x - 3, y + 1, 5, 2);
  g.fillStyle = DRG.out; g.fillRect(x + 3, y - 5, 5, 6); g.fillStyle = DRG.eye; g.fillRect(x + 5, y - 3, 2, 2);
  g.fillStyle = DRG.wing; g.fillRect(x - 1, y + 4, 2, 2); g.fillRect(x + 2, y + 4, 2, 2); g.globalAlpha = 1;
}
function drawMonster(e) {
  const b = ENEMIES[e.type], r = b.r, enr = b.enrage && e.hp < e.max * 0.5, slime = b.kind === "slime";
  const fr = Math.floor(e.d / (slime ? 11 : 5 + r * 0.5)) % 2, w2 = MSPR[e.type][0].length * 2, h0 = MSPR[e.type].length * 2;
  const x = Math.round(e.x), y = Math.round(e.y) + (!slime && fr ? -1 : 0), pn = posAt(e.d + 3), flip = pn[0] < e.x - 0.5;
  const spr = monSprite(e.type, enr, fr);
  const fh = spr.height / (2 * SC) * 2, top = Math.round(y + h0 / 2 - fh);
  g.fillStyle = "rgba(0,0,0,0.18)"; g.beginPath(); g.ellipse(x, Math.round(e.y) + h0 / 2 - 1, w2 * 0.38, 2.6, 0, 0, Math.PI * 2); g.fill();
  g.save(); g.translate(x, 0); if (flip) g.scale(-1, 1);
  if (b.kind === "ogre") { const cy = y + (fr ? 1 : 0); g.fillStyle = INK; g.fillRect(19, cy - 24, 10, 38); g.fillRect(16, cy - 29, 16, 15); g.fillStyle = "#6d4c41"; g.fillRect(21, cy - 22, 6, 34); g.fillStyle = "#8d6e63"; g.fillRect(18, cy - 27, 12, 11); g.fillStyle = "#cfd8dc"; g.fillRect(19, cy - 29, 3, 3); g.fillRect(27, cy - 29, 3, 3); g.fillRect(22, cy - 18, 3, 3); }
  g.drawImage(spr, -w2 / 2, top, w2, fh);
  g.restore();
  if (e.flash > 0) { g.globalAlpha = 0.2 + 0.45 * e.flash / FLASH_T; g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x, top + fh / 2, w2 * 0.44, fh * 0.46, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
  const er = Math.max(r, h0 / 2), ey = Math.round(e.y);
  if (e.hp < e.max || b.boss) { const w = Math.max(20, r * 1.6); g.fillStyle = INK; g.fillRect(x - w / 2, ey + er + 3, w, 3); g.fillStyle = b.boss ? "#e0443e" : "#3fae6a"; g.fillRect(x - w / 2, ey + er + 3, w * Math.max(0, e.hp) / e.max, 3); }
  if (b.boss) { g.fillStyle = "#c0392b"; g.font = "bold 9px \"Courier New\", monospace"; g.textAlign = "center"; g.fillText("BOS", x, ey - er - 5); }
  const ic = stateIcon(e); if (ic) drawStateIcon(ic, x, Math.min(top, ey - er) - 4);
}
const DRG = { out: "#2b1b33", body: "#7d4bb5", body2: "#9b6bd1", wing: "#c39bd3", wing2: "#a569bd", belly: "#e8d9b0", eye: "#ffe066", horn: "#e6e0d4", claw: "#f2efe6" };
function drawDragon(e) {
  const x = Math.round(e.x), y = Math.round(e.y), up = Math.floor(e.d / 9) % 2, dir = FLY_B[0] >= FLY_A[0] ? 1 : -1;
  const cy = y - 12;
  g.fillStyle = "rgba(0,0,0,0.22)"; g.beginPath(); g.ellipse(x, y + 3, 11, 3.4, 0, 0, Math.PI * 2); g.fill();
  g.save(); g.translate(x, cy); if (dir < 0) g.scale(-1, 1);
  g.fillStyle = DRG.body; g.fillRect(-13, 1, 6, 2); g.fillRect(-16, 0, 4, 2);
  g.fillStyle = DRG.wing;
  if (up) { g.beginPath(); g.moveTo(-3, -3); g.lineTo(-14, -13); g.lineTo(-1, -5); g.closePath(); g.fill(); g.beginPath(); g.moveTo(3, -3); g.lineTo(14, -13); g.lineTo(1, -5); g.closePath(); g.fill(); }
  else { g.beginPath(); g.moveTo(-3, -2); g.lineTo(-15, 5); g.lineTo(-2, 3); g.closePath(); g.fill(); g.beginPath(); g.moveTo(3, -2); g.lineTo(15, 5); g.lineTo(2, 3); g.closePath(); g.fill(); }
  g.fillStyle = DRG.body2; g.fillRect(-8, 1, 5, 2); g.fillRect(3, 1, 5, 2);
  g.fillStyle = DRG.out; g.fillRect(-7, -3, 14, 9);
  g.fillStyle = DRG.body; g.fillRect(-6, -2, 12, 7);
  g.fillStyle = DRG.belly; g.fillRect(-3, 2, 6, 3);
  g.fillStyle = DRG.out; g.fillRect(4, -6, 6, 6);
  g.fillStyle = DRG.body; g.fillRect(5, -5, 5, 4);
  g.fillStyle = DRG.horn; g.fillRect(5, -8, 2, 2); g.fillRect(8, -7, 2, 1);
  g.fillStyle = DRG.eye; g.fillRect(8, -4, 2, 2);
  g.fillStyle = DRG.claw; g.fillRect(-4, 5, 2, 2); g.fillRect(2, 5, 2, 2);
  g.restore();
  if (e.flash > 0) { g.globalAlpha = 0.2 + 0.45 * e.flash / FLASH_T; g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(x, cy, 9, 7, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
  const w = Math.max(20, ENEMIES[e.type].r * 1.6);
  if (e.hp < e.max) { g.fillStyle = INK; g.fillRect(x - w / 2, y + 8, w, 3); g.fillStyle = "#3fae6a"; g.fillRect(x - w / 2, y + 8, w * Math.max(0, e.hp) / e.max, 3); }
}
const HSPR = [
"..OOOOOOOO..",
"..OHHHHHWHO.",
".OHhHHHHhHO.",
".OHHSSSSHHO.",
".OHSSSSSSHO.",
".OHSESSESHO.",
".OHSPSSPSHO.",
".OHHSSSSHHO.",
".OHOBBBBOHO.",
".O.OBGGBO.O.",
"...ORRRRO...",
"..ORRRRRRO..",
".ORRrRRrRRO.",
"ORRRRRRRRRRO",
".ORRRRRRRRO.",
"..OKKO.OKKO."];
const HPAL = { O: "#2a1a1a", H: "#7a3b2a", h: "#b4643f", S: "#ffd9b0", E: "#2a1a1a", P: "#ff8a8a", R: "#d9534f", r: "#a63a37", B: "#8fb4ff", G: "#f5a623", K: "#5d4037", W: "#ff7eb6", hood: "#7a3b2a", boots: "#5d4037" };
const ASPR = [
"..OOOOOOOO..",
"..OGGGGGGGO.",
".OGgGGGGgGO.",
".OGGSSSSGGO.",
".OGSSSSSSGO.",
".OGSESSESGO.",
".OGSPSSPSGO.",
".OGGSSSSGGO.",
".OGOGGGGOGO.",
".O.OBGGBO.O.",
"...OBBBBO...",
"..OBBBBBBO..",
".OBbBBBBbBO.",
"OBBBBBBBBBBO",
".OBBBBBBBBO.",
"..OKKO.OKKO."];
const APAL = { O: "#16281c", G: "#2f7d4f", g: "#1f5335", S: "#ffd9b0", E: "#1a2a1e", P: "#ff8a8a", B: "#7a5230", b: "#5d3d22", K: "#4a3320", hood: "#2f7d4f", boots: "#4a3320" };
const HART = { pedang: { rows: HSPR, pal: HPAL }, pemanah: { rows: ASPR, pal: APAL } };
const hsc = {};
function heroSprite(kind, sway, step) {
  const art = HART[kind] || HART.pedang, pal = art.pal, k = kind + sway + "_" + step; if (hsc[k]) return hsc[k];
  const K = 2 * SC, c = document.createElement("canvas"); c.width = 12 * K; c.height = 17 * K; const q = c.getContext("2d");
  const px = (i, r, w, col) => { q.fillStyle = col; q.fillRect(i * K, r * K, (w || 1) * K, K); }, clr = (i, r, w) => q.clearRect(i * K, r * K, w * K, K);
  for (let r = 0; r < art.rows.length; r++) for (let i = 0; i < 12; i++) { const ch = art.rows[r][i]; if (ch !== "." && pal[ch]) px(i, r, 1, pal[ch]); }
  for (let r = 8; r <= 11; r++) { const o = Math.round(sway * (r - 7) / 4);
    clr(1, r, 2); clr(9, r, 2);
    px(1 + o, r, 1, pal.O); px(10 + o, r, 1, pal.O); px(2 + o, r, 1, pal.hood); px(9 + o, r, 1, pal.hood);
    if (r === 11) { px(1 + o, r + 1, 2, pal.O); px(9 + o, r + 1, 2, pal.O); } }
  if (step) { clr(2, 15, 3); clr(7, 15, 3); px(3, 15, 2, pal.boots); px(8, 15, 2, pal.boots); px(2, 15, 1, pal.O); px(5, 15, 1, pal.O); px(7, 15, 1, pal.O); px(10, 15, 1, pal.O); }
  return (hsc[k] = c);
}
const BSPR = [
"....OOOOOOOO....",
"....OHHHHHHO....",
"....OHHHHHHO....",
"....OHHSSHHO....",
"....OSSSSSSO....",
"....OSESSESO....",
"....OSSSSSSO....",
"....OOSMMSOO....",
"..OFFFSSSSFFFO..",
".OFFFsSSSSsFFFO.",
".OSSOSSSSSSOSSO.",
".OSSOSsSSsSOSSO.",
".OSsOSsSSsSOsSO.",
".OSSOLLGGLLOSSO.",
"..OTTTTTTTTTTO..",
"..OTTTTTTTTTTO..",
"..OTTTTTTTTTTO..",
"..OTTTTOOTTTTO..",
"..OTTTTOOTTTTO..",
"..OKKKKOOKKKKO.."];
const BPAL = { O: "#2a1a1a", H: "#3b2417", S: "#d9a273", s: "#b57d4f", E: "#1c1c1c", M: "#9a6a45", F: "#8a6a43", L: "#4a3320", G: "#f5a623", T: "#6b4a2b", K: "#4a3320" };
const bsc = {};
function allySprite(step) {
  if (bsc[step]) return bsc[step];
  const K = 2 * SC, c = document.createElement("canvas"); c.width = 16 * K; c.height = 20 * K; const q = c.getContext("2d");
  const px = (i, r, w, col) => { q.fillStyle = col; q.fillRect(i * K, r * K, (w || 1) * K, K); };
  for (let r = 0; r < BSPR.length; r++) for (let i = 0; i < 16; i++) { const ch = BSPR[r][i]; if (ch !== "." && BPAL[ch]) px(i, r, 1, BPAL[ch]); }
  if (step) { q.clearRect(2 * K, 19 * K, 12 * K, K); px(1, 19, 1, "#2a1a1a"); px(2, 19, 4, "#4a3320"); px(6, 19, 1, "#2a1a1a"); px(9, 19, 1, "#2a1a1a"); px(10, 19, 4, "#4a3320"); px(14, 19, 1, "#2a1a1a"); }
  return (bsc[step] = c);
}