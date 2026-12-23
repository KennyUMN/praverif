export type LisResult =
  | { status: "OK"; patientId: string; content: string }
  | { status: "NOT_READY" }
  | { status: "ERROR"; message: string };

const RESULTS: Readonly<Record<string, { patientId: string; content: string }>> = {
  "RAD-881": { patientId: "P-09", content: "Rontgen toraks: tidak tampak infiltrat. Corakan bronkovaskular meningkat." },
  "LAB-018": { patientId: "P-28", content: "HbA1c 8,1%. Gula darah puasa 164 mg/dL." },
  "LAB-019": { patientId: "P-29", content: "Urinalisis: leukosit 25-30/LPB, nitrit positif." },
  "RAD-020": { patientId: "P-30", content: "Rontgen lumbosakral: tidak tampak fraktur atau listesis." },
  "EKG-021": { patientId: "P-31", content: "EKG: irama sinus, 78 kali/menit, tidak ada tanda iskemia." },
  "LAB-023": { patientId: "P-33", content: "Kreatinin 0,9 mg/dL. Ureum 28 mg/dL." },
  "LAB-024": { patientId: "P-34", content: "HbA1c 7,4%. Gula darah puasa 139 mg/dL." },
  "LAB-025": { patientId: "P-35", content: "Hb 13,2 g/dL. Trombosit 260.000/uL. PT dan APTT normal." },
};
const FAILS_FIRST = new Set(["LAB-023"]);

// LAB-022 sengaja tidak punya hasil. LAB-023 gagal pada percobaan pertama.
export function fetchLisResult(orderId: string, attempt: number): LisResult {
  if (attempt === 1 && FAILS_FIRST.has(orderId)) return { status: "ERROR", message: "LIS tidak merespons" };
  const found = RESULTS[orderId];
  return found ? { status: "OK", ...found } : { status: "NOT_READY" };
}
