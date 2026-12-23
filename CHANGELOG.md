# Changelog - Penjaga Gerbang

Format mengikuti [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/) dan penomoran semantik (MAJOR.MINOR.PATCH).
Catatan versi 1.0.0 sampai 1.2.0 disusun ulang dari riwayat pengembangan; tanggal rilis tidak tercatat.

## [1.8.0] - 2026-12-24

### Diubah
- **Peta pixel art**: rumput berpetak piksel dengan beberapa nuansa hijau, jalur tanah berpinggir cokelat dengan kerikil, serta hiasan acak (rumpun, bunga, batu, jamur). Papan penunjuk MASUK (bendera hijau) dan BASIS (bendera merah) di ujung jalur. Peta digambar sekali ke kanvas latar, jadi tidak menambah beban per frame.
- **Animasi langkah monster**: slime memipih dan memanjang bergantian, sedangkan goblin, serigala, orc, dan Ogre mengangkat kaki kiri dan kanan bergantian. Langkah mengikuti jarak tempuh (monster cepat melangkah lebih sering), dan sprite dibalik saat berjalan ke kiri.

## [1.7.0] - 2026-12-24

### Ditambahkan
- **Menara baru: Senapan Kurcaci** (140 emas, jarak 105, damage 11, jeda 0,3 detik, menembus 35% armor). Berdiri berdampingan dengan **Panah Beruntun** (menara lama "Senapan Mesin"), sehingga kini ada 8 menara.

### Diubah
- **Semua menara bertema fantasi dan bergaya pixel art**: Busur Pemburu, Katapel Batu, Panah Beruntun (balista berpeluru rentetan), Senapan Kurcaci, Penembak Musket (laras panjang), Bombard Kurcaci, Menara Naga (kepala naga), dan Menara Petir (menara sihir dengan kristal berdenyut).
- Penembak di tiap menara berputar mengikuti sasaran. Kurcaci berjenggot jingga, pemanah berkerudung.
- Angka kekuatan menara lama tidak berubah (hanya nama dan tampilan), jadi keseimbangan sama seperti sebelumnya.
- Garis tembakan tebal kini khusus Musket; rentetan Kurcaci memakai garis tipis.
- Deskripsi menara memakai kata "musuh" (bukan "batu").

## [1.6.0] - 2026-12-24

### Diubah
- **Semua monster kini bergaya pixel art**: slime (tiga ukuran, makin besar makin berpiksel banyak), goblin bertelinga lancip dengan pentungan, manusia serigala bertaring (berubah merah saat mengamuk di bawah 50% HP), orc berhelm dengan taring, dan Ogre bos bertanduk dengan gada berduri.
- Bayangan di bawah kaki dan bilah HP menyesuaikan tinggi sprite; label BOS memakai huruf monospasi.
- Ukuran tabrak, kecepatan, HP, dan semua aturan permainan tidak diubah.

## [1.5.1] - 2026-12-24

### Diubah
- **Kapak Barbarian digambar ulang** agar tidak terlihat seperti palu: kapak bermata dua dengan bilah melengkung bertepi terang, kerah logam di gagang, dan mata tombak kecil di ujung.

## [1.5.0] - 2026-12-24

### Ditambahkan
- **Hero ke-2: Barbarian** (pilihan, bawaan mati). Tombol "Hero ke-2 Barbarian" di bawah pengaturan Suara/Efek/Kesulitan, hanya bisa diubah sebelum membangun, dan pilihannya tersimpan.
- Barbarian laki-laki bertubuh besar dan berotot (sprite piksel 16x20, sekitar 18% lebih tinggi dari hero pertama sesuai tinggi 2 m), berambut pendek, bersenjata kapak besar.
- **Serangan area**: setiap ayunan melukai semua monster dalam radius 40 px dari target (damage 24, jeda 1 detik, menembus 30% armor).
- **Skill Putaran Kapak**: berputar 0,7 detik dan melukai semua monster dalam radius 74 px dua kali (masing-masing 60% dari 75 damage), jeda 11 detik. Dipakai otomatis saat 3 monster atau lebih berada dalam jangkauan putar.
- Barbarian bergerak sendiri ke titik jalur yang ramai, naik level (maksimum 5) dari XP yang sama dengan hero pertama, dan ikut tersimpan di simpanan permainan.

