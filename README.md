# Kota Pemburu v0.8.5

Game manajemen kota pemburu monster (terinspirasi genre tycoon). Offline, tanpa iklan, tanpa server, satu file HTML.

## Isi paket
- index.html, sw.js, manifest.webmanifest, icon-192.png, icon-512.png: berkas game.
- uji/sim-kota.js dan uji/uji-kota.js: tes logika (jalankan: node uji/uji-kota.js).

## Memasang ke GitHub Pages (di folder terpisah)
Di repositori Game-ku buat folder "kota", lalu unggah 5 berkas game ke dalam folder itu.
Alamatnya: https://bierty1.github.io/Game-ku/kota/

## Yang sudah ada (v0.8.5)
- Tampilan isometrik: geser, cubit/zoom, tombol Kota/Hutan.
- Siklus siang-malam; Toko buka siang saja, malam ke pedagang keliling (75%).
- 7 bangunan: Penginapan, Kedai, Pandai Besi, Toko, Tempat Latihan, Klinik, Gerbang Dungeon.
- Pemburu mampir ke Klinik/Kedai/Toko/Pandai Besi sepulang berburu; berlatih sebelum berangkat.
- Perlengkapan (senjata/baju, tier 1-12); tier 9-12 butuh Inti dari bos.
- Dungeon: pemburu lv5+ turun lantai demi lantai (bos tiap 5 lantai menjatuhkan Inti). Maks lantai = 2 + 3 x level Gerbang.
- Bos lapangan: muncul tiap 7 menit (menang sekitar 70% dalam permainan nyata); pemburu yang berburu di hutan menyerang bersama, ada bilah HP dan batas waktu 150 detik.
- Kota dengan 5 bangunan (Penginapan, Kedai, Pandai Besi, Toko, Tempat Latihan), tiap bangunan sampai Lv 8.
- Pemburu (Petarung, Pemanah, Penyihir) datang sendiri, berburu monster otomatis, naik level sampai 30, pulang beristirahat.
- Kemajuan berjalan saat game ditutup (maksimum 8 jam), dihitung saat dibuka lagi.
- Simpan otomatis, unduh/impor cadangan, mulai ulang.

## Catatan v0.8.5
- PERBAIKAN PENTING: simpanan yang dibuat saat bos lapangan aktif (v0.6.0-v0.6.1) bisa gagal dibaca dan terhapus. Sudah diperbaiki; simpanan lama tetap terbaca.
- Simpanan yang tidak bisa dibaca kini dikarantina di kp_save_v1_rusak, tidak dihapus.
- Catch-up saat game ditutup dihitung bertahap (tidak membekukan layar).
- Hemat baterai (30 fps) dan tidak menggambar ulang saat dijeda.
- v0.8.5: sprite dipanaskan saat mulai (pemanasan ~2 ms), catch-up dipecah 1200 detik per bagian.

## Catatan v0.8.5
- Bala bantuan: begitu bos lapangan muncul, semua pemburu sehat (HP 50% ke atas) dipanggil dari kota, jalan, dan dungeon. Bos bersiap 8 detik, lalu HP-nya dihitung dari pemburu yang benar-benar bergabung.
- Mundur bertahap: serangan menyusut seiring HP turun, pemburu di bawah 25% HP mundur ke belakang, pulih cepat, dan kembali menyerang di 60% HP.
- Hadiah bos naik bersama jumlah pemburu yang bergabung.
- v0.8.5: hadiah emas bos = maks(rumus dasar, pendapatan rata-rata 10 menit x 160 detik) x (0,6 + 0,05 x jumlah bergabung). Mengganti waktu perburuan yang hilang saat bos.
- v0.8.5: optimasi gambar. Bangunan, gerbang, pohon, dan pemburu (bayangan + senjata) di-cache sebagai sprite; teks di-cache (maks 96 entri, dikosongkan saat halaman disembunyikan); bila gambar rata-rata >10 ms pada 60 fps, otomatis turun ke 30 fps (tidak disimpan).
- v0.8.5: daftar urutan gambar memakai item statis ber-cache + penggabungan terurut; jalur jalan pemburu di-cache dan perhitungan posisi tanpa alokasi; angka "+emas" digambar dari cache glyph (bukan cache teks per string).
- v0.8.5: pertarungan bos. Garis serangan dikumpulkan dan digambar sekali (maks 40 garis), entri urutan gambar dipakai ulang tanpa alokasi, sortir sisip stabil, hitungan pemburu bos (raidN) disimpan sekali per langkah.
- Tes batas: 17 tes baru (batas pemburu, ambang 50%/25%/60%, 8 d bersiap, 180 d tinggal, batas hadiah dan luring).
