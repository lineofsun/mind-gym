import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { createEncryption } from "./security/crypto.ts";
import { InquiryService } from "./inquiries/service.ts";
import { SupabaseInquiryRepository } from "./inquiries/repository.ts";
import { requiredEnv } from "./config.ts";
import { adminDb } from "./supabase.ts";
import { BotService } from "./bot/service.ts";
import { SupabaseBotRepository } from "./bot/repository.ts";

export function encryption() { return createEncryption(requiredEnv("INQUIRY_ENC_KEY"), process.env.INQUIRY_ENC_KEY_ID ?? "v1"); }
function catalogEntry(contents: string, filename: string) {
  const row = JSON.parse(contents) as { id?: string; name?: string; nameKo?: string };
  return { id: row.id ?? filename.slice(0, -5), name: row.nameKo ?? row.name ?? row.id ?? filename.slice(0, -5) };
}
const catalogFile = (name: string) => name.endsWith(".json") && !name.startsWith("_");
export async function exerciseCatalog(): Promise<Array<{ id: string; name: string }>> {
  // Keep each filesystem call statically scoped so the server bundle includes only exercise data.
  const loaders = [
    async () => {
      const names = (await readdir(path.join(process.cwd(), "content", "exercises"))).filter(catalogFile);
      return Promise.all(names.map(async (name) => catalogEntry(
        await readFile(path.join(process.cwd(), "content", "exercises", name), "utf8"), name)));
    },
    async () => {
      const names = (await readdir(path.join(process.cwd(), "..", "research", "out", "exercises"))).filter(catalogFile);
      return Promise.all(names.map(async (name) => catalogEntry(
        await readFile(path.join(process.cwd(), "..", "research", "out", "exercises", name), "utf8"), name)));
    },
  ];
  for (const load of loaders) {
    try {
      const rows = await load();
      if (rows.length) return rows;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw new Error("EXERCISE_CATALOG_INVALID");
    }
  }
  return [];
}
export async function inquiryService() {
  return new InquiryService(new SupabaseInquiryRepository(adminDb()), { crypto: encryption(), exerciseIds: new Set((await exerciseCatalog()).map((item) => item.id)) });
}
export async function botService() {
  return new BotService(new SupabaseBotRepository(adminDb()), { crypto: encryption(), exerciseIds: new Set((await exerciseCatalog()).map((item) => item.id)) });
}
