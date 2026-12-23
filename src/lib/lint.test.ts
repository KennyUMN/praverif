import { describe, expect, it } from "vitest";
import { canResubmit, daysLeft, lintClaim, type ClaimFile, type LintContext } from "./lint";

const hero: ClaimFile = {
  id: "K-0017", patientId: "P-09", careType: "RAWAT_JALAN",
  serviceStart: "2026-07-21", serviceEnd: "2026-07-21",
  primaryCode: "J20.9", secondaryCodes: ["J18.9"], isPreOpConsult: false,
  resume: { fields: { anamnesis: "batuk 5 hari", terapi: "simtomatik" }, signedBy: "dr. Simulasi A" },
  orders: [{ id: "RAD-881", kind: "RONTGEN", indication: "curiga pneumonia" }],
  documents: [{ type: "SEP" }, { type: "SBPK" }, { type: "BILLING" }, { type: "RESUME" }],
  episodeDecision: null,
};
const earlier: ClaimFile = { ...hero, id: "K-0016", serviceStart: "2026-07-16", serviceEnd: "2026-07-16" };
const ctx: LintContext = {
  today: "2027-01-05",
  profile: {
    branchId: "cabang-a", disabled: [], fragmentationDays: 7, warnDays: 30,
    requiredDocs: ["SEP", "SBPK", "BILLING", "RESUME"], requiredResumeFields: ["anamnesis", "terapi"],
  },
  otherClaims: [earlier],
  icdCodes: new Set(["J20.9", "J18.9"]),
};
const rules = (c: ClaimFile, x: LintContext = ctx) => lintClaim(c, x).map((f) => f.rule);

describe("lintClaim", () => {
  it("menemukan masalah klaim demo", () => expect(rules(hero)).toEqual(["R02", "R03", "R06"]));
  it("lolos setelah hasil terlampir dan episode diputuskan", () => {
    const fixed: ClaimFile = { ...hero, episodeDecision: "JUSTIFIED", documents: [...hero.documents, { type: "PENUNJANG", orderId: "RAD-881" }] };
    expect(canResubmit(lintClaim(fixed, ctx))).toBe(true);
  });
  it("fragmentasi: 7 hari kena, 8 hari tidak", () => {
    const at = (d: string) => rules(hero, { ...ctx, otherClaims: [{ ...earlier, serviceStart: d }] });
    expect(at("2026-07-14")).toContain("R03");
    expect(at("2026-07-13")).not.toContain("R03");
  });
  it("menghitung batas dengan bulan kalender", () => {
    expect(daysLeft({ serviceEnd: "2026-08-31" }, "2027-02-28")).toBe(0);
    expect(rules({ ...hero, serviceEnd: "2026-07-04" })).toContain("R01");
  });
  it("menghormati aturan yang dimatikan cabang", () =>
    expect(rules(hero, { ...ctx, profile: { ...ctx.profile, disabled: ["R03"] } })).not.toContain("R03"));
});
