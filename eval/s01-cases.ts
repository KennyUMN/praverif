import type { S01Input, S01Result } from "../src/lib/s01";

// Label dibuat tim. Minta orang yang paham koding klinis memeriksanya.
export const S01_CASES: (S01Input & { expected: S01Result["supported"] })[] = [
  { code: "J18.9", name: "Pneumonia", expected: "YES", source: "Demam tinggi dan sesak 4 hari. Ronki basah di paru kanan bawah. Rontgen toraks: infiltrat lobus kanan bawah. Diberi antibiotik." },
  { code: "E11.9", name: "Diabetes melitus tipe 2", expected: "YES", source: "Kontrol rutin diabetes tipe 2. HbA1c 8,4%. Metformin 500 mg dilanjutkan." },
  { code: "N39.0", name: "Infeksi saluran kemih", expected: "YES", source: "Nyeri berkemih dan anyang-anyangan. Urinalisis: leukosit 40/LPB, nitrit positif. Diberi antibiotik oral." },
  { code: "I10", name: "Hipertensi esensial", expected: "YES", source: "Riwayat hipertensi 5 tahun. Tekanan darah 162/98 mmHg. Amlodipin dinaikkan menjadi 10 mg." },
  { code: "J18.9", name: "Pneumonia", expected: "NO", source: "Batuk 5 hari, awalnya curiga pneumonia. Rontgen toraks: tidak tampak infiltrat. Diagnosis akhir bronkitis akut. Terapi simtomatik." },
  { code: "E11.9", name: "Diabetes melitus tipe 2", expected: "NO", source: "Kontrol hipertensi. Tidak ada riwayat diabetes. Gula darah puasa 88 mg/dL, HbA1c 5,2%." },
  { code: "K80.2", name: "Batu kandung empedu", expected: "NO", source: "Nyeri ulu hati setelah makan. USG abdomen: kandung empedu normal, tidak tampak batu. Diberi omeprazol." },
  { code: "N20.0", name: "Batu ginjal", expected: "NO", source: "Nyeri punggung bawah setelah mengangkat beban. USG ginjal: tidak tampak batu maupun hidronefrosis. Diberi analgesik." },
  { code: "J18.9", name: "Pneumonia", expected: "UNSURE", source: "Demam dan batuk 3 hari. Ronki halus di paru kiri. Curiga pneumonia, rontgen toraks belum dilakukan." },
  { code: "I10", name: "Hipertensi esensial", expected: "UNSURE", source: "Datang karena nyeri gigi. Tekanan darah 144/90 mmHg pada satu kali pengukuran saat kesakitan. Disarankan ukur ulang." },
];
