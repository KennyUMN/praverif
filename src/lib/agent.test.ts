import { expect, it } from "vitest";
import { z } from "zod";
import { defineTool, step, type Llm, type RunState, type StepDeps } from "./agent";

const scripted = (names: (string | null)[]): Llm => {
  let i = 0;
  return { next: async () => {
    const name = names[i++] ?? null;
    return { content: { role: "model", parts: [{ text: name ?? "selesai" }] }, calls: name ? [{ name, args: { claimId: "K-0017" } }] : [] };
  } };
};
const setup = (names: (string | null)[], pending: boolean) => {
  const logs: { name: string; ok: boolean }[] = [];
  const deps: StepDeps = {
    llm: scripted(names), system: "", maxTurns: 5,
    tools: { run_preflight: defineTool("lint", z.object({ claimId: z.string() }), async () => ({ findings: [] })) },
    hasPendingProposals: async () => pending,
    log: async (e) => { logs.push(e); },
  };
  return { deps, logs };
};
const start: RunState = { history: [{ role: "user", parts: [{ text: "Siapkan batch" }] }], turns: 0, status: "RUNNING" };
const drain = async (deps: StepDeps) => { let s = start; while (s.status === "RUNNING") s = await step(s, deps); return s; };

it("berhenti di gerbang persetujuan", async () => {
  const { deps, logs } = setup(["run_preflight", null], true);
  expect((await drain(deps)).status).toBe("AWAITING_APPROVAL");
  expect(logs).toMatchObject([{ name: "run_preflight", ok: true }]);
});
it("menolak tool yang tidak terdaftar tanpa crash", async () => {
  const { deps, logs } = setup(["submit_claim", null], false);
  expect((await drain(deps)).status).toBe("DONE");
  expect(logs).toMatchObject([{ name: "submit_claim", ok: false }]);
});
it("gagal saat batas giliran habis", async () => {
  const { deps } = setup(Array(9).fill("run_preflight"), false);
  expect((await drain(deps)).status).toBe("FAILED");
});
