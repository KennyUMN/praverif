import type { Prisma, PrismaClient } from "../../generated/prisma/client";
import { BRANCHES, SEED_CLAIMS } from "./data";

const json = (value: unknown) => value as Prisma.InputJsonValue;

// Menghapus semua data aplikasi, lalu mengisi ulang data sintetis.
export async function resetDemo(db: PrismaClient): Promise<void> {
  const patientIds = [...new Set(SEED_CLAIMS.map((c) => c.patientId))];
  await db.$transaction([
    db.auditLog.deleteMany(),
    db.proposal.deleteMany(),
    db.toolCallLog.deleteMany(),
    db.agentRun.deleteMany(),
    db.lintReport.deleteMany(),
    db.document.deleteMany(),
    db.claim.deleteMany(),
    db.patient.deleteMany(),
    db.branch.deleteMany(),
    db.user.deleteMany(),
    db.user.createMany({ data: [
      { username: "staf", name: "Staf Casemix (demo)", role: "STAFF" },
      { username: "kepala", name: "Kepala Casemix (demo)", role: "KEPALA" },
    ] }),
    db.branch.createMany({ data: BRANCHES.map((b) => ({ ...b, profile: json(b.profile) })) }),
    db.patient.createMany({ data: patientIds.map((id) => ({ id, name: `Pasien Simulasi ${id.slice(2)}`, mrn: `SIM-${id.slice(2).padStart(6, "0")}` })) }),
    db.claim.createMany({ data: SEED_CLAIMS.map((c) => ({
      id: c.id, patientId: c.patientId, branchId: c.branchId, careType: c.careType,
      serviceStart: new Date(c.serviceStart), serviceEnd: new Date(c.serviceEnd),
      amount: c.amount, status: c.status, verifierNote: c.verifierNote,
      primaryCode: c.primaryCode, secondaryCodes: c.secondaryCodes, isPreOpConsult: c.isPreOpConsult,
      resume: json({ ...c.resume, text: c.resumeText }), orders: json(c.orders),
    })) }),
    db.document.createMany({ data: SEED_CLAIMS.flatMap((c) =>
      c.documents.map((d) => ({ claimId: c.id, type: d.type, orderId: d.orderId ?? "", content: d.content, source: "IMPORT" }))) }),
  ]);
}
