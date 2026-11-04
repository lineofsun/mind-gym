"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GlassPanel } from "../../components/ui/kit.tsx";
import { BotAdminPanel } from "./bot-admin-panel.tsx";

type AdminStatus = { pendingInquiries: number; telegramDeliveryEnabled: boolean;
  limits: { inquiriesPerDay: number; plansPerDay: number; unansweredPlans: number } };

export default function AdminPage() {
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [message, setMessage] = useState("관리자 권한을 확인하고 있어요.");
  useEffect(() => {
    let active = true;
    void fetch("/api/admin/status", { credentials: "same-origin", cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("관리자 계정으로 상담실에 로그인해 주세요.");
        const value = await response.json() as AdminStatus;
        if (active) { setStatus(value); setMessage(""); }
      }).catch((error: unknown) => { if (active) setMessage(error instanceof Error ? error.message : "관리자 권한을 확인하지 못했어요."); });
    return () => { active = false; };
  }, []);
  return <main className="mx-auto min-h-screen max-w-4xl px-4 py-10 sm:px-8">
    <Link href="/trainer" className="text-[var(--mg-muted)]">상담실로 돌아가기</Link>
    <h1 className="mb-8 mt-5 text-3xl font-semibold">MIND GYM 운영 관리</h1>
    {message && <p role="status">{message}</p>}
    {status && <><GlassPanel className="p-6"><h2 className="text-xl font-semibold">상담 운영 현황</h2>
      <dl className="mt-5 grid grid-cols-2 gap-4"><dt>답변 대기</dt><dd>{status.pendingInquiries}건</dd>
        <dt>텔레그램 알림 발송</dt><dd>{status.telegramDeliveryEnabled ? "사용 중" : "운영 승인 대기"}</dd>
        <dt>1인 하루 문의 한도</dt><dd>{status.limits.inquiriesPerDay}건</dd><dt>1인 하루 설계 요청</dt><dd>{status.limits.plansPerDay}건</dd>
        <dt>1인 미답변 설계 요청</dt><dd>{status.limits.unansweredPlans}건</dd></dl>
    </GlassPanel><p className="mt-6 text-sm leading-7 text-[var(--mg-muted)]">방문자 문의는 상담실에서 PIN을 입력해 열어 주세요. AI 초안 게시와 수정·철회는 아래에서 관리합니다.</p><BotAdminPanel /></>}
  </main>;
}
