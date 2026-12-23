import "dotenv/config";
import { checkCodeSupport } from "../src/lib/s01";
import { S01_CASES } from "./s01-cases";

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-helium";
  if (!apiKey) {
    console.error("GEMINI_API_KEY belum diisi di .env.");
    process.exitCode = 1;
    return;
  }

  const RUNS = 3;
  let passed = 0;
  let errors = 0;
  for (const [i, c] of S01_CASES.entries()) {
    const started = Date.now();
    const answers: string[] = [];
    for (let r = 0; r < RUNS; r++) {
      try {
        answers.push((await checkCodeSupport(c, apiKey, model)).supported);
      } catch (e) {
        errors++;
        answers.push(`GALAT(${e instanceof Error ? e.message.slice(0, 80) : "tidak dikenal"})`);
      }
    }
    const ok = answers.every((a) => a === c.expected);
    if (ok) passed++;
    console.log(`${ok ? "LOLOS" : "GAGAL"} #${i + 1} ${c.code} harapan=${c.expected} jawaban=${answers.join(",")} ${Date.now() - started}ms`);
  }
  if (errors > 0) {
    console.error(`\nTidak konklusif: ${errors} panggilan gagal. Periksa kunci atau batas pemakaian, lalu ulangi.`);
    process.exitCode = 1;
    return;
  }
  console.log(`\n${model}: ${passed}/${S01_CASES.length} benar dan konsisten di ${RUNS} percobaan. Ambang: 8.`);
  console.log(passed >= 8 ? "S01 boleh membuat usulan perubahan kode." : "S01 hanya menampilkan 'perlu ditinjau'.");
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
