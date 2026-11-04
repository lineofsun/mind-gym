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
export async function exerciseCatalog(): Promise<Array<{ id: string; name: string }>> {
  const directories = [path.join(process.cwd(), "content", "exercises"), path.join(process.cwd(), "..", "research", "out", "exercises")];
  for (const directory of directories) {
    try {
      const names = (await readdir(directory)).filter((name) => name.endsWith(".json") && !name.startsWith("_"));
      const rows = await Promise.all(names.map(async (name) => {
        const row = JSON.parse(await readFile(path.join(directory, name), "utf8")) as { id?: string; name?: string; nameKo?: string };
        return { id: row.id ?? name.slice(0, -5), name: row.nameKo ?? row.name ?? row.id ?? name.slice(0, -5) };
      }));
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
