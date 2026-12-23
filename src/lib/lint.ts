import { addMonths, differenceInCalendarDays, parseISO } from "date-fns";

export type Severity = "BLOCK" | "WARN";
export type RuleId =
  | "R01" | "R02" | "R03" | "R04" | "R05" | "R06"
  | "R07" | "R08" | "R09" | "R10" | "R11" | "S01";

export interface Order { id: string; kind: "LAB" | "RONTGEN" | "USG" | "EKG" | "PA"; indication: string }
export interface ClaimDoc { type: "SEP" | "SBPK" | "BILLING" | "RESUME" | "PENUNJANG"; orderId?: string }
export interface ClaimFile {
  id: string;
  patientId: string;
  careType: "RAWAT_JALAN" | "RAWAT_INAP";
  serviceStart: string; // YYYY-MM-DD
  serviceEnd: string;
  primaryCode: string;
  secondaryCodes: string[];
  isPreOpConsult: boolean;
  resume: { fields: Record<string, string>; signedBy: string | null };
  orders: Order[];
  documents: ClaimDoc[];
  episodeDecision: "MERGED" | "JUSTIFIED" | null;
}
export interface RuleProfile {
  branchId: string;
  disabled: RuleId[];
  fragmentationDays: number;
  warnDays: number;
  requiredDocs: ClaimDoc["type"][];
  requiredResumeFields: string[];
}
export interface Finding { rule: RuleId; severity: Severity; field: string; message: string; fix: string }
export interface LintContext {
  today: string;
  profile: RuleProfile;
  otherClaims: ClaimFile[]; // klaim lain milik pasien yang sama
  icdCodes: ReadonlySet<string>;
}

type Rule = (c: ClaimFile, ctx: LintContext) => Finding[];
const when = (bad: boolean, f: Finding): Finding[] => (bad ? [f] : []);

export const deadlineOf = (c: Pick<ClaimFile, "serviceEnd">): Date => addMonths(parseISO(c.serviceEnd), 6);
export const daysLeft = (c: Pick<ClaimFile, "serviceEnd">, today: string): number =>
  differenceInCalendarDays(deadlineOf(c), parseISO(today));

const hasResult = (c: ClaimFile, o: Order): boolean =>
  c.documents.some((d) => d.type === "PENUNJANG" && d.orderId === o.id);

const expired: Rule = (c, { today }) =>
  when(daysLeft(c, today) < 0, {
    rule: "R01", severity: "BLOCK", field: "serviceEnd",
    message: "Batas 6 bulan sejak pelayanan selesai sudah lewat.", fix: "Keluarkan dari batch dan laporkan ke kepala casemix.",
  });

const nearDeadline: Rule = (c, { today, profile }) => {
  const left = daysLeft(c, today);
  return when(left >= 0 && left <= profile.warnDays, {
    rule: "R02", severity: "WARN", field: "serviceEnd",
    message: `Sisa ${left} hari sebelum batas 6 bulan.`, fix: "Dahulukan klaim ini.",
  });
};

const fragmentation: Rule = (c, { profile, otherClaims }) => {
  if (c.careType !== "RAWAT_JALAN" || c.episodeDecision) return [];
  return otherClaims
    .filter((o) => o.id !== c.id && o.patientId === c.patientId && o.careType === "RAWAT_JALAN" && o.primaryCode === c.primaryCode)
    .map((o) => ({ o, gap: Math.abs(differenceInCalendarDays(parseISO(c.serviceStart), parseISO(o.serviceStart))) }))
    .filter(({ gap }) => gap <= profile.fragmentationDays)
    .map(({ o, gap }) => ({
      rule: "R03", severity: "BLOCK", field: "episode",
      message: `Kunjungan berjarak ${gap} hari dari ${o.id} dengan diagnosis utama sama (${c.primaryCode}).`,
      fix: "Petugas memilih: gabung episode, atau lampirkan alasan klinis.",
    }));
};

const outpatientToInpatient: Rule = (c, { otherClaims }) => {
  if (c.careType !== "RAWAT_JALAN" || c.episodeDecision) return [];
  return otherClaims
    .filter((o) => o.patientId === c.patientId && o.careType === "RAWAT_INAP" && o.serviceStart === c.serviceStart)
    .map((o) => ({
      rule: "R04", severity: "BLOCK", field: "episode",
      message: `Pasien masuk rawat inap di hari yang sama (${o.id}); berisiko klaim ganda.`, fix: "Petugas mengklarifikasi episode.",
    }));
};

const requiredDocs: Rule = (c, { profile }) =>
  profile.requiredDocs
    .filter((t) => !c.documents.some((d) => d.type === t))
    .map((t) => ({ rule: "R05", severity: "BLOCK", field: `documents.${t}`, message: `Dokumen ${t} tidak ada.`, fix: `Unggah ${t}.` }));

const resultsAttached: Rule = (c) =>
  c.orders.filter((o) => !hasResult(c, o)).map((o) => ({
    rule: "R06", severity: "BLOCK", field: `orders.${o.id}`,
    message: `Hasil ${o.kind} (${o.id}) diminta dokter tetapi belum terlampir.`, fix: "Ambil hasil dari LIS/RIS.",
  }));

const resumeFields: Rule = (c, { profile }) =>
  profile.requiredResumeFields.filter((f) => !c.resume.fields[f]?.trim()).map((f) => ({
    rule: "R07", severity: "BLOCK", field: `resume.${f}`, message: `Kolom resume "${f}" kosong.`, fix: "Minta DPJP melengkapi.",
  }));

const resumeSigned: Rule = (c) =>
  when(!c.resume.signedBy, {
    rule: "R08", severity: "BLOCK", field: "resume.signedBy", message: "Resume belum ditandatangani DPJP.", fix: "Kirim permintaan tanda tangan.",
  });

const icdValid: Rule = (c, { icdCodes }) =>
  [c.primaryCode, ...c.secondaryCodes].filter((k) => !icdCodes.has(k)).map((k) => ({
    rule: "R09", severity: "BLOCK", field: "codes", message: `Kode ${k} tidak ada di daftar ICD-10.`, fix: "Koreksi kode.",
  }));

const usgIndication: Rule = (c) =>
  c.orders.filter((o) => o.kind === "USG" && !o.indication.trim()).map((o) => ({
    rule: "R10", severity: "BLOCK", field: `orders.${o.id}.indication`, message: "Indikasi medis USG tidak tercatat.", fix: "Minta DPJP mencatat indikasi.",
  }));

const preOpEvidence: Rule = (c) =>
  when(c.isPreOpConsult && !c.orders.some((o) => (o.kind === "LAB" || o.kind === "EKG") && hasResult(c, o)), {
    rule: "R11", severity: "BLOCK", field: "documents.PENUNJANG",
    message: "Konsul toleransi operasi tanpa hasil lab atau EKG.", fix: "Lampirkan hasil lab atau EKG.",
  });

const RULES: Rule[] = [
  expired, nearDeadline, fragmentation, outpatientToInpatient, requiredDocs, resultsAttached,
  resumeFields, resumeSigned, icdValid, usgIndication, preOpEvidence,
];

export const lintClaim = (c: ClaimFile, ctx: LintContext): Finding[] =>
  RULES.flatMap((rule) => rule(c, ctx)).filter((f) => !ctx.profile.disabled.includes(f.rule));

export const canResubmit = (findings: Finding[]): boolean => findings.every((f) => f.severity !== "BLOCK");
