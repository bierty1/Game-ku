#!/usr/bin/env node
/* build.js - Periksa sintaks lalu susun unduh/penjaga-gerbang.zip. Jalankan: node build.js
   ZIP memuat berkas game, build.js, dan seluruh dev/ (uji dan simulasi) untuk tinjauan. Untuk hosting, salin hanya berkas game. */
"use strict";
const fs = require("fs"), path = require("path"), zlib = require("zlib"), { spawnSync } = require("child_process");
const ROOT = __dirname;
const GAME_FILES = ["index.html", "data.js", "sim.js", "brain.js", "ui-core.js", "ui-draw.js", "ui-sprites.js", "ui-actors.js", "ui-scene.js", "ui-panel.js", "ui-settings.js", "sw.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "CHANGELOG.txt"];
function walkDev(dir, prefix) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = prefix ? prefix + "/" + entry.name : entry.name;
    if (entry.isDirectory()) out.push(...walkDev(full, rel));
    else out.push("dev/" + rel);
  }
  return out;
}
const FILES = GAME_FILES.concat(["build.js"], walkDev(path.join(ROOT, "dev"), ""));

function fail(msg) { console.error("GAGAL: " + msg); process.exit(1); }

for (const f of FILES) if (!fs.existsSync(path.join(ROOT, f))) fail("berkas tidak ada: " + f);
for (const f of ["data.js", "sim.js", "brain.js", "ui-core.js", "ui-draw.js", "ui-sprites.js", "ui-actors.js", "ui-scene.js", "ui-panel.js", "ui-settings.js", "sw.js", "build.js"]) {
  const r = spawnSync(process.execPath, ["--check", f], { cwd: ROOT, encoding: "utf8" });
  if (r.status !== 0) fail("sintaks " + f + ":\n" + ((r.stderr || "") + (r.stdout || "")).trim());
  console.log("Sintaks OK: " + f);
}

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function dosTime(d) {
  return {
    time: ((d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2)) & 0xffff,
    date: (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff
  };
}

const parts = [], central = [];
let offset = 0;
for (const name of FILES) {
  const full = path.join(ROOT, name), data = fs.readFileSync(full), st = fs.statSync(full);
  const comp = zlib.deflateRawSync(data, { level: 9 });
  const nameBuf = Buffer.from(name, "utf8");
  const crc = crc32(data), { time, date } = dosTime(st.mtime);
  const lh = Buffer.alloc(30);
  lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0, 6); lh.writeUInt16LE(8, 8);
  lh.writeUInt16LE(time, 10); lh.writeUInt16LE(date, 12); lh.writeUInt32LE(crc, 14);
  lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22);
  lh.writeUInt16LE(nameBuf.length, 26); lh.writeUInt16LE(0, 28);
  parts.push(lh, nameBuf, comp);
  const ch = Buffer.alloc(46);
  ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0, 8); ch.writeUInt16LE(8, 10);
  ch.writeUInt16LE(time, 12); ch.writeUInt16LE(date, 14); ch.writeUInt32LE(crc, 16);
  ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nameBuf.length, 28);
  ch.writeUInt16LE(0, 30); ch.writeUInt16LE(0, 32); ch.writeUInt16LE(0, 34); ch.writeUInt16LE(0, 36);
  ch.writeUInt32LE(0, 38); ch.writeUInt32LE(offset, 42);
  central.push(ch, nameBuf);
  offset += lh.length + nameBuf.length + comp.length;
  console.log("  " + name + " (" + data.length + " byte)");
}
const cd = Buffer.concat(central);
const eocd = Buffer.alloc(22);
eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(0, 4); eocd.writeUInt16LE(0, 6);
eocd.writeUInt16LE(FILES.length, 8); eocd.writeUInt16LE(FILES.length, 10);
eocd.writeUInt32LE(cd.length, 12); eocd.writeUInt32LE(offset, 16); eocd.writeUInt16LE(0, 20);
const outDir = path.join(ROOT, "unduh"), out = path.join(outDir, "penjaga-gerbang.zip");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(out, Buffer.concat([...parts, cd, eocd]));
console.log("Zip dibuat: unduh/penjaga-gerbang.zip (" + fs.statSync(out).size + " byte, " + FILES.length + " berkas)");
console.log("Catatan: ZIP ini memuat dev/ dan build.js; untuk hosting salin hanya berkas game.");
console.log("Build lulus.");
