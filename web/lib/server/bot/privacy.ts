import type { InquiryInput, InquiryMeta, InquiryGender } from "../inquiries/types.ts";
import { BOT_GUIDE_VERSION, BOT_SCHEMA_VERSION } from "./schema.ts";

export interface BotPayload {
  gender?: "남성" | "여성";
  category: string;
  content: string;
  meta: Omit<InquiryMeta, "trainerId">;
  level: "beginner" | "intermediate";
  guideVersion: string;
  schemaVersion: string;
}
export const botContext = (jobId: string, field: "payload" | "answer" | "admin-note") => `bot:${jobId}:${field}`;

export function maskContact(value: string): string {
  return value
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[이메일 삭제]")
    .replace(/\b(?:https?:\/\/|www\.)[^\s<>]+/gi, "[URL 삭제]")
    .replace(/\b(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:com|net|org|io|kr|co\.kr|me|info|app)(?:\/[^\s<>]*)?/gi, "[URL 삭제]")
    .replace(/(?<!\d)(?:\+?82[- .]?)?0?(?:2|[3-6]\d)[- .]?\d{3,4}[- .]?\d{4}(?!\d)/g, "[전화번호 삭제]")
    .replace(/(?:\+?82[- .]?)?0?1[016789][- .]?\d{3,4}[- .]?\d{4}|\+\d[\d ()-]{7,}\d|\b0\d{1,2}[- .]\d{3,4}[- .]\d{4}\b/g, "[전화번호 삭제]");
}

export function eligibleForBot(input: InquiryInput, trainerId: string): boolean {
  return input.aiConsent === true && ["ai_honeyram", "ai_honeyram_holo"].includes(trainerId)
    && input.category !== "pain" && ["diet_plan", "routine_plan"].includes(input.meta?.requestType ?? "");
}

/** Unknown experience is conservatively beginner; a worker cannot promote its safety level. */
export function experienceLevel(value?: string): "beginner" | "intermediate" {
  if (!value) return "beginner";
  if (/초보|초급|처음|미만|개월|beginner|novice|under/i.test(value)) return "beginner";
  const years = /(?<![\d.])(\d+(?:\.\d+)?)\s*(?:년|years?)/i.exec(value);
  if (years) return Number(years[1]) >= 1 && !/1\s*년차/.test(value) ? "intermediate" : "beginner";
  return /중급|intermediate/i.test(value) ? "intermediate" : "beginner";
}

export function privateBotPayload(input: InquiryInput, nickname?: string, gender?: InquiryGender): BotPayload {
  const source = input.meta ?? {};
  const redact = (value: string) => {
    const masked = maskContact(value);
    return nickname ? masked.split(nickname).join("회원님") : masked;
  };
  const meta: BotPayload["meta"] = {};
  const numeric = ["heightCm", "weightKg", "availableDaysPerWeek", "availableMinutesPerDay"] as const;
  const strings = ["experience", "goal", "eatingHabits", "dietaryRestrictions"] as const;
  for (const key of numeric) if (source[key] !== undefined) meta[key] = source[key];
  for (const key of strings) if (source[key] !== undefined) meta[key] = redact(source[key]);
  if (source.requestType) meta.requestType = source.requestType;
  return { ...(gender === "male" ? { gender: "남성" as const } : gender === "female" ? { gender: "여성" as const } : {}), category: input.category, content: redact(input.content), meta, level: experienceLevel(source.experience), guideVersion: BOT_GUIDE_VERSION, schemaVersion: BOT_SCHEMA_VERSION };
}
