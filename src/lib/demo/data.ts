import { addDays, format, parseISO } from "date-fns";
import type { ClaimDoc, ClaimFile, Order, RuleId, RuleProfile } from "../lint";

export type SeedDoc = ClaimDoc & { content: string };
export interface SeedClaim extends Omit<ClaimFile, "documents"> {
  branchId: string;
  amount: number;
  verifierNote: string;
  resumeText: string;
  documents: SeedDoc[];
  status: "PENDING" | "RESUBMITTED";
  issue: RuleId | null; // masalah utama yang ditanam; null untuk klaim pendamping
}

const baseProfile: Omit<RuleProfile, "branchId"> = {
  disabled: [],
  fragmentationDays: 7,
  warnDays: 30,
  requiredDocs: ["SEP", "SBPK", "BILLING", "RESUME"],
  requiredResumeFields: ["anamnesis", "pemeriksaanFisik", "diagnosis", "terapi"],
};
export const BRANCHES: { id: string; name: string; profile: RuleProfile }[] = [
  { id: "cabang-a", name: "Cabang Simulasi A", profile: { ...baseProfile, branchId: "cabang-a" } },
  {
    id: "cabang-b",
    name: "Cabang Simulasi B",
    profile: { ...baseProfile, branchId: "cabang-b", requiredResumeFields: [...baseProfile.requiredResumeFields, "rencanaKontrol"] },
  },
];

interface Visit { anamnesis: string; pemeriksaanFisik: string; diagnosis: string; terapi: string }
const VISITS: Record<string, Visit> = {
  "J20.9": { anamnesis: "Batuk berdahak 5 hari, demam ringan.", pemeriksaanFisik: "Ronki kasar minimal, SpO2 98%.", diagnosis: "Bronkitis akut", terapi: "Simtomatik" },
  "J06.9": { anamnesis: "Pilek dan nyeri tenggorok 3 hari.", pemeriksaanFisik: "Faring hiperemis.", diagnosis: "ISPA", terapi: "Simtomatik" },
  I10: { anamnesis: "Kontrol tekanan darah, sesekali pusing.", pemeriksaanFisik: "Tekanan darah 156/94 mmHg.", diagnosis: "Hipertensi", terapi: "Amlodipin 5 mg" },
  "E11.9": { anamnesis: "Kontrol diabetes, sering haus.", pemeriksaanFisik: "Gula darah sewaktu 212 mg/dL.", diagnosis: "Diabetes melitus tipe 2", terapi: "Metformin 500 mg" },
  "M54.5": { anamnesis: "Nyeri punggung bawah 2 minggu.", pemeriksaanFisik: "Nyeri tekan paralumbal, tes Laseque negatif.", diagnosis: "Nyeri punggung bawah", terapi: "Analgesik dan fisioterapi" },
  K30: { anamnesis: "Nyeri ulu hati dan cepat kenyang.", pemeriksaanFisik: "Nyeri tekan epigastrium.", diagnosis: "Dispepsia", terapi: "Omeprazol 20 mg" },
  "N39.0": { anamnesis: "Nyeri saat berkemih 4 hari.", pemeriksaanFisik: "Nyeri tekan suprapubik.", diagnosis: "Infeksi saluran kemih", terapi: "Antibiotik oral" },
  "N20.0": { anamnesis: "Nyeri pinggang kanan hilang timbul.", pemeriksaanFisik: "Nyeri ketok kostovertebra kanan.", diagnosis: "Batu ginjal", terapi: "Analgesik, banyak minum" },
  "K80.2": { anamnesis: "Nyeri perut kanan atas setelah makan.", pemeriksaanFisik: "Tanda Murphy negatif.", diagnosis: "Batu kandung empedu", terapi: "Rujuk bedah" },
  "H25.9": { anamnesis: "Pandangan kabur bertahap.", pemeriksaanFisik: "Lensa keruh kedua mata.", diagnosis: "Katarak senilis", terapi: "Rencana operasi" },
  "K35.8": { anamnesis: "Nyeri perut kanan bawah sejak pagi.", pemeriksaanFisik: "Nyeri tekan titik McBurney.", diagnosis: "Apendisitis akut", terapi: "Apendektomi" },
};

