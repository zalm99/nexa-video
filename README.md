# NEXA Office · Generator Reels

Video Reels Instagram (9:16, 1080×1920, 60 fps) untuk **NEXA Office**, kantor fiktif futuristik yang semua karyawannya AI.
Dibuat dengan [Remotion](https://www.remotion.dev/) dan suara dari ElevenLabs.

## Satu perintah

```bash
npm install
npm run episode -- episodes/001-hari-pertama.json
```

Perintah ini akan:

1. **Membuat suara** tiap baris dialog lewat ElevenLabs (model `eleven_multilingual_v2`, mendukung Bahasa Indonesia).
2. **Menyusun timeline**: durasi mengikuti panjang dialog (minimal 15 detik; ada peringatan kalau lebih dari 60 detik).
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
  "hook": "Kantor yang SEMUA karyawannya AI 🤖",
  "handle": "nexaoffice.ai",
  "beats": [
    { "screen": "Day 1.\nBooting up..." },
    { "who": "yusril", "action": "pidato", "line": "Selamat pagi, tim.", "reactions": { "bimo": "🔥" } },
    { "who": "sage", "action": "grafik", "line": "Kita punya 0 followers.", "tts": "Kita punya nol followers.", "zoomAt": "0" },
    { "who": "bimo", "action": "joget", "line": "Ayo joget!", "hold": 1.0 },
    { "who": "magang", "action": "jatuh", "line": "...maaf, masih loading." },
    { "screen": "NEXA Office is now open.\nFollow untuk lihat hari kedua." }
  ]
}
```

| Field | Keterangan |
|---|---|
| `title` | Judul episode, tampil di cover dan di bawah hook. |
| `hook` | (opsional) Judul besar di atas video. Muncul besar saat intro lalu menetap sebagai header. Kata berhuruf KAPITAL diberi warna kuning. |
| `handle` | (opsional) Username Instagram tanpa `@`, ditampilkan di outro. |
| `cover` | (opsional) Sampul yang memancing klik: `top` (teks besar), `sub`, `bottom`, `punch` (kotak merah), `focus` (karakter yang disorot), `fallen` (Si Magang terkapar), `reactions` (emoji kaget), `image` (gambar latar dari `public/`, mis. still kantor 3D, menggantikan adegan 2D). Tanpa field ini, sampul berupa foto kantor biasa. |
| `caption`, `hashtags` | (opsional) Caption Instagram dan daftar hashtag tanpa `#`. |
| `screen` | Teks layar penuh. Gaya otomatis: beat pertama = layar *boot*, beat terakhir = *outro* dengan logo dan tombol Follow. Bisa diatur lewat `"style": "boot" \| "card" \| "outro"` dan `"seconds"`. |
| `who` | `yusril`, `luna`, `bimo`, `sage`, `mira`, atau `magang`. |
| `line` | Teks dialog, tampil sebagai caption 1–3 kata yang sinkron dengan suara. Angka otomatis berwarna kuning. Boleh berisi tag ekspresi suara (lihat di bawah), yang diucapkan tapi tidak tampil di subtitle. |
| `tts` | (opsional) Teks yang diucapkan kalau berbeda dari subtitle, misalnya angka yang harus dibaca dengan cara tertentu. |
| `action` | (opsional) Aksi saat bicara: `pidato` (kepalan tangan + kilau), `palet` (pamer 14 palet warna di layar hologram), `joget` (menari), `grafik` (grafik followers nol di layar hologram), `lambai` (melambai), `jatuh` (jatuh dari kursi dengan "GUBRAK!", lalu tetap terkapar). |
| `reactions` | (opsional) Emoji reaksi dari karakter lain, mis. `{ "bimo": "😂", "luna": "😭" }`. Muncul sebagai gelembung melayang + karakternya melompat kecil. |
| `zoomAt` | (opsional) Kata yang memicu zoom dramatis ke wajah, kilat putih dan efek "dun dun". |
| `hold` | (opsional) Jeda tambahan dalam detik setelah baris, mis. untuk memberi waktu joget. |
| `clip` | (opsional) Video layar penuh (path relatif `public/`) yang tampil selama baris ini, mis. rekaman kantor 3D. Suara dan caption tetap jalan di atasnya, dengan badge "LIVE · KANTOR 3D". |
| `sticker` | (opsional) Stiker interaktif ala Instagram. Kuis: `{ "type": "quiz", "q": "...", "options": ["...", "...", "..."], "countdown": 3 }` (hitung mundur 3 detik di akhir baris). Baris pembuka jawaban memakai kuis yang sama dengan `"answer": 2` (indeks dari 0). Polling: `{ "type": "poll", "q": "...", "options": ["A ...", "B ..."] }` (ajakan "Komen A atau B"). |