### Tidak berubah
- Dengan tombol mati, permainan identik dengan 1.4.0. Otak Saraf, rekaman, dan penilaian hanya mengatur hero pertama; pembunuhan oleh Barbarian tidak dihitung sebagai milik hero.

## [1.4.0] - 2026-12-24

### Diubah
- **Hero bergaya pixel art**: sprite 12x16 piksel dengan rambut panjang yang bergoyang per piksel, gaun merah, korset biru, pita merah muda, dan langkah kaki bergantian saat bergerak. Bayangan di bawah kaki ditambahkan.
- Pedang digambar dari blok piksel (bilah, pelindung emas, gagang) dan tetap berputar saat menebas.
- **Tampilan menu dan tombol bergaya RPG piksel**: panel kayu cokelat tua dengan bingkai emas, tombol bertepi tebal yang tenggelam saat ditekan, huruf monospasi, dan angka HUD berwarna emas.
- Warna tema aplikasi disesuaikan (cokelat tua).

### Tidak berubah
- Aturan permainan, keseimbangan, simpanan, dan Otak Saraf tidak diubah.

## [1.3.1] - 2026-12-24

### Diubah
- **Hero kini perempuan berpedang**: rambut sepinggang yang bergoyang mengikuti gerak (dengan poni, jepit pita, dan helai samping), gaun merah dengan korset biru dan sabuk emas, serta wajah dengan bulu mata dan pipi merona.
- Pedang digambar utuh (bilah dengan alur, pelindung emas, gagang, dan ujung gagang) dan dipegang di tangan, bukan lagi balok di tengah badan.
- Serangan hero berupa **tebasan**: pedang mengayun bergantian kiri-kanan, gelombang tebasan berbentuk sabit melesat ke monster dan memercikkan percikan di titik kena.
- **Hentakan** kini berupa putaran pedang dua kali dengan tiga busur putih yang melebar, selain cincin kuning yang sudah ada.

### Pengujian
- 441 tes lulus (grup baru 20): tebasan dan putaran, pergantian sisi ayunan, simpanan lama tanpa kolom ayunan, serta kanvas ketat yang hanya mengizinkan API 2D yang sah, menolak argumen NaN/tak hingga, dan memeriksa save/restore seimbang di 11 keadaan hero x 5 waktu, 5 tahap animasi efek, dan 600 frame permainan.
- Dijalankan juga di Chromium headless sungguhan (bukan HP): tanpa galat konsol, 24 detik bermain di x3 dengan semua 7 menara, median 16,7 ms per frame di komputer.

## [1.3.0] - 2026-12-24

### Ditambahkan
- Tingkat kesulitan **Mudah / Normal / Sulit**. HP monster x0,8 / x1 / x1,25 dan kristal x0,75 / x1 / x1,5. Normal sama persis dengan perilaku sebelumnya. Pilihan tersimpan dan hanya bisa diubah sebelum membangun menara.
- **Pratinjau gelombang**: bagian bawah peta menunjukkan monster gelombang berikutnya (atau yang sedang berjalan), lengkap dengan tanda BOS.
- **Suara** sintetis (WebAudio, tanpa berkas audio): bangun, upgrade, kill, nyawa bocor, mulai gelombang, Hentakan, naik level hero, menang, dan kalah. Ada tombol Suara nyala/mati, dan bunyi baru aktif setelah sentuhan pertama sesuai aturan peramban.
- Tombol **Efek penuh / rendah** untuk membatasi jumlah efek di layar (HP lama atau kecepatan x3).
- Panel **Cara bermain** yang terbuka otomatis saat pertama kali main.
- **PWA**: `manifest.webmanifest`, `sw.js`, ikon 192 dan 512. Bisa dipasang ke layar utama dan dibuka offline setelah kunjungan pertama lewat HTTPS. Jalur jaringan diutamakan agar pembaruan game langsung terlihat.
- Nomor versi di bawah halaman dan di berkas cadangan.
- Pengaturan (suara, efek, kesulitan, status panel bantuan) disimpan di `pb_set_v1` dan divalidasi saat dimuat.

