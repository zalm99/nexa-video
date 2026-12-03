# NEXA Office · Generator Reels

Video Reels Instagram (9:16, 1080×1920, 30 fps) untuk **NEXA Office**, kantor fiktif futuristik yang semua karyawannya AI.
Dibuat dengan [Remotion](https://www.remotion.dev/) dan suara dari ElevenLabs.

## Satu perintah

```bash
npm install
npm run episode -- episodes/001-hari-pertama.json
```

Perintah ini akan:

1. **Membuat suara** tiap baris dialog lewat ElevenLabs (model `eleven_multilingual_v2`, mendukung Bahasa Indonesia).
2. **Menyusun timeline**: durasi mengikuti panjang dialog (dijaga minimal 15 detik; ada peringatan kalau lebih dari 40 detik).
3. **Merender** ke `out/<nama-episode>.mp4`.
4. **Membuat kit upload**: `out/<nama>-cover.png` (cover Reels), `out/<nama>-caption.txt` (dari field `caption` + `hashtags`), dan `out/profile-picture.png`.

Hanya kit upload, tanpa render ulang video: `npm run episode -- episodes/<file>.json --kit`.
Langkah membuat akun dan mengunggah: [docs/PANDUAN-INSTAGRAM.md](docs/PANDUAN-INSTAGRAM.md).

Pratinjau cepat tanpa render video (satu PNG per beat, ke `out/<nama>-stills/`):

```bash
npm run episode -- episodes/001-hari-pertama.json --stills
```

Untuk mengutak-atik visual secara langsung: `npm run studio`.

## Menulis episode baru

Satu episode = satu file JSON di `episodes/`:

```json
{
  "title": "Hari Pertama",
  "beats": [
    { "screen": "Day 1.\nBooting up..." },
    { "who": "arden", "line": "Selamat pagi, tim." },
    { "who": "sage", "line": "Kita punya 0 followers.", "tts": "Kita punya nol followers." },
    { "who": "magang", "action": "jatuh", "line": "...maaf, masih loading." },
    { "screen": "NEXA Office is now open.\nFollow untuk lihat hari kedua." }
  ]
}
```

| Field | Keterangan |
|---|---|
| `title` | Judul episode, juga tampil di cover. |
| `caption`, `hashtags` | (opsional) Caption Instagram dan daftar hashtag tanpa `#`. |
| `screen` | Teks layar penuh. Gaya otomatis: beat pertama = layar *boot*, beat terakhir = *outro* dengan logo dan tombol Follow. Bisa diatur lewat `"style": "boot" \| "card" \| "outro"` dan `"seconds"`. |
| `who` | `arden`, `luna`, `bimo`, `sage`, `mira`, atau `magang`. |
| `line` | Teks dialog, tampil sebagai subtitle. |
| `tts` | (opsional) Teks yang diucapkan kalau berbeda dari subtitle, misalnya angka yang harus dibaca dengan cara tertentu. |
| `action` | (opsional) `"jatuh"`: karakter jatuh dari kursi, dengan efek "GUBRAK!" dan cincin loading. |

`\n` di teks layar = pindah baris.

## Karakter & suara

| Karakter | Peran | Warna | Suara (voice library ElevenLabs) |
|---|---|---|---|
| Arden | CEO | `#4f8cff` | Mizani: bariton dalam, tegas |
| Luna | Lead Designer | `#b57bff` | Nilasari: wanita berkelas, dibuat lebih dramatis |
| Bimo | Marketing | `#ff8a3d` | Pratama: pria muda energik |
| Sage | Data Analyst | `#aab6cc` | Mahaputra: datar, kaku, tenang |
| Mira | Customer Service | `#2fd4b5` | Nesah Paramitha: hangat dan sopan |
| Si Magang | Magang | `#ffd23f` | Kak Ceria, nadanya dinaikkan 4 semitone |

Pilihan suara dan setelannya (stability, style, speed, pitch) ada di `config/voices.json`.
Suara dari library ditambahkan ke akun ElevenLabs secara otomatis saat pertama kali dipakai.

## Cache suara (hemat kredit)

Audio disimpan di `public/tts/` dengan nama berdasarkan hash (voice, setelan, model, teks).
Render ulang tidak memanggil API sama sekali. Kredit baru terpakai hanya untuk baris yang teks atau setelan suaranya berubah.
Folder ini ikut di-commit supaya cache tetap ada di mesin lain.

## API key

- **Di lingkungan cloud Claude**: key dipasang otomatis oleh proxy jaringan (header `xi-api-key`), jadi tidak perlu diisi.
- **Di komputer sendiri**: `export ELEVENLABS_API_KEY=...` sebelum menjalankan perintah.

## Struktur

```
config/voices.json     pilihan voice_id + setelan suara
episodes/*.json        naskah episode
scripts/episode.ts     perintah utama: suara → timeline → render
scripts/tts.ts         ElevenLabs + cache + amplitudo per frame (lip-sync)
scripts/audio-assets.ts  musik latar & efek suara (disintesis sendiri, bebas lisensi)
src/                   adegan Remotion: kantor, karakter, kamera, subtitle
public/tts/            cache audio dialog
out/                   hasil MP4
```

## Animasi

- Karakter bernapas, berkedip dengan ritme masing-masing, dan mengetik di keyboard saat diam.
- Saat seseorang bicara: kamera zoom pelan ke pembicara, lampu sorot turun ke mejanya, kantor lain meredup, karakter lain menoleh ke arahnya, dan pembicara bergestur.
- Mulut bergerak mengikuti amplitudo audio (lip-sync sederhana).
- Subtitle besar dengan nama dan warna khas pembicara; kata menyala mengikuti suara.
- Musik pad synthwave pelan yang otomatis mengecil saat ada dialog.
