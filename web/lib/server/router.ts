import { z } from "zod";
import { signup, login, recover, signupSchema, credentialsSchema, recoverSchema, visitorProfile } from "./auth.ts";
import { ApiError, body, equalSecret, requestIpKey, requireSameOrigin, respond } from "./http.ts";
import { adminDb, rateLimit, requireVisitor, visitorDb } from "./supabase.ts";
import { appOrigin, requiredEnv } from "./config.ts";
import { createTrainerSession, destroyTrainerSession, getTrainerSession, requireTrainer, trainerLoginSchema } from "./trainer-session.ts";
import { botService, encryption, exerciseCatalog, inquiryService } from "./runtime.ts";
import { withBotToken } from "./bot-auth.ts";
import { inquirySummary } from "./inquiries/service.ts";
import type { InquiryRow } from "./inquiries/types.ts";
import { updateSchema, validateWebhookSecret } from "./telegram/validation.ts";
import { processUpdate } from "./telegram/webhook.ts";
import { drainOutbox, supabaseOutbox } from "./telegram/outbox.ts";
import { telegramTransport } from "./telegram/messages.ts";

const openSchema = z.object({ pin: z.string().regex(/^\d{4,6}$/) });
const objectSchema = z.record(z.string(), z.unknown());

export async function handleApiRequest(request: Request): Promise<Response> {
  return respond(async () => {
    const pathname = new URL(request.url).pathname.replace(/\/$/, "");
    const method = request.method;
    if (pathname.startsWith("/api/bot/")) {
      const operation = pathname === "/api/bot/jobs" ? "jobs.claim" : pathname === "/api/bot/heartbeat" ? "heartbeat" : /^\/api\/bot\/jobs\/[a-f0-9-]{36}\/answer$/i.test(pathname) ? "jobs.answer" : /^\/api\/bot\/jobs\/[a-f0-9-]{36}\/fail$/i.test(pathname) ? "jobs.fail" : "unknown";
      return withBotToken(request, `${method}:${operation}`, async (tokenId) => {
        if (pathname === "/api/bot/jobs" && method === "GET") {
          const query = new URL(request.url).searchParams;
          const input = z.object({ engine: z.enum(["agy", "codex", "claude"]), max: z.coerce.number().int().min(1).max(2) }).safeParse({engine:query.get("engine") ?? "agy",max:query.get("max") ?? 2});
          if (!input.success) throw new ApiError("VALIDATION", "대기열 요청을 확인해 주세요.");
          return { jobs: await (await botService()).claim(input.data.engine, input.data.max) };
        }
        if (pathname === "/api/bot/heartbeat" && method === "POST") {
          const { data, error } = await adminDb().rpc("mg_bot_heartbeat", { p_bridge_id: tokenId });
          if (error) throw new Error("HEARTBEAT_FAILED");
          return data;
        }
        const jobPath = /^\/api\/bot\/jobs\/([a-f0-9-]{36})\/(answer|fail)$/i.exec(pathname);
        if (jobPath && method === "POST") {
          const service = await botService();
          if (jobPath[2] === "answer") return service.answer(jobPath[1], await body(request, objectSchema, 131_072));
          return service.fail(jobPath[1], await body(request, z.object({ leaseToken:z.uuid(),engine:z.enum(["agy","codex","claude"]),reason:z.string().max(50),transient:z.boolean().optional() }).strict()));
        }
        throw new ApiError("NOT_FOUND", "경로를 찾을 수 없습니다.", 404);
      });
    }
    if (pathname === "/api/telegram/webhook" && method === "POST") {
      validateWebhookSecret(request.headers.get("X-Telegram-Bot-Api-Secret-Token"), requiredEnv("TELEGRAM_WEBHOOK_SECRET"));
      const update = await body(request, updateSchema);
      return processUpdate(update, { async process(args) {
        const { data, error } = await adminDb().rpc("mg_process_telegram_update", args);
        if (error) throw new Error("WEBHOOK_UPDATE_FAILED");
        return String(data);
      } }, encryption());
    }
    if (pathname.startsWith("/api/cron/") && method === "GET") {
      const secret = requiredEnv("CRON_SECRET");
      if (!equalSecret(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) throw new ApiError("UNAUTHENTICATED", "크론 인증이 필요합니다.", 401);
      if (pathname === "/api/cron/reminders") {
        const { data, error } = await adminDb().rpc("mg_queue_reminders");
        if (error) throw new Error("REMINDER_QUEUE_FAILED");
        return { queued: data };
      }
      if (pathname === "/api/cron/bot") {
        const { data, error } = await adminDb().rpc("mg_bot_reclaim");
        if (error) throw new Error("BOT_RECLAIM_FAILED");
        return data;
      }
      if (pathname === "/api/cron/outbox") {
        // G4 approval is an operational gate. Tests only inject mock transports.
        if (process.env.TELEGRAM_DELIVERY_ENABLED !== "true") return { deliveryEnabled: false, claimed: 0, sent: 0, failed: 0 };
        return drainOutbox(supabaseOutbox(adminDb()), encryption(), telegramTransport(requiredEnv("TELEGRAM_BOT_TOKEN"), true), appOrigin());
      }
      throw new ApiError("NOT_FOUND", "경로를 찾을 수 없습니다.", 404);
    }
    if (method !== "GET") requireSameOrigin(request);
    if (pathname === "/api/auth/signup" && method === "POST") return signup(request, await body(request, signupSchema));
    if (pathname === "/api/auth/login" && method === "POST") return login(request, await body(request, credentialsSchema));
    if (pathname === "/api/auth/recover" && method === "POST") return recover(request, await body(request, recoverSchema));
    if (pathname === "/api/auth/logout" && method === "POST") {
      const db = await visitorDb();
      const { error } = await db.auth.signOut();
      if (error) throw new Error("SIGNOUT_FAILED");
      return { loggedOut: true };
    }
    if (pathname === "/api/auth/session" && method === "GET") {
      const db = await visitorDb();
      const { data } = await db.auth.getUser();
      return data.user ? visitorProfile(data.user.id) : null;
    }
    if (pathname === "/api/trainer/session") {
      if (method === "GET") { const session = await getTrainerSession(); return session ? { authenticated: true, ...session } : { authenticated: false }; }
      if (method === "POST") return createTrainerSession(request, await body(request, trainerLoginSchema));
      if (method === "DELETE") { await destroyTrainerSession(); return { authenticated: false }; }
    }
    if (pathname === "/api/inquiries" && method === "POST") {
      const { user } = await requireVisitor();
      await rateLimit(`inquiry-request:${user.id}`, 30, 900);
      return (await inquiryService()).create(user.id, await body(request, objectSchema));
    }
    if (pathname === "/api/inquiries/mine" && method === "GET") {
      const { user } = await requireVisitor();
      return (await inquiryService()).mine(user.id);
    }
    if (pathname === "/api/inquiries/availability" && method === "GET") {
      const { user } = await requireVisitor();
      const db = adminDb();
      const [status, ownQueue] = await Promise.all([
        db.rpc("mg_bot_status"),
        db.from("bot_jobs").select("id,inquiries!inner(user_id)",{head:true,count:"exact"}).eq("inquiries.user_id",user.id).in("status",["queued","claimed","held"]),
      ]);
      if (status.error || ownQueue.error) throw new Error("BOT_STATUS_FAILED");
      return { status:status.data.bridge === "online" ? status.data.queued > 3 ? "delayed" : "online" : "offline",
        queueDepth:ownQueue.count ?? 0,lastHeartbeatAt:status.data.lastHeartbeatAt ?? null,autoPublish:status.data.settings.auto_publish,demo:false };
    }
    const openVisitor = /^\/api\/inquiries\/(MG-[A-Z0-9-]{8,64})\/open$/.exec(pathname);
    if (openVisitor && method === "POST") {
      const { user } = await requireVisitor();
      await rateLimit(`pin:${requestIpKey(request)}:${user.id}`, 60, 900);
      const input = await body(request, openSchema);
      return (await inquiryService()).openVisitor(user.id, openVisitor[1], input.pin);
    }
    if (pathname === "/api/trainer/exercises" && method === "GET") { await requireTrainer(); return exerciseCatalog(); }
    if (pathname === "/api/trainer/inquiries" && method === "GET") {
      const session = await requireTrainer();
      const db = adminDb();
      const assigned = await db.from("inquiry_recipients").select("inquiry_id").eq("recipient_id", session.recipientId);
      if (assigned.error) throw new Error("INQUIRY_LIST_FAILED");
      if (!assigned.data.length) return [];
      const { data, error } = await db.from("inquiries").select("id,public_code,category,status,created_at,answered_at,trainer_id,request_type,ai_consent,answer_source,answer_version,review_status,bot_jobs(status),inquiry_replies(source,trainer_recipients(display_name))").in("id", assigned.data.map((row) => row.inquiry_id)).order("created_at", { ascending: false }).limit(200);
      if (error) throw new Error("INQUIRY_LIST_FAILED");
      return (data as InquiryRow[]).map(inquirySummary);
    }
    const trainerInquiry = /^\/api\/trainer\/inquiries\/(MG-[A-Z0-9-]{8,64})\/(open|reply)$/.exec(pathname);
    if (trainerInquiry && method === "POST") {
      const session = await requireTrainer();
      await rateLimit(`trainer-pin:${session.recipientId}`, 60, 900);
      const service = await inquiryService();
      if (trainerInquiry[2] === "open") return service.openTrainer(session.recipientId, trainerInquiry[1], (await body(request, openSchema)).pin);
      return service.reply(session.recipientId, trainerInquiry[1], await body(request, objectSchema));
    }
    if (pathname === "/api/admin/status" && method === "GET") {
      const session = await requireTrainer();
      if (!session.isAdmin) throw new ApiError("FORBIDDEN", "관리자만 접근할 수 있습니다.", 403);
      const { count, error } = await adminDb().from("inquiries").select("id", { head: true, count: "exact" }).not("status", "in", "(answered,closed)");
      if (error) throw new Error("ADMIN_STATUS_FAILED");
      return { pendingInquiries: count ?? 0, telegramDeliveryEnabled: process.env.TELEGRAM_DELIVERY_ENABLED === "true", limits: { inquiriesPerDay: 5, plansPerDay: 2, unansweredPlans: 3 }, note: "접수 한도 변경과 재배정은 후속 관리자 기능입니다." };
    }
    if (pathname.startsWith("/api/admin/bot")) {
      const session = await requireTrainer();
      if (!session.isAdmin) throw new ApiError("FORBIDDEN", "관리자만 접근할 수 있습니다.", 403);
      const db = adminDb();
      if (pathname === "/api/admin/bot" && method === "GET") {
        const [status, jobs] = await Promise.all([
          db.rpc("mg_bot_status"),
          db.from("bot_jobs").select("id,status,stage,created_at,validation,inquiries(public_code,review_status,answer_version)").order("created_at", { ascending:false }).limit(200),
        ]);
        if (status.error || jobs.error) throw new Error("BOT_STATUS_FAILED");
        return { settings:{autoPublish:status.data.settings.auto_publish,dailyCap:status.data.settings.daily_cap},
          bridge:{online:status.data.bridge === "online",lastHeartbeat:status.data.lastHeartbeatAt},
          jobs:jobs.data.map((row) => { const inquiry = row.inquiries as unknown as {public_code:string;review_status:string;answer_version:number};
            return {id:row.id,code:inquiry.public_code,status:row.status,stage:row.stage,createdAt:row.created_at,validation:row.validation,reviewStatus:inquiry.review_status,answerVersion:inquiry.answer_version}; }),
        };
      }
      if (pathname === "/api/admin/bot/settings" && method === "POST") {
        const input = await body(request,z.object({autoPublish:z.boolean(),dailyCap:z.number().int().min(0).max(10000)}).strict());
        const { data,error } = await db.rpc("mg_bot_settings",{p_recipient_id:session.recipientId,p_auto_publish:input.autoPublish,p_daily_cap:input.dailyCap});
        if (error || !data?.ok) throw new Error("BOT_SETTINGS_FAILED");
        return {settings:{autoPublish:data.settings.auto_publish,dailyCap:data.settings.daily_cap}};
      }
      const jobPath = /^\/api\/admin\/bot\/jobs\/([a-f0-9-]{36})\/(open|review)$/i.exec(pathname);
      if (jobPath && method === "POST") {
        await rateLimit(`admin-pin:${session.recipientId}`,60,900);
        const input = await body(request,z.object({pin:z.string().regex(/^\d{4,6}$/),action:z.enum(["approve","edit","retract","retry"]).optional(),answer:z.unknown().optional(),note:z.string().max(1000).optional()}).strict(),131_072);
        const {data:job,error} = await db.from("bot_jobs").select("inquiries(public_code)").eq("id",jobPath[1]).maybeSingle();
        if (error) throw new Error("BOT_READ_FAILED");
        if (!job) throw new ApiError("NOT_FOUND","작업을 찾을 수 없습니다.",404);
        const code = (job.inquiries as unknown as {public_code:string}).public_code;
        const detail = await (await inquiryService()).openTrainer(session.recipientId,code,input.pin);
        const service = await botService();
        if (jobPath[2] === "open") return { ...await service.adminOpen(session.recipientId,jobPath[1]), ...(detail.gender ? { gender: detail.gender } : {}) };
        if (!input.action) throw new ApiError("VALIDATION","검토 동작을 선택해 주세요.");
        return service.adminReview(session.recipientId,jobPath[1],{action:input.action,answer:input.answer,note:input.note});
      }
    }
    throw new ApiError("NOT_FOUND", "경로를 찾을 수 없습니다.", 404);
  });
}