type Overrides = Partial<Omit<SeedClaim, "id" | "patientId" | "documents" | "resume">> & {
  fields?: Record<string, string>;
  signedBy?: string | null;
  results?: Record<string, string>; // orderId -> isi hasil yang sudah terlampir
};

const code = (prefix: string, n: number, width: number) => `${prefix}-${String(n).padStart(width, "0")}`;

function claim(n: number, patient: number, date: string, primary: string, issue: RuleId | null, note: string, o: Overrides = {}): SeedClaim {
  const { fields: extra, signedBy = "dr. Simulasi A", results = {}, ...rest } = o;
  const branchId = rest.branchId ?? "cabang-a";
  const control: Record<string, string> = branchId === "cabang-b" ? { rencanaKontrol: "Kontrol 1 bulan" } : {};
  const fields: Record<string, string> = { ...VISITS[primary], ...control, ...extra };
  const resumeText = Object.values(fields).filter(Boolean).join(" ");
  const base: SeedDoc[] = [
    { type: "SEP", content: "SEP sintetis" },
    { type: "SBPK", content: "SBPK sintetis" },
    { type: "BILLING", content: "Billing sintetis" },
    { type: "RESUME", content: resumeText },
  ];
  return {
    id: code("K", n, 4), patientId: code("P", patient, 2), branchId,
    careType: "RAWAT_JALAN", serviceStart: date, serviceEnd: date,
    primaryCode: primary, secondaryCodes: [], isPreOpConsult: false,
    orders: [], episodeDecision: null, status: "PENDING",
    amount: 185_000 + ((n * 7_300) % 120_000),
    ...rest,
    verifierNote: note, issue, resumeText,
    resume: { fields, signedBy },
    documents: [...base, ...Object.entries(results).map(([orderId, content]): SeedDoc => ({ type: "PENUNJANG", orderId, content }))],
  };
}

const order = (id: string, kind: Order["kind"], indication: string): Order => ({ id, kind, indication });
const FRAG = "Kunjungan berulang dalam 7 hari, mohon klarifikasi episode.";
const MISSING = "Hasil penunjang belum terlampir.";
const UNSUPPORTED = "Diagnosis sekunder belum didukung rekam medis.";

const sameDayAdmission = [
  { n: 1, date: "2026-09-08" }, { n: 2, date: "2026-10-05" }, { n: 3, date: "2026-11-02" },
].flatMap(({ n, date }) => [
  claim(n, n + 10, date, "K35.8", "R04", "Rawat jalan dan rawat inap di hari yang sama."),
  claim(n + 40, n + 10, date, "K35.8", null, "", {
    careType: "RAWAT_INAP", status: "RESUBMITTED", amount: 5_400_000 + n * 100_000,
    serviceEnd: format(addDays(parseISO(date), 3), "yyyy-MM-dd"),
  }),
]);

// K-0004 sampai K-0015: enam pasang kunjungan berjarak 2 sampai 7 hari.
const fragmentedPairs = [
  { primary: "I10", date: "2026-08-12" }, { primary: "E11.9", date: "2026-08-24" },
  { primary: "M54.5", date: "2026-09-07" }, { primary: "K30", date: "2026-09-21" },
  { primary: "J06.9", date: "2026-10-12" }, { primary: "N39.0", date: "2026-11-09" },
].flatMap(({ primary, date }, i) => [
  claim(4 + i * 2, 3 + i, date, primary, "R03", FRAG),
  claim(5 + i * 2, 3 + i, format(addDays(parseISO(date), 2 + i), "yyyy-MM-dd"), primary, "R03", FRAG),
]);

