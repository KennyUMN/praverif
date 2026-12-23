import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  DEMO_TODAY: z.iso.date(),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default("gemini-helium"),
});

export type Env = z.infer<typeof schema>;

export function getEnv(): Env {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(`Environment belum lengkap: ${parsed.error.issues.map((i) => i.path.join(".")).join(", ")}. Lihat .env.example.`);
  }
  return parsed.data;
}