### Diubah
- Perhitungan kristal kini dikalikan pengali kesulitan (Normal tidak berubah).
- Jumlah efek dibatasi 160 (penuh) atau 14 (rendah) sebagai pengaman kinerja.

### Pengujian
- Total 427 tes otomatis lulus (grup baru 19: kesulitan, bot per kesulitan, pratinjau, suara dengan AudioContext tiruan, efek, pengaturan rusak, pendaftaran service worker, manifest, ikon, dan perilaku `sw.js`). Tes berjalan di Node dengan DOM tiruan, belum di HP sungguhan.

## [1.2.1] - 2026-12-24

### Ditambahkan
- Panel **Cadangan data**: ekspor dan impor JSON untuk kristal, peningkatan permanen, otak hero, dan rekaman. Impor menampilkan pratinjau dulu dan baru berlaku setelah tombol Terapkan impor.
- Berkas `rekaman-hero.json` dan model otak juga bisa diimpor (rekaman digabung, maksimum 6.000 sampel).
- Pembatasan impor 8 MB, validasi format, pembersihan nilai kristal dan tingkat peningkatan, dan pelewatan bagian rusak dengan peringatan.

### Diubah
- Pemuatan data kristal memakai fungsi pembersih yang sama dengan impor.

## [1.2.0]

### Ditambahkan
- **Otak Saraf** untuk hero: jaringan MLP 24 input, hidden 16/32/48, 10 aksi (diam, pindah ke 8 titik jalur, Hentakan). Model contoh `hero-saraf-v1.json`.
- Perekaman permainan manual dan pelatih di peramban, termasuk pelatihan **Otomatis** yang menguji beberapa kandidat di simulasi lalu membandingkannya dengan aturan bawaan dan hero diam.
- **Indikator kualitas rekaman** (skor 0-100 dari jumlah, Hentakan, konsistensi tujuan, keseimbangan, dan cakupan gelombang) beserta saran perbaikan.
- Ekspor rekaman dan ekspor otak.

## [1.1.0]

### Ditambahkan
- Tema monster: slime (besar, sedang, kecil), goblin, manusia serigala, orc, dan bos ogre yang pecah menjadi pasukan.
- **Hero** dengan level, XP, serangan otomatis, skill Hentakan, dan mode Otomatis / Manual / Otak.

### Diperbaiki
- Label menara.

### Diubah
- Format simpanan berubah, sehingga simpanan permainan lama ditolak. Kristal dan peningkatan permanen tetap aman.

## [1.0.0]

### Ditambahkan
- Permainan dasar: peta berjalur, 25 gelombang, 7 jenis menara (membangun, upgrade 3 tingkat, jual), kristal dan peningkatan permanen, simpanan otomatis, dan kecepatan x1/x2/x3.

## Batasan yang diketahui
- Tes otomatis belum menggantikan uji di HP sungguhan (Android 10, RAM 4 GB): kecepatan, sentuhan, suara, dan pemasangan PWA perlu dicoba langsung.
- PWA hanya aktif lewat HTTPS atau localhost. Dibuka langsung dari berkas lokal, game tetap jalan tanpa fitur pasang dan offline.
- Otak hasil latihan dari rekaman manual belum terbukti mengalahkan aturan bawaan hero; gunakan vonis simulasi sebelum mengandalkannya.
