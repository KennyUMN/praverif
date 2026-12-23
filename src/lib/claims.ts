import { z } from "zod";
import type { Prisma, PrismaClient } from "../generated/prisma/client";
import { ICD_CODES } from "./icd10";
import { daysLeft, lintClaim, type ClaimFile, type Finding, type RuleProfile } from "./lint";

const DOC_TYPES = ["SEP", "SBPK", "BILLING", "RESUME", "PENUNJANG"] as const;
const RULE_IDS = ["R01", "R02", "R03", "R04", "R05", "R06", "R07", "R08", "R09", "R10", "R11", "S01"] as const;

const resumeSchema = z.object({ fields: z.record(z.string(), z.string()), signedBy: z.string().nullable(), text: z.string() });
const ordersSchema = z.array(z.object({ id: z.string(), kind: z.enum(["LAB", "RONTGEN", "USG", "EKG", "PA"]), indication: z.string() }));
export const ruleProfileSchema: z.ZodType<RuleProfile> = z.object({
  branchId: z.string(),
  disabled: z.array(z.enum(RULE_IDS)),
  fragmentationDays: z.number().int().min(1).max(30),
  warnDays: z.number().int().min(1).max(180),
  requiredDocs: z.array(z.enum(DOC_TYPES)),
  requiredResumeFields: z.array(z.string().min(1)),
});

type ClaimRow = Prisma.ClaimGetPayload<{ include: { documents: true } }>;
const isoDate = (d: Date): string => d.toISOString().slice(0, 10);

export function toClaimFile(row: ClaimRow): ClaimFile {
  return {
    id: row.id, patientId: row.patientId, careType: row.careType,
    serviceStart: isoDate(row.serviceStart), serviceEnd: isoDate(row.serviceEnd),
    primaryCode: row.primaryCode, secondaryCodes: row.secondaryCodes, isPreOpConsult: row.isPreOpConsult,
    resume: resumeSchema.parse(row.resume), orders: ordersSchema.parse(row.orders),
    documents: row.documents.map((d) => ({ type: z.enum(DOC_TYPES).parse(d.type), orderId: d.orderId || undefined })),
    episodeDecision: row.episodeDecision,
  };
}

export interface QueueItem { id: string; patientName: string; branchName: string; amount: number; verifierNote: string; daysLeft: number; findings: Finding[] }

export async function getQueue(db: PrismaClient, today: string): Promise<QueueItem[]> {
  const rows = await db.claim.findMany({ include: { documents: true, patient: true, branch: true } });
  const files = new Map(rows.map((r) => [r.id, toClaimFile(r)]));
  return rows
    .filter((r) => r.status === "PENDING" || r.status === "IN_PROGRESS" || r.status === "READY")
    .map((r) => {
      const file = files.get(r.id)!;
      const otherClaims = [...files.values()].filter((o) => o.patientId === r.patientId && o.id !== r.id);
      const findings = lintClaim(file, { today, profile: ruleProfileSchema.parse(r.branch.profile), otherClaims, icdCodes: ICD_CODES });
      return { id: r.id, patientName: r.patient.name, branchName: r.branch.name, amount: r.amount, verifierNote: r.verifierNote, daysLeft: daysLeft(file, today), findings };
    })
    .sort((a, b) => a.daysLeft - b.daysLeft);
}
