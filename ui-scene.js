/* ui-scene.js - Penjaga Gerbang v1.20.8: latar peta dan fungsi draw (urutan gambar tiap frame). Butuh DOM.
   Berkas UI kelima dari tujuh. Dimuat setelah ui-actors.js oleh index.html. */
function distPath(px, py) { let best = 1e9; for (const s of SEG) { const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((px - s.a[0]) * dx + (py - s.a[1]) * dy) / (dx * dx + dy * dy))), d = Math.hypot(px - s.a[0] - dx * t, py - s.a[1] - dy * t); if (d < best) best = d; } return best; }
function renderBg() {
  const keep = g; g = bgx; const P = 4;
  const GR = ["#78bf5a", "#82c964", "#6fb352", "#8ad06b"], DT = ["#dcc08e", "#d3b57f", "#e4cb9e", "#cdae78"];
  for (let by = 0; by < H / P; by++) for (let bx2 = 0; bx2 < W / P; bx2++) {
    const cx = bx2 * P + P / 2, cy = by * P + P / 2, d = distPath(cx, cy), n = rn(bx2 * 131 + by * 7 + 3), n2 = rn(bx2 * 17 + by * 91 + 11);
    let col;
    if (d <= 15) col = DT[n < 0.45 ? 0 : n < 0.75 ? 1 : n < 0.92 ? 2 : 3];
    else if (d <= 19.5) col = d > 17.5 ? "#6b4c2a" : "#a98756";
    else col = GR[n < 0.4 ? 0 : n < 0.72 ? 1 : n < 0.9 ? 2 : 3];
    g.fillStyle = col; g.fillRect(bx2 * P, by * P, P, P);
    if (d <= 15 && n2 > 0.93) { g.fillStyle = "#a38a62"; g.fillRect(bx2 * P + 1, by * P + 1, 2, 2); }
  }
  for (let i = 0; i < 140; i++) {
    const x = Math.floor(rn(i * 5 + 1) * (W - 8)) + 2, y = Math.floor(rn(i * 7 + 2) * (H - 8)) + 2; if (distPath(x, y) < 24) continue;
    const k = rn(i * 3 + 5);
    if (k < 0.5) { g.fillStyle = "#4a9a3c"; g.fillRect(x, y + 2, 2, 4); g.fillRect(x + 3, y, 2, 6); g.fillStyle = "#9be07c"; g.fillRect(x + 6, y + 2, 2, 4); }
    else if (k < 0.8) { const fc = ["#ffffff", "#ffe066", "#ff7a8a", "#a3c4ff"][i % 4]; g.fillStyle = "#4a9a3c"; g.fillRect(x + 1, y + 2, 2, 4); g.fillStyle = fc; g.fillRect(x, y, 4, 2); g.fillRect(x + 1, y - 1, 2, 4); g.fillStyle = "#f5a623"; g.fillRect(x + 1, y, 2, 2); }
    else if (k < 0.93) { g.fillStyle = "#2a2a2a"; g.fillRect(x, y + 1, 8, 5); g.fillRect(x + 1, y, 6, 1); g.fillStyle = "#9aa3a8"; g.fillRect(x + 1, y + 1, 6, 4); g.fillStyle = "#c4cbd0"; g.fillRect(x + 1, y + 1, 3, 1); g.fillStyle = "#7d868c"; g.fillRect(x + 4, y + 4, 3, 1); }
    else { g.fillStyle = "#2a2a2a"; g.fillRect(x + 2, y + 4, 4, 5); g.fillStyle = "#6d4c41"; g.fillRect(x + 3, y + 5, 2, 4); g.fillStyle = "#2a2a2a"; g.fillRect(x, y, 8, 5); g.fillStyle = "#e53935"; g.fillRect(x + 1, y + 1, 6, 3); g.fillStyle = "#ffffff"; g.fillRect(x + 2, y + 1, 1, 1); g.fillRect(x + 5, y + 2, 1, 1); }
  }
  const sx = PTS[0][0] + 22, sy = PTS[0][1], ex = PTS[PTS.length - 1][0] - 22, ey = PTS[PTS.length - 1][1];
  g.fillStyle = INK; g.fillRect(sx - 1, sy - 34, 4, 28); g.fillStyle = "#8d6e63"; g.fillRect(sx, sy - 33, 2, 26); g.fillStyle = INK; g.fillRect(sx + 2, sy - 34, 12, 10); g.fillStyle = "#3a7d44"; g.fillRect(sx + 3, sy - 33, 10, 8);
  g.fillStyle = INK; g.fillRect(ex - 1, ey - 36, 4, 30); g.fillStyle = "#8d6e63"; g.fillRect(ex, ey - 35, 2, 28); g.fillStyle = INK; g.fillRect(ex - 12, ey - 36, 12, 10); g.fillStyle = "#c0392b"; g.fillRect(ex - 11, ey - 35, 10, 8);
  outlined("MASUK", 26, 1 * CELL - 4, "#2e6b36"); outlined("BASIS", W - 28, 9 * CELL - 4, "#a02c22");
  g = keep;
}
let shakePh = 0;
function draw() {
  const shk = sim.shake > 0;
  if (shk) { shakePh++; g.save(); g.translate(Math.sin(shakePh * 2.3) * SHAKE_PX, Math.cos(shakePh * 1.7) * SHAKE_PX); }
  g.drawImage(bgc, 0, 0, W, H);
  if (sel) {
    g.fillStyle = "rgba(60,90,200,0.18)"; g.fillRect(sel.c * CELL, sel.r * CELL, CELL, CELL);
    const t = sim.towerAt(sel.c, sel.r);
    if (t) { g.beginPath(); g.arc(t.x, t.y, levelStats(t.type, t.lv, sim.bonus).range, 0, Math.PI * 2); g.strokeStyle = "rgba(60,90,200,0.7)"; g.lineWidth = 1.5; g.stroke(); g.fillStyle = "rgba(60,90,200,0.07)"; g.fill(); }
  }
  for (const t of sim.towers) drawTower(t);
  for (const f of sim.fx) {
    const a = Math.max(0, f.t / f.T);
    if (f.k === "line") { g.beginPath(); g.moveTo(f.x1, f.y1); g.lineTo(f.x2, f.y2); g.strokeStyle = f.col; g.globalAlpha = a; g.lineWidth = f.w || 2.5; g.stroke(); g.globalAlpha = 1; }
    else if (f.k === "cone") { g.beginPath(); g.moveTo(f.x, f.y); g.arc(f.x, f.y, f.r, f.a - 0.6, f.a + 0.6); g.closePath(); g.fillStyle = "#ff7043"; g.globalAlpha = a * 0.55; g.fill(); g.beginPath(); g.arc(f.x, f.y, f.r, 0, Math.PI * 2); g.strokeStyle = "#ff7043"; g.lineWidth = 1; g.globalAlpha = a * 0.5; g.stroke(); g.globalAlpha = 1; }
    else if (f.k === "slash") { const p = 1 - a, q = Math.min(1, p * 1.7), cx = f.x1 + (f.x2 - f.x1) * q, cy = f.y1 + (f.y2 - f.y1) * q, sw = (f.d || 1) * (p - 0.5) * 0.9;
      g.save(); g.translate(cx, cy); g.rotate(f.a + sw); g.lineCap = "round";
      g.beginPath(); g.arc(0, 0, f.r, -1.15, 1.15); g.strokeStyle = "#ffffff"; g.globalAlpha = Math.min(1, a * 1.2); g.lineWidth = 5; g.stroke();
      g.beginPath(); g.arc(0, 0, f.r, -1.0, 1.0); g.strokeStyle = "#f5a623"; g.globalAlpha = Math.min(1, a * 1.4); g.lineWidth = 2; g.stroke();
      if (p > 0.55) { g.globalAlpha = a; g.strokeStyle = "#fff6d5"; g.lineWidth = 1.5; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(f.r * 0.5, i * 5); g.lineTo(f.r * 0.5 + 8 * (p - 0.5), i * 9); g.stroke(); } }
      g.restore(); g.globalAlpha = 1; g.lineCap = "butt"; }
    else if (f.k === "whirl") { const p = 1 - a; g.save(); g.translate(f.x, f.y); g.lineCap = "round"; g.strokeStyle = "#ffffff"; g.lineWidth = 4;
      for (let i = 0; i < 3; i++) { g.beginPath(); g.globalAlpha = a * (0.9 - i * 0.2); g.arc(0, 0, f.r * (0.45 + 0.5 * Math.min(1, p * 1.5)), p * 12 + i * 2.094, p * 12 + i * 2.094 + 1.2); g.stroke(); }
      g.restore(); g.globalAlpha = 1; g.lineCap = "butt"; }
    else if (f.k === "ring") { g.beginPath(); g.arc(f.x, f.y, f.r * (1.2 - a * 0.4), 0, Math.PI * 2); g.fillStyle = f.col; g.globalAlpha = a * 0.4; g.fill(); g.globalAlpha = 1; }
    else if (f.k === "spark") { g.globalAlpha = a * 0.9; g.fillStyle = "#f5a623"; g.fillRect(f.x - 1.5, f.y - (1 - a) * 8, 3, 3); g.globalAlpha = 1; }
    else { g.fillStyle = "#c0392b"; g.globalAlpha = a; g.font = "bold 12px sans-serif"; g.textAlign = "center"; g.fillText(f.txt, f.x, f.y - (1 - a) * 14); g.globalAlpha = 1; }
  }
  for (const e of sim.enemies) (ENEMIES[e.type].fly ? drawDragon(e) : drawMonster(e));
  if (anyNagaWarn(sim.enemies)) {
    const T = sim.time, full = fxFull(), a = full ? 0.35 + 0.4 * Math.sin(T * 7) : 0.7;
    g.globalAlpha = a; g.fillStyle = "rgba(192,57,43,0.28)"; g.beginPath(); g.arc(FLY_B[0], FLY_B[1], 13, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#c0392b"; g.lineWidth = 3; g.beginPath(); g.arc(FLY_B[0], FLY_B[1], 13 + (full ? Math.sin(T * 7) * 2 : 0), 0, Math.PI * 2); g.stroke();
    g.globalAlpha = 1; drawNagaWarn(full ? a + 0.3 : 0.85);
  }
  if (sim.ally) drawAlly();
  drawHero();
  if (sim.over()) { g.fillStyle = "rgba(255,255,255,0.8)"; g.fillRect(0, H / 2 - 50, W, 100); g.fillStyle = sim.status === "menang" ? "#2e8b57" : "#c0392b"; g.font = "bold 28px sans-serif"; g.textAlign = "center"; g.fillText(sim.status === "menang" ? "BATU TERPECAHKAN!" : "BASIS JEBOL", W / 2, H / 2 + 8); }
  if (shk) g.restore();
}