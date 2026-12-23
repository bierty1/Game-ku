# Penjaga Gerbang

Game tower defense berbasis satu halaman HTML untuk Android dan peramban. Bangun menara di sepanjang jalur, bertahan 25 gelombang monster, dan dampingi hero perempuan berpedang yang menebas monster dengan aturan bawaan, kendali manual, atau **Otak Saraf** hasil latihan sendiri.

Versi saat ini: **1.3.1**. Riwayat perubahan ada di [CHANGELOG.md](CHANGELOG.md).

## Fitur

- 25 gelombang, 7 jenis menara (busur, meriam, senapan mesin, sniper, roket, api, tesla) dengan upgrade 3 tingkat dan jual.
- Monster: slime (besar, sedang, kecil), goblin, manusia serigala, orc, dan bos ogre yang pecah menjadi pasukan.
- Hero dengan level, XP, tebasan pedang, dan skill Hentakan (putaran pedang area).
- Kristal dari tiap permainan untuk **peningkatan permanen**.
- Tingkat kesulitan Mudah / Normal / Sulit, pratinjau gelombang berikutnya, dan simpanan otomatis.
- Suara sintetis (WebAudio) dengan tombol bisu, serta mode efek rendah untuk HP lama.
- **Otak Saraf**: jaringan MLP 24 input, hidden 16/32/48, 10 aksi. Rekam permainan manual lalu latih di peramban, termasuk mode Otomatis yang menguji beberapa kandidat di simulasi. Ada indikator kualitas rekaman beserta saran perbaikan.
- **Cadangan data**: ekspor dan impor JSON untuk kristal, peningkatan, otak, dan rekaman.
- PWA: bisa dipasang ke layar utama dan dibuka offline (butuh HTTPS).

## Cara bermain

1. Ketuk petak kosong untuk membangun menara. Ketuk menara untuk upgrade atau jual.
2. Tekan **Mulai gelombang**. Teks di bawah peta menunjukkan monster yang akan datang.
3. Monster yang lolos mengurangi nyawa. Jika nyawa habis, basis jebol.
4. Hero menyerang otomatis. **Hentakan** memberi damage area.
5. Pilih kesulitan sebelum membangun menara pertama.

## Menjalankan

**Langsung:** buka `index.html` di peramban. Fitur PWA dan offline hanya aktif lewat HTTPS atau `localhost`.

**Lokal dengan server:**

```
python3 -m http.server 8000
```

Lalu buka `http://localhost:8000`.

**GitHub Pages:** unggah semua berkas ke repositori publik, buka Settings, lalu Pages, dan pilih cabang utama sebagai sumber.

## Struktur berkas

| Berkas | Fungsi |
|---|---|
| `index.html` | Seluruh game (HTML, CSS, JavaScript dalam satu berkas) |
| `sw.js`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png` | PWA |
| `hero-saraf-v1.json` | Model Otak Saraf contoh (juga dipakai tes) |
| `uji-pg.js` | Tes otomatis |
| `CHANGELOG.md` | Riwayat versi |

## Pengujian

Tes berjalan di Node tanpa dependensi tambahan. Taruh `hero-saraf-v1.json` di folder yang sama dengan HTML, lalu jalankan:

```
node uji-pg.js index.html
```

Saat ini 441 tes lulus. Tes memakai DOM dan kanvas tiruan, jadi belum menggantikan uji di HP sungguhan.

## Data dan privasi

Semua data (simpanan, kristal, rekaman, otak, pengaturan) disimpan di `localStorage` peramban Anda dan tidak dikirim ke mana pun. Menghapus data situs menghapus kemajuan Anda, jadi gunakan **Ekspor cadangan** secara berkala.

## Lisensi

Belum ditentukan. Tanpa berkas `LICENSE`, hak cipta berlaku penuh dan pihak lain tidak berhak menyalin atau memodifikasi kode ini.
