# PraVerif

Pemeriksa berkas klaim BPJS sebelum rumah sakit mengajukannya ulang. Mesin aturan menunjukkan kolom yang bermasalah, agen AI membereskan yang bisa dibereskan, dan petugas casemix menyetujui setiap perubahan sensitif. Dibuat untuk Tech League GDGoC IPB 2026/27.

Semua data di repo ini sintetis.

## Fitur

- [x] Mesin aturan R01–R11 (`src/lib/lint.ts`)
- [x] 40 klaim contoh dan LIS tiruan (`src/lib/demo`, `src/lib/mock`)
- [x] Antrean berdasarkan sisa hari (`/`)
- [x] Putaran agen dan adapter Gemini, diuji dengan LLM tiruan (`src/lib/agent.ts`)
- [ ] Uji asumsi S01 dengan Gemini (`npm run spike:s01`)
- [ ] Detail klaim dan impor Excel/CSV
- [ ] Tool agen dan halaman jejak agen
- [ ] Persetujuan manusia, eksekutor, dan log audit
- [ ] BPJS tiruan dan pengajuan ulang
- [ ] Editor aturan per cabang

## Stack

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Prisma 7, PostgreSQL, Gemini API, Vitest.

## Prasyarat

Node.js 22.13 atau lebih baru. Database lokal tidak membutuhkan Docker atau instalasi Postgres.

## Menjalankan

```bash
npm install
cp .env.example .env
npm run db:start
npm run db:migrate
npm run db:seed
npm run dev
```

Buka http://localhost:3000. Jika `db:start` mencetak port selain 51214, sesuaikan `DATABASE_URL`.

## Variabel environment

| Nama | Kegunaan |
|---|---|
| `DATABASE_URL` | Koneksi PostgreSQL |
| `GEMINI_API_KEY` | Kunci Gemini API; antrean dan aturan tetap berjalan tanpa ini |
| `GEMINI_MODEL` | Bawaan `gemini-helium` |
| `SESSION_SECRET` | Penanda tangan cookie sesi demo |
| `DEMO_TODAY` | Tanggal simulasi, `YYYY-MM-DD` |

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run check` | Typecheck, lint, dan tes |
| `npm run db:seed` | Mengembalikan data contoh; menghapus semua data di database |
| `npm run db:stop` | Menghentikan database lokal |
| `npm run spike:s01` | Menguji 10 kasus diagnosis ke Gemini, masing-masing tiga kali |

## Akun demo

Belum tersedia. Seed sudah membuat pengguna `staf` dan `kepala`, tetapi halaman masuk belum dibangun.

## Lisensi

MIT
