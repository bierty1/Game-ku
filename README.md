# Penjaga Gerbang

Game tower defense pixel art, JavaScript murni tanpa engine. Jalan di peramban dan HP, bisa dipasang sebagai PWA.

Versi: 1.20.8. Riwayat perubahan ada di `CHANGELOG.txt`.

## Menjalankan

Buka lewat server statis atau GitHub Pages (HTTPS atau localhost), mis. `python3 -m http.server`, lalu buka `index.html`.
Dibuka langsung dari berkas lokal, game tetap jalan tanpa fitur pasang dan offline.

## Uji dan simulasi

Butuh Node.js. Dari akar repositori:

- `node dev/test-all.js` menjalankan semua uji.
- `node dev/sim-balance.js` dan `dev/sim-*.js` menjalankan simulasi keseimbangan.
- `node build.js` memeriksa sintaks lalu menyusun `unduh/penjaga-gerbang.zip` (berisi game, `build.js`, dan `dev/`).

## Berkas

Game: `index.html`, `data.js`, `sim.js`, `brain.js`, `ui-*.js`, `sw.js`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png`.
Pendukung: `dev/` (uji dan simulasi), `build.js`, `CHANGELOG.txt`.

Tiap rilis: samakan `GAME_VERSION` (`data.js`), `VERSION` (`sw.js`), komentar kepala berkas, dan `CHANGELOG.txt`.