export const SEED_CLAIMS: SeedClaim[] = [
  ...sameDayAdmission,
  ...fragmentedPairs,
  claim(16, 9, "2026-07-16", "J20.9", "R03", FRAG),
  claim(17, 9, "2026-07-21", "J20.9", "R03", FRAG, {
    secondaryCodes: ["J18.9"],
    fields: { anamnesis: "Batuk 5 hari, demam. Curiga pneumonia, dilakukan rontgen toraks." },
    orders: [order("RAD-881", "RONTGEN", "curiga pneumonia")],
  }),
  claim(18, 28, "2026-07-09", "E11.9", "R06", MISSING, { orders: [order("LAB-018", "LAB", "evaluasi kontrol gula")] }),
  claim(19, 29, "2026-07-14", "N39.0", "R06", MISSING, { orders: [order("LAB-019", "LAB", "curiga infeksi saluran kemih")] }),
  claim(20, 30, "2026-09-02", "M54.5", "R06", MISSING, { orders: [order("RAD-020", "RONTGEN", "nyeri menetap 2 minggu")] }),
  claim(21, 31, "2026-09-15", "I10", "R06", MISSING, { orders: [order("EKG-021", "EKG", "hipertensi dengan pusing")] }),
  claim(22, 32, "2026-10-01", "E11.9", "R06", MISSING, { orders: [order("LAB-022", "LAB", "evaluasi kontrol gula")] }),
  claim(23, 33, "2026-10-20", "I10", "R06", MISSING, { orders: [order("LAB-023", "LAB", "evaluasi fungsi ginjal")] }),
  claim(24, 34, "2026-07-28", "E11.9", "R06", MISSING, { orders: [order("LAB-024", "LAB", "evaluasi kontrol gula")] }),
  ...[25, 26, 27].map((n) =>
    claim(n, n + 10, `2026-11-${n - 10}`, "H25.9", "R11", "Konsul toleransi operasi tanpa hasil lab atau EKG.", {
      isPreOpConsult: true,
      orders: n === 25 ? [order("LAB-025", "LAB", "persiapan operasi katarak")] : [],
    })),
  claim(28, 38, "2026-07-24", "I10", "S01", UNSUPPORTED, { secondaryCodes: ["E11.9"], fields: { anamnesis: "Kontrol tekanan darah. Gula darah puasa 88 mg/dL, tidak ada riwayat diabetes." } }),
  claim(29, 39, "2026-09-10", "J06.9", "S01", UNSUPPORTED, {
    secondaryCodes: ["J18.9"], orders: [order("RAD-029", "RONTGEN", "demam 3 hari")], results: { "RAD-029": "Rontgen toraks: paru dalam batas normal." },
  }),
  claim(30, 40, "2026-10-08", "M54.5", "S01", UNSUPPORTED, {
    branchId: "cabang-b", secondaryCodes: ["N20.0"], orders: [order("USG-030", "USG", "singkirkan batu ginjal")], results: { "USG-030": "USG ginjal: tidak tampak batu maupun hidronefrosis." },
  }),
  claim(31, 41, "2026-11-04", "K30", "S01", UNSUPPORTED, {
    branchId: "cabang-b", secondaryCodes: ["K80.2"], orders: [order("USG-031", "USG", "nyeri ulu hati berulang")], results: { "USG-031": "USG abdomen: kandung empedu normal, tidak tampak batu." },
  }),
  claim(32, 42, "2026-09-18", "J20.9", "R09", "Kode sekunder tidak valid.", { secondaryCodes: ["J18.99"] }),
  claim(33, 43, "2026-10-26", "I10", "R09", "Kode sekunder tidak valid.", { secondaryCodes: ["E11.X"] }),
  claim(34, 44, "2026-08-03", "K30", "R07", "Resume medis belum lengkap.", { fields: { pemeriksaanFisik: "" } }),
  claim(35, 45, "2026-10-14", "N39.0", "R07", "Resume medis belum lengkap.", { fields: { terapi: "" } }),
  claim(36, 46, "2026-11-11", "J06.9", "R08", "Resume belum ditandatangani DPJP.", { signedBy: null }),
  claim(37, 47, "2026-11-23", "I10", "R08", "Resume belum ditandatangani DPJP.", { signedBy: null }),
  ...[{ n: 38, date: "2026-06-30" }, { n: 39, date: "2026-09-29" }, { n: 40, date: "2026-11-30" }].map(({ n, date }) =>
    claim(n, n + 10, date, "K80.2", "R10", "Indikasi USG belum tercatat.", {
      branchId: "cabang-b", orders: [order(`USG-0${n}`, "USG", "")], results: { [`USG-0${n}`]: "USG abdomen: tampak batu kandung empedu 8 mm." },
    })),
];
