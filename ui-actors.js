/* ui-actors.js - Penjaga Gerbang v1.20.8: gambar Barbarian dan hero (bilah HP, amarah, tumbang). Butuh DOM.
   Berkas UI keempat dari tujuh. Dimuat setelah ui-sprites.js oleh index.html. */
function drawAlly() {
  const a = sim.ally, x = a.x, y = a.y, T = sim.time, mv = a.tx != null, st = mv && Math.floor(T * 7) % 2 ? 1 : 0;
  if (a.down > 0) {
    g.globalAlpha = 0.45; g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.strokeStyle = "#c0392b"; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1;
    outlined("PULIH " + Math.ceil(a.down) + "s", x, y - 16, "#8b2e1f");
    return;
  }
  const rage = sim.allyRage();
  if (rage) { g.fillStyle = "rgba(224,68,62,0.22)"; g.beginPath(); g.arc(x, y, 19 + Math.sin(T * 9) * 2, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "rgba(0,0,0,0.25)"; g.beginPath(); g.ellipse(x, y + 16, 13, 3.5, 0, 0, Math.PI * 2); g.fill();
  if (a.skillCd <= 0) { g.beginPath(); g.arc(x, y, 21 + Math.sin(T * 5) * 1.5, 0, Math.PI * 2); g.strokeStyle = "rgba(192,57,43,0.7)"; g.lineWidth = 2; g.stroke(); }
  g.drawImage(allySprite(st), Math.round(x - 16), Math.round(y - 24 - st), 32, 40);
  const hx = x + 8, hy = y - 2, spin = a.sp > 0, base = a.ang == null ? -0.6 : a.ang, pr = a.sw > 0 ? 1 - a.sw / ALLY.swing : 1, d = a.sd === -1 ? -1 : 1;
  const ang = spin ? base + (1 - a.sp / ALLY.spinT) * Math.PI * 6 : a.sw > 0 ? base + d * (-1.5 + 3 * pr) : base + Math.sin(T * 2) * 0.05;
  g.save(); g.translate(hx, hy); g.rotate(ang);
  g.fillStyle = INK; g.fillRect(-5, -3, 34, 6); g.fillStyle = "#8d6e63"; g.fillRect(-4, -2, 32, 4); g.fillStyle = "#6d4c41"; g.fillRect(-4, 0, 32, 1);
  const blade = (m) => { g.beginPath(); g.moveTo(18, -2 * m); g.lineTo(12, -11 * m); g.quadraticCurveTo(22, -21 * m, 34, -11 * m); g.lineTo(27, -2 * m); g.closePath(); };
  g.lineJoin = "round"; g.lineWidth = 2; g.strokeStyle = INK;
  for (const m of [1, -1]) { blade(m); g.fillStyle = "#9fb0bb"; g.fill(); g.stroke(); g.beginPath(); g.moveTo(14, -10 * m); g.quadraticCurveTo(22, -18.5 * m, 32, -10.5 * m); g.strokeStyle = "#f2f6f8"; g.lineWidth = 1.5; g.stroke(); g.strokeStyle = INK; g.lineWidth = 2;
    g.beginPath(); g.moveTo(18, -2 * m); g.lineTo(16, -7 * m); g.lineTo(22, -8 * m); g.lineTo(23, -2 * m); g.closePath(); g.fillStyle = "#6b7b86"; g.fill(); }
  g.beginPath(); g.moveTo(28, -2.5); g.lineTo(38, 0); g.lineTo(28, 2.5); g.closePath(); g.fillStyle = "#cfd8dc"; g.fill(); g.stroke();
  g.fillStyle = INK; g.fillRect(16, -3.5, 14, 7); g.fillStyle = "#f5a623"; g.fillRect(17, -2.5, 3, 5); g.fillStyle = "#6b7b86"; g.fillRect(20, -2.5, 9, 5);
  g.restore();
  g.fillStyle = INK; g.fillRect(hx - 3.5, hy - 3.5, 7, 7); g.fillStyle = "#d9a273"; g.fillRect(hx - 2.5, hy - 2.5, 5, 5);
  if (rage) { g.fillStyle = "#e0443e"; g.fillRect(x - 4, y - 41, 8, 3); g.fillRect(x - 1, y - 46, 2, 4); g.fillStyle = "#ffd770"; g.fillRect(x - 1, y - 41, 2, 2); }
  const bar = (bx, by, w, r, col) => { g.fillStyle = INK; g.fillRect(bx - 1, by - 1, w + 2, 4); g.fillStyle = col; g.fillRect(bx, by, Math.round(w * r), 2); };
  const ar = Math.max(0, Math.min(1, a.hp / sim.allyMaxHp()));
  bar(x - 10, y - 28, 20, ar, ar > 0.5 ? "#3fae6a" : ar > 0.3 ? "#f5a623" : "#e0443e");
  bar(x - 8, y - 34, 16, a.amarah / AMARAH_MAX, a.amarahT > 0 ? "#ffd770" : "#e07a2b");
  if (a.amarahT > 0) outlined("AMARAH", x, y - 50, "#c0392b");
  outlined("Barbar " + a.lv, x, y + 30, "#8b2e1f");
}
function drawHero() {
  const hh = sim.hero, x = hh.x, y = hh.y, T = sim.time;
  if (hh.down > 0) {
    g.globalAlpha = 0.45; g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.strokeStyle = "#c0392b"; g.lineWidth = 2; g.stroke(); g.globalAlpha = 1;
    outlined("PULIH " + Math.ceil(hh.down) + "s", x, y - 16, "#8b2e1f");
    return;
  }
  if (hh.tx != null) { g.beginPath(); g.arc(hh.tx, hh.ty, 5, 0, Math.PI * 2); g.strokeStyle = "#f5a623"; g.lineWidth = 1.5; g.setLineDash ? g.setLineDash([3, 3]) : 0; g.stroke(); g.setLineDash ? g.setLineDash([]) : 0; }
  if (hh.skillCd <= 0) { g.beginPath(); g.arc(x, y, 17 + Math.sin(T * 5) * 1.5, 0, Math.PI * 2); g.strokeStyle = "rgba(245,166,35,0.7)"; g.lineWidth = 2; g.stroke(); }
  const mv = hh.tx != null, sw0 = Math.sin(T * 3.2) * 1.2 + (mv ? -Math.sign(hh.tx - x) * 1.6 : 0), bob = mv && Math.floor(T * 8) % 2 ? -1 : 0;
  g.fillStyle = "rgba(0,0,0,0.22)"; g.beginPath(); g.ellipse(x, y + 16, 10, 3, 0, 0, Math.PI * 2); g.fill();
  const archer = sim.heroDef().ranged, sway = Math.max(-2, Math.min(2, Math.round(sw0))), stp = mv && Math.floor(T * 8) % 2 ? 1 : 0;
  const spr = heroSprite(hh.kind, sway, stp);
  g.drawImage(spr, Math.round(x - 12), Math.round(y - 18 + bob), 24, 34);
  const hx = x + 5, hy = y - 1, spin = hh.sp > 0, base = hh.ang == null ? -0.9 : hh.ang, pr = hh.sw > 0 ? 1 - hh.sw / SWING : 1, d = hh.sd === -1 ? -1 : 1;
  const ang = spin ? base + (1 - hh.sp / SPIN) * Math.PI * 4 : hh.sw > 0 ? base + d * (-1.3 + 2.6 * pr) : base + Math.sin(T * 2) * 0.05;
  if (spin || hh.sw > 0) { g.beginPath(); g.arc(hx, hy, 24, spin ? ang - 1.6 : Math.min(base + d * -1.3, ang), spin ? ang : Math.max(base + d * -1.3, ang)); g.strokeStyle = "rgba(255,255,255,0.65)"; g.lineWidth = 3; g.lineCap = "round"; g.stroke(); g.lineCap = "butt"; }
  g.save(); g.translate(hx, hy); g.rotate(ang);
  if (archer) {
    g.lineCap = "round";
    g.beginPath(); g.arc(7, 0, 13, -1.15, 1.15); g.strokeStyle = "#16281c"; g.lineWidth = 4; g.stroke();
    g.beginPath(); g.arc(7, 0, 13, -1.15, 1.15); g.strokeStyle = "#a1783f"; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.moveTo(7 + Math.cos(-1.15) * 13, Math.sin(-1.15) * 13); g.lineTo(7 + Math.cos(1.15) * 13, Math.sin(1.15) * 13); g.strokeStyle = "#f2f6f8"; g.lineWidth = 1; g.stroke();
    g.lineCap = "butt";
    if (hh.sw > 0) { const p = 1 - hh.sw / SWING; g.fillStyle = "#ffd770"; g.fillRect(4 + p * 10, -1, 16, 2); g.fillStyle = "#ff6d00"; g.fillRect(19 + p * 10, -2, 4, 4); }
  } else {
  g.fillStyle = INK; g.fillRect(3, -3, 28, 6); g.fillRect(31, -1, 2, 2);
  g.fillStyle = "#e8eef2"; g.fillRect(6, -2, 24, 4); g.fillRect(30, -1, 2, 2); g.fillStyle = "#9fb0bb"; g.fillRect(6, 0, 24, 1); g.fillStyle = "#ffffff"; g.fillRect(8, -2, 14, 1);
  g.fillStyle = INK; g.fillRect(2, -6, 6, 12); g.fillStyle = "#f5a623"; g.fillRect(3, -5, 4, 10); g.fillStyle = "#ffd770"; g.fillRect(3, -5, 4, 2);
  g.fillStyle = INK; g.fillRect(-5, -2, 8, 4); g.fillStyle = "#8d6e63"; g.fillRect(-4, -1, 6, 2); g.fillStyle = "#f5a623"; g.fillRect(-6, -2, 2, 4);
  }
  g.restore();
  g.fillStyle = INK; g.fillRect(hx - 3, hy - 3, 6, 6); g.fillStyle = "#ffd9b0"; g.fillRect(hx - 2, hy - 2, 4, 4);
  if (archer && hh.skillCd <= 0) {
    const t = fxFull() ? Math.abs(Math.sin(T * 6)) : 1, s2 = 3 + 2 * t;
    g.save(); g.translate(x + 13, y - 16); g.rotate(Math.PI / 4); g.globalAlpha = 0.55 + 0.45 * t;
    g.fillStyle = "#ffd770"; g.fillRect(-s2, -1, s2 * 2, 2); g.fillRect(-1, -s2, 2, s2 * 2);
    g.fillStyle = "#fffbe8"; g.fillRect(-1, -1, 2, 2); g.restore(); g.globalAlpha = 1;
  }
  const mx = sim.heroMaxHp(), rat = Math.max(0, Math.min(1, hh.hp / mx));
  g.fillStyle = INK; g.fillRect(x - 11, y - 25, 22, 4); g.fillStyle = rat > 0.5 ? "#3fae6a" : rat > 0.25 ? "#f5a623" : "#e0443e"; g.fillRect(x - 10, y - 24, Math.round(20 * rat), 2);
  outlined("Hero " + hh.lv, x, y + 28, "#1f4fa8");
}
function outlined(txt, x, y, col) { g.font = "bold 9px \"Courier New\", monospace"; g.textAlign = "center"; g.lineWidth = 3; g.strokeStyle = "#f7f5ee"; g.lineJoin = "round"; g.strokeText(txt, x, y); g.fillStyle = col; g.fillText(txt, x, y); g.lineJoin = "round"; }