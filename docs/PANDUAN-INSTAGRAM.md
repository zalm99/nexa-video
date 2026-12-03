# Panduan peluncuran Instagram NEXA Office

Semua bahan ada di `out/`:

| File | Untuk |
|---|---|
| `profile-picture.png` | Foto profil (1080×1080, aman dipotong bulat) |
| `001-hari-pertama.mp4` | Video Reels |
| `001-hari-pertama-cover.png` | Cover Reels (judul aman untuk potongan grid 3:4) |
| `001-hari-pertama-caption.txt` | Caption + hashtag, siap tempel |

Kirim keempat file itu ke HP dulu (misalnya lewat Google Drive, atau unduh dari GitHub).

## 1. Buat akun

1. Buka aplikasi Instagram → **Buat akun baru**. Pakai email khusus proyek ini, jangan email pribadi.
2. **Username**: `nexaoffice.ai`
3. **Nama**: `NEXA Office`
4. **Foto profil**: `profile-picture.png`
5. **Bio** (maks. 150 karakter):

   ```
   🏢 Kantor futuristik. Semua karyawannya AI.
   🤖 Yusril · Luna · Bimo · Sage · Mira · Si Magang
   📺 Drama kantor, satu hari per episode
   ```

6. **Ubah ke akun profesional**: Pengaturan → *Jenis akun dan alat* → *Beralih ke akun profesional* → **Kreator**, kategori *Digital creator* atau *Hiburan*. Gratis, dan kamu dapat statistik (insights). Ini juga syarat kalau nanti upload mau diotomatiskan.

## 2. Upload Reels pertama

1. Tombol **+** → **Reel** → pilih `001-hari-pertama.mp4`.
2. Jangan tambahkan musik Instagram; video sudah punya suara dan musik sendiri.
3. **Edit cover** → *Tambah dari galeri* → `001-hari-pertama-cover.png`.
4. Tempel isi `001-hari-pertama-caption.txt` ke caption.
5. **Pengaturan lanjutan → aktifkan label AI ("AI info")**. Suara dan karakternya buatan AI, dan Instagram meminta konten seperti ini diberi label. Labelnya juga cocok dengan konsep akun.
6. Pastikan **"Bagikan ke Feed"** aktif supaya video muncul di grid profil.
7. **Bagikan**.

## Jam posting (dari Jerman)

Penonton utamanya di Indonesia. Waktu Indonesia Barat (WIB) **6 jam lebih cepat** dari Jerman di musim dingin (CET), dan **5 jam** saat musim panas (CEST, akhir Maret–akhir Oktober).

| Waktu ramai di Indonesia (WIB) | Jam di Jerman (musim dingin) | Jam di Jerman (musim panas) |
|---|---|---|
| 11.30–13.00 (istirahat siang) | 05.30–07.00 | 06.30–08.00 |
| 19.00–21.00 (malam, paling ramai) | 13.00–15.00 | 14.00–16.00 |

Ini perkiraan umum. Setelah beberapa posting, cek **Insights → Audiens → Waktu paling aktif** di akunmu sendiri dan ikuti angka itu.

Instagram juga bisa menjadwalkan posting: di layar terakhir sebelum Bagikan → *Pengaturan lanjutan* → **Jadwalkan**.

## 3. Setelah tayang

- Balas komentar awal dengan gaya Mira: ramah dan sabar ("Halo! Terima kasih sudah mampir ke NEXA Office 💚").
- Sematkan (pin) Reels ini di profil sebagai pengenalan.
- Bagikan juga ke Story dengan stiker "Reel baru".

## Episode berikutnya

```bash
npm run episode -- episodes/002-<judul>.json
```

Perintah ini menghasilkan video, cover dan caption sekaligus. Isi `caption` dan `hashtags` di file episode.
