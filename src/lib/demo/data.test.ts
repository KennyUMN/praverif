import { describe, expect, it } from "vitest";
import { ICD_CODES } from "../icd10";
import { canResubmit, daysLeft, lintClaim } from "../lint";
import { fetchLisResult } from "../mock/lis";
import { BRANCHES, SEED_CLAIMS } from "./data";

const today = "2027-01-05";
const pending = SEED_CLAIMS.filter((c) => c.status === "PENDING");
const lint = (c: (typeof SEED_CLAIMS)[number]) =>
  lintClaim(c, {
    today,
    profile: BRANCHES.find((b) => b.id === c.branchId)!.profile,
    otherClaims: SEED_CLAIMS.filter((o) => o.patientId === c.patientId && o.id !== c.id),
    icdCodes: ICD_CODES,
  });

describe("data demo", () => {
  it("berisi 40 klaim pending dengan id unik", () => {
    expect(pending).toHaveLength(40);
    expect(new Set(SEED_CLAIMS.map((c) => c.id)).size).toBe(SEED_CLAIMS.length);
  });
  it.each(pending.map((c) => [c.id, c] as const))("%s memicu masalah yang ditanam", (_id, c) => {
    const findings = lint(c);
    if (c.issue === "S01") expect(canResubmit(findings)).toBe(true);
    else expect(findings.map((f) => f.rule)).toContain(c.issue);
  });
  it("punya 7 klaim mendesak dan 1 lewat batas", () => {
    const left = pending.map((c) => daysLeft(c, today));
    expect(left.filter((d) => d >= 0 && d <= 30)).toHaveLength(7);
    expect(left.filter((d) => d < 0)).toHaveLength(1);
  });
  it("hasil LIS cocok dengan pasien pemilik permintaan", () => {
    for (const c of pending) for (const o of c.orders) {
      const r = fetchLisResult(o.id, 2);
      if (r.status === "OK") expect(r.patientId).toBe(c.patientId);
    }
    expect(fetchLisResult("LAB-022", 2).status).toBe("NOT_READY");
    expect(fetchLisResult("LAB-023", 1).status).toBe("ERROR");
    expect(fetchLisResult("LAB-023", 2).status).toBe("OK");
  });
});
