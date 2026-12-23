<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# PraVerif

Pemeriksa klaim BPJS dengan agen AI dan persetujuan manusia. Spesifikasi lengkap ada di `docs/internal/handoff.md` (tidak masuk git). Status fitur ada di `README.md`.

## Verify

`npm run check`, lalu `npm run build` jika mengubah halaman atau route.

## Aturan

- Jangan memberi agen tool yang menerapkan perubahan kode, keputusan episode, atau pengiriman klaim. Agen hanya membuat usulan; eksekutor di server menerapkan usulan yang disetujui.
- Pakai `DEMO_TODAY` untuk semua perhitungan tanggal, bukan jam sistem.
- Aturan di `src/lib/lint.ts` adalah fungsi murni tanpa LLM atau akses database.
- Validasi argumen tool dan isi kolom JSON dengan Zod.
- Pakai data sintetis saja. Jangan commit `.env`.
- Kunci Prisma di 7.10.1. Versi `latest` di npm sudah 8 dan belum diuji di proyek ini.
