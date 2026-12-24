# Kota Pemburu v0.2.0

Game manajemen kota pemburu monster (terinspirasi genre tycoon). Offline, tanpa iklan, tanpa server, satu file HTML.

## Isi paket
- index.html, sw.js, manifest.webmanifest, icon-192.png, icon-512.png: berkas game.
- uji/sim-kota.js dan uji/uji-kota.js: tes logika (jalankan: node uji/uji-kota.js).

## Memasang ke GitHub Pages (di folder terpisah)
Di repositori Game-ku buat folder "kota", lalu unggah 5 berkas game ke dalam folder itu.
Alamatnya: https://bierty1.github.io/Game-ku/kota/

## Yang sudah ada (v0.2.0)
- Sudut pandang isometrik (miring) seperti Evil Hunter Tycoon: peta lebih besar dari layar, geser dengan jari, cubit atau tombol +/- untuk zoom, tombol Kota/Hutan untuk berpindah area.
- Kota dengan 5 bangunan (Penginapan, Kedai, Pandai Besi, Toko, Tempat Latihan), tiap bangunan sampai Lv 8.
- Pemburu (Petarung, Pemanah, Penyihir) datang sendiri, berburu monster otomatis, naik level sampai 30, pulang beristirahat.
- Kemajuan berjalan saat game ditutup (maksimum 8 jam), dihitung saat dibuka lagi.
- Simpan otomatis, unduh/impor cadangan, mulai ulang.
