# WB Dimsum — website statis

Dibangun dari ekspor Stitch `reference/desktop.html` (acuan desktop) dan `reference/mobile.html` (acuan mobile).
Kedua file referensi disimpan apa adanya dan tidak diubah.

> Status: **Tahap A–D selesai** (audit, fondasi, motion/3D, review dan perbaikan).

## Menjalankan

Tanpa build dan tanpa dependensi. Pilih salah satu:

```bash
# 1) buka langsung
open index.html            # atau klik dua kali index.html

# 2) server lokal (disarankan, mendekati kondisi produksi)
python3 -m http.server 8080
# lalu buka http://localhost:8080
```

## Struktur

```
index.html          halaman tunggal (semantik)
css/                tokens · base · layout · components · motion
js/                 cart.js (keranjang + pesan WhatsApp) · menu.js (filter + dialog) · app.js (umum)
                    steam.js (uap canvas) · tilt.js (tilt 3D kursor) · motion.js (GSAP/ScrollTrigger + cadangan)
vendor/             gsap.min.js, ScrollTrigger.min.js (3.15.1, cadangan lokal bila CDN gagal)
assets/img/         hero.webp/.jpg (diekstrak dari PNG base64 1,4 MB → 43 KB WebP)
assets/fonts/       Cormorant Garamond, Lato, Red Hat Mono (latin, lokal; lisensi OFL disertakan)
reference/          desktop.html, mobile.html (asli)
tools/              localize-images.py
```

## Foto menu (perlu tindakan)

Tujuh foto (siomay, hakau, lumpia, ekado, paket, craft, dapur) masih memakai URL `lh3.googleusercontent.com`
dari ekspor Stitch. URL itu milik Stitch dan bisa kedaluwarsa. Bila gagal dimuat, bingkai menampilkan
placeholder bernama, jadi tata letak tidak rusak.

Untuk memakai file lokal: unduh foto ke `assets/img/` dengan nama pada atribut `data-local` di `index.html`
(`signature_siomay_plate.jpg`, `menu_hakau_kristal.jpg`, `menu_lumpia_kulit_tahu.jpg`, `menu_ekado_puyuh.jpg`,
`menu_paket_keluarga.jpg`, `craft_macro.jpg`, `kitchen_steam.jpg`), lalu jalankan:

```bash
python3 tools/localize-images.py
```

## Catatan konten

- Alamat, nomor WhatsApp, dan akun sosial berasal dari data contoh di ekspor Stitch; ganti sebelum rilis.
- Pemesanan membuka WhatsApp (`wa.me`) dengan teks pesanan; tidak ada backend.
- Promo "s/d 31 Desember 2026" adalah teks statis.

## Motion dan 3D

- **Dependensi:** GSAP 3.15.1 + ScrollTrigger dari jsDelivr (dengan SRI). Bila CDN gagal, `js/motion.js` memuat
  salinan di `vendor/`. Bila itu pun gagal, situs memakai reveal IntersectionObserver. Konten tidak bergantung pada JS.
- **3D tanpa model:** tidak ada aset 3D di desain Stitch, jadi kedalaman dibuat dengan CSS `perspective`, lapisan
  (foto, uap, teks) yang bergerak berbeda mengikuti kursor, rotasi 3D saat foto masuk, dan tilt kartu.
  Ini kedalaman 2,5D dari foto datar, bukan model 3D. Three.js tidak dipakai.
- **Uap:** canvas 2D prosedural; berhenti saat hero di luar layar atau tab tersembunyi; 14 partikel di layar lebar,
  7 (30 fps) di layar kecil.
- **`prefers-reduced-motion: reduce`:** tanpa animasi scroll, uap, dan tilt; semua konten langsung terlihat.
  Perubahan preferensi saat halaman terbuka ikut diterapkan.
- Tidak ada pin dan tidak ada scroll-jacking; scroll tetap native.

## Keterbatasan yang diketahui

- Foto menu masih URL Stitch (lihat bagian Foto menu). Komposisi dengan foto aslinya belum diuji visual.
- Kontras batas tombol jumlah dan chip filter mengikuti desain Stitch (`outline-variant`, sekitar 1,6:1); label dan ikonnya
  sudah berkontras tinggi, tetapi garis tepinya tipis.
- Promo "s/d 31 Desember 2026", "HEMAT 15%", alamat, dan nomor WhatsApp adalah teks statis dari sumber.
- Pengujian dilakukan di Chromium (Playwright); Safari, Firefox, dan perangkat sentuh nyata belum diuji.
