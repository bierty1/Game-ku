/* ui-draw.js - Penjaga Gerbang v1.20.8: warna tinta, jalur, gambar menara, dan peta piksel monster. Butuh DOM.
   Berkas UI kedua dari tujuh. Dimuat setelah ui-core.js oleh index.html. */
const INK = "#2b2b2b", rn = (a) => { const x = Math.sin(a * 127.1) * 43758.5453; return x - Math.floor(x); };
const PATHP = (() => { const o = []; for (let i = 1; i < PTS.length; i++) { const a = PTS[i - 1], b = PTS[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 18)); for (let k = 0; k < n; k++) { const t = k / n, nx = (rn(i * 31 + k) - 0.5) * 2.4, ny = (rn(i * 57 + k + 9) - 0.5) * 2.4; o.push([a[0] + (b[0] - a[0]) * t + nx, a[1] + (b[1] - a[1]) * t + ny]); } } o.push(PTS[PTS.length - 1]); return o; })();
function strokePath(w, col) { g.beginPath(); PATHP.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.lineWidth = w; g.strokeStyle = col; g.lineJoin = "round"; g.lineCap = "round"; g.stroke(); }
function blob(x, y, r, seed) { g.beginPath(); const n = 14; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, rr = r * (1 + (rn(seed * 3 + (i % n)) - 0.5) * 0.14); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); }
function eyes(x, y, s) { for (const dx of [-s, s]) { g.beginPath(); g.arc(x + dx, y, s * 0.8, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 1; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.arc(x + dx, y + 0.5, s * 0.35, 0, Math.PI * 2); g.fillStyle = INK; g.fill(); } }
const TBASE = {"base":["OO.OOOOOO.OO","OSOSSSSSSOSO","OSSSSSSSSSSO","OSSsSSSSsSSO","OSSSSCCSSSSO","OSsSSCCSSsSO","OSSSSCCSSSSO","OSSSsSSsSSSO","OsSSSSSSSSsO","OOOOOOOOOOOO"],"magic":[".....OO.....","....OPPO....","...OPPPPO...","...OPPPPO...","..OPPPPPPO..",".OOOOOOOOOO.","..OSSSSSSO..","..OSsSSsSO..","..OSYSSYSO..","..OSSSSSSO..",".OSSSSSSSSO.","OOOOOOOOOOOO"]};
const TPAL = {
  wood: { S: "#b98a5a", s: "#8d6a3f" }, stone: { S: "#b0b7bd", s: "#8a929a" }, magic: { S: "#8e7cc3", s: "#6a5aa0", P: "#5b3fa3", Y: "#ffe066" }
};
const tsc = {};
function towerBase(kind, style, col) {
  const key = kind + style + col; if (tsc[key]) return tsc[key];
  const rows = TBASE[kind], pal = Object.assign({ O: "#2a2a2a", C: col }, TPAL[style]), K = 2 * SC, c = document.createElement("canvas"); c.width = rows[0].length * K; c.height = rows.length * K; const q = c.getContext("2d");
  for (let r = 0; r < rows.length; r++) for (let i = 0; i < rows[r].length; i++) { const ch = rows[r][i]; if (ch !== "." && pal[ch]) { q.fillStyle = pal[ch]; q.fillRect(i * K, r * K, K, K); } }
  return (tsc[key] = c);
}
const TSTYLE = { busur: "wood", meriam: "wood", mesin: "wood", kurcaci: "stone", sniper: "stone", roket: "stone", api: "stone" };
function bx(x, y, w, h, c) { g.fillStyle = INK; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = c; g.fillRect(x, y, w, h); }
function drawTower(t) {
  const x = t.x, y = t.y, b = TOWERS[t.type], T = sim.time;
  if (t.type === "tesla") {
    const spr = towerBase("magic", "magic", b.col); g.drawImage(spr, Math.round(x - 12), Math.round(y - 10), 24, 26);
    const pu = 0.5 + 0.5 * Math.sin(T * 4 + t.c); g.beginPath(); g.arc(x, y - 15, 5.5 + pu, 0, Math.PI * 2); g.fillStyle = "rgba(209,196,255," + (0.25 + 0.2 * pu).toFixed(2) + ")"; g.fill();
    g.beginPath(); g.arc(x, y - 15, 3.5, 0, Math.PI * 2); g.fillStyle = "#e6dcff"; g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke();
  } else {
    g.drawImage(towerBase("base", TSTYLE[t.type] || "stone", b.col), Math.round(x - 12), Math.round(y - 2), 24, 20);
    const hc = { busur: "#2f6f3f", meriam: "#6d4c41", mesin: "#3b6e55", kurcaci: "#b0b7bd", sniper: "#3d6b4a", roket: "#b0b7bd", api: "#6d4c41" }[t.type] || "#6d4c41";
    const dwarf = t.type === "kurcaci" || t.type === "roket";
    bx(x - 4, y - 11, 8, 8, "#e3b88c"); bx(x - 5, y - 13, 10, 5, hc);
    if (dwarf) { g.fillStyle = "#e07b2f"; g.fillRect(x - 4, y - 6, 8, 4); g.fillStyle = INK; g.fillRect(x - 6, y - 14, 2, 3); g.fillRect(x + 4, y - 14, 2, 3); }
    g.fillStyle = INK; g.fillRect(x - 2, y - 8, 1, 1); g.fillRect(x + 1, y - 8, 1, 1);
    g.save(); g.translate(x, y - 2); g.rotate(t.ang);
    if (t.type === "busur") {
      g.lineCap = "round"; g.lineWidth = 5; g.strokeStyle = INK; g.beginPath(); g.arc(6, 0, 10, -1.15, 1.15); g.stroke(); g.lineWidth = 3; g.strokeStyle = "#8d5a2b"; g.beginPath(); g.arc(6, 0, 10, -1.15, 1.15); g.stroke();
      g.lineWidth = 1; g.strokeStyle = "#f2f2f2"; g.beginPath(); g.moveTo(6 + 10 * Math.cos(-1.15), 10 * Math.sin(-1.15)); g.lineTo(6 + 10 * Math.cos(1.15), 10 * Math.sin(1.15)); g.stroke();
      bx(2, -1, 16, 2, "#d7ccc8"); bx(17, -2, 4, 4, "#cfd8dc"); g.lineCap = "butt";
    } else if (t.type === "meriam") {
      bx(-9, -5, 6, 10, "#546e7a"); bx(-4, -2, 20, 4, "#8d6a3f"); g.beginPath(); g.arc(18, 0, 5.5, 0, Math.PI * 2); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(18, 0, 4, 0, Math.PI * 2); g.fillStyle = "#9e9e9e"; g.fill();
    } else if (t.type === "mesin") {
      bx(-6, -3, 20, 6, "#a77b4b"); bx(0, -9, 10, 6, "#d4a017"); for (const oy of [-4, -0.75, 2.5]) bx(14, oy, 9, 2.5, "#cfd8dc");
    } else if (t.type === "kurcaci") {
      bx(-9, -3, 10, 6, "#6d4c41"); bx(0, -2, 23, 4, "#546e7a"); bx(13, -3, 3, 6, "#d4a017"); bx(5, -3, 3, 6, "#d4a017");
    } else if (t.type === "sniper") {
      bx(-9, -3, 10, 5, "#6d4c41"); bx(0, -1.5, 34, 3, "#37474f"); bx(8, -6, 10, 3, "#d4a017"); bx(30, -3, 3, 6, "#455a64");
    } else if (t.type === "roket") {
      bx(-3, -6, 19, 12, "#b8860b"); bx(5, -7, 3, 14, "#8a6508"); bx(16, -7, 4, 14, "#455a64"); bx(20, -4, 2, 8, "#e53935");
    } else {
      bx(-2, -6, 13, 12, "#4caf50"); bx(11, -4, 8, 8, "#66bb6a"); bx(4, -9, 3, 4, "#e0d6c3"); bx(4, 5, 3, 4, "#e0d6c3"); g.fillStyle = "#ffe066"; g.fillRect(8, -4, 2, 2); g.fillRect(8, 2, 2, 2);
      if (t.cd > 0 && t.cd < 0.12 * 0.9) { g.beginPath(); g.moveTo(19, -3); g.lineTo(27, 0); g.lineTo(19, 3); g.closePath(); g.fillStyle = "#ff7043"; g.fill(); }
    }
    g.restore();
  }
  outlined(b.sh || b.nm, x, y + 21, b.col);
  for (let i = 0; i < t.lv; i++) { g.beginPath(); g.arc(x + 13 - i * 6, y - 15, 2.2, 0, Math.PI * 2); g.fillStyle = "#f5a623"; g.fill(); g.lineWidth = 1; g.strokeStyle = INK; g.stroke(); }
}
function tri(x1, y1, x2, y2, x3, y3, fill) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.closePath(); g.fillStyle = fill; g.fill(); g.stroke(); }
function dot(x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); }