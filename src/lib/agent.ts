import { GoogleGenAI, type Content, type FunctionDeclaration, type Part } from "@google/genai";
import { z } from "zod";

export interface LlmTurn { content: Content; calls: { id?: string; name: string; args: unknown }[] }
export interface Llm { next(history: Content[], tools: FunctionDeclaration[], system: string): Promise<LlmTurn> }

export function geminiLlm(apiKey: string, model: string): Llm {
  const ai = new GoogleGenAI({ apiKey });
  return {
    async next(history, tools, system) {
      const res = await ai.models.generateContent({
        model, contents: history,
        config: { systemInstruction: system, tools: [{ functionDeclarations: tools }] },
      });
      const content = res.candidates?.[0]?.content;
      if (!content) throw new Error("LLM mengembalikan respons kosong");
      const calls = (res.functionCalls ?? []).map((c) => ({ id: c.id, name: c.name ?? "", args: c.args ?? {} }));
      return { content, calls };
    },
  };
}

export interface Tool { description: string; schema: z.ZodType; run(args: unknown): Promise<unknown> }
export function defineTool<S extends z.ZodType>(description: string, schema: S, run: (args: z.infer<S>) => Promise<unknown>): Tool {
  return { description, schema, run: (args) => run(schema.parse(args)) };
}

export interface RunState { history: Content[]; turns: number; status: "RUNNING" | "AWAITING_APPROVAL" | "DONE" | "FAILED"; error?: string }
export interface StepDeps {
  llm: Llm;
  tools: Record<string, Tool>;
  system: string;
  maxTurns: number;
  hasPendingProposals(): Promise<boolean>;
  log(e: { name: string; args: unknown; result: unknown; ok: boolean; durationMs: number }): Promise<void>;
}

async function execute(call: LlmTurn["calls"][number], deps: StepDeps): Promise<Part> {
  const started = Date.now();
  let ok = true;
  let result: unknown;
  try {
    const tool = deps.tools[call.name];
    if (!tool) throw new Error(`Tool tidak dikenal: ${call.name}`);
    result = await tool.run(call.args);
  } catch (e) {
    ok = false;
    result = { error: e instanceof Error ? e.message : String(e) };
  }
  await deps.log({ name: call.name, args: call.args, result, ok, durationMs: Date.now() - started });
  return { functionResponse: { id: call.id, name: call.name, response: { result } } };
}

// Satu panggilan = satu giliran LLM. Simpan state ke DB setelah setiap step.
export async function step(state: RunState, deps: StepDeps): Promise<RunState> {
  if (state.status !== "RUNNING") return state;
  if (state.turns >= deps.maxTurns) return { ...state, status: "FAILED", error: "Batas giliran agen tercapai" };

  const declarations = Object.entries(deps.tools).map(([name, t]) => ({
    name, description: t.description, parametersJsonSchema: z.toJSONSchema(t.schema),
  }));
  const turn = await deps.llm.next(state.history, declarations, deps.system);
  const history = [...state.history, turn.content];
  const turns = state.turns + 1;

  if (turn.calls.length === 0) {
    return { history, turns, status: (await deps.hasPendingProposals()) ? "AWAITING_APPROVAL" : "DONE" };
  }
  const parts: Part[] = [];
  for (const call of turn.calls) parts.push(await execute(call, deps));
  return { history: [...history, { role: "user", parts }], turns, status: "RUNNING" };
}