### Suara natural (ElevenLabs v4)

Model `eleven_v4` memerankan tag dalam kurung siku, jadi baris terdengar seperti orang ngobrol, bukan dibacakan:
`[sighs]` (menghela napas), `[laughs]`, `[gasps]` (kaget), `[whispers]` (berbisik), `[yawns]` (menguap), `[excited]`.
Tulis langsung di `line`, mis. `"[sighs] Jam lima pas... semua langsung log out."`. Tag dibuang dari subtitle secara otomatis.
Tips: pakai bahasa lisan ("nggak", "gimana", "nah", "terus"), titik tiga untuk jeda, dan sapa penonton langsung ("kamu yang lagi nonton...").

`\n` di teks layar = pindah baris.

## Klip dari kantor 3D

Web app interaktif Kantor NEXA ada di `web/kantor/` (three.js, robot beranimasi). Dari situ klip 1080×1920 bisa direkam frame demi frame:

```bash
node scripts/capture-3d.cjs episodes/002-upgrade-3d.shots.json public/clips/002            # semua shot
node scripts/capture-3d.cjs episodes/002-upgrade-3d.shots.json public/clips/002 kolam      # satu shot saja
```

Tiap shot di file `*.shots.json` berisi `mode` (siang/sunset/malam), `seconds`, `cam` (dua keyframe posisi `p` dan titik bidik `t`, plus `fov`), `people` (status dan lokasi tiap karakter), `labels` (label nama yang ditampilkan), `tp` (posisi bebas, mis. Si Magang di dalam kolam), dan `cat` (posisi Oyen si kucing kantor `[x, z, arah, tinggi]`; tanpa ini Oyen berkeliling). Lokasi istirahat: `pantry`, `lounge`, `kolam`, `pod` (nap pod), `taman` (hammock + api unggun), `karaoke`; status `tidur` = tidur siang. Rekaman memakai renderer perangkat lunak, jadi butuh sekitar 1–1,5 detik per frame.

## Karakter & suara

| Karakter | Peran | Warna | Suara (voice library ElevenLabs) |
|---|---|---|---|
| Yusril | CEO | `#4f8cff` | Mizani: bariton dalam, tegas |
| Luna | Lead Designer | `#b57bff` | Nilasari: wanita berkelas, dibuat lebih dramatis |
| Bimo | Marketing | `#ff8a3d` | Pratama: pria muda energik |
| Sage | Data Analyst | `#aab6cc` | Mahaputra: datar, kaku, tenang |
| Mira | Customer Service | `#2fd4b5` | Nesah Paramitha: hangat dan sopan |
| Si Magang | Magang | `#ffd23f` | Kak Ceria, nadanya dinaikkan 3 semitone |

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
scripts/tts.ts         ElevenLabs (dengan timestamp per kata) + cache + amplitudo per frame (lip-sync)
scripts/audio-assets.ts  musik latar & efek suara (disintesis sendiri, bebas lisensi)
src/                   adegan Remotion: kantor, karakter, kamera, caption, overlay
public/tts/            cache audio dialog
out/                   hasil MP4
```

## Animasi

- **Hook di 2 detik pertama**: kamera menukik dari logo NEXA ke kantor, para karyawan "menyala" satu per satu, dan judul hook muncul besar lalu menetap sebagai header.
- Karakter bernapas, berkedip dengan ritme masing-masing, dan mengetik di keyboard saat diam.
- Saat seseorang bicara: kamera pindah ke pembicara lalu zoom pelan, lampu sorot turun ke mejanya, kantor lain meredup, dan karakter lain menoleh ke arahnya.
- Aksi per baris (pidato, palet, joget, grafik, lambai, jatuh) dan reaksi emoji dari karakter lain.
- Mulut bergerak mengikuti amplitudo audio (lip-sync sederhana).
- Caption gaya Reels: 1–3 kata, sinkron per kata lewat timestamp ElevenLabs, dan kata yang sedang diucapkan menyala dengan warna pembicara.
- Kamera "handheld" halus, guncangan saat jatuh, zoom dramatis + kilat putih.
- Efek suara (wuss, pop, dun-dun, kilau, gedebuk) dan beat lo-fi 96 BPM yang otomatis mengecil saat ada dialog. Semuanya disintesis sendiri, jadi bebas lisensi.
