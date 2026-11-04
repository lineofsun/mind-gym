import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HoneyramPanel } from "@/components/panels/honeyram-panel";
import { InquiryPanel } from "@/components/panels/inquiry-panel";
import {
  ClientApiError,
  createMockClientApi,
  type InquiryAttachment,
  type InquirySummary,
} from "@/lib/client-api";
import { allRoutines, getRoutine } from "@/lib/content/routines";

const summary: InquirySummary = {
  code: "MG-DEMO-TEST-0001",
  category: "diet",
  status: "answered",
  aiConsent: false,
  createdAt: "2026-11-04T03:00:00.000Z",
  answeredAt: "2026-11-04T03:01:00.000Z",
  trainerId: "ai_honeyram",
  demo: true,
};
const attachments: InquiryAttachment[] = [
  {
    type: "diet",
    card: {
      title: "체험 식단표",
      rationale: "개인 계산 없이 표 구성을 확인하는 테스트 값입니다.",
      meals: [
        {
          meal: "lunch",
          foodName: "시연 식사",
          kcal: 100,
          carbG: 10,
          proteinG: 10,
          fatG: 2,
        },
      ],
      note: "테스트용 표이며 식사 권장이 아니에요.",
      demo: true,
    },
  },
  {
    type: "routine",
    card: {
      title: "체험 운동표",
      days: [
        {
          label: "테스트 1일",
          exercises: [
            {
              exerciseId: "leg_press",
              name: "레그 프레스 시연",
              sets: 2,
              reps: "10",
              restSec: 60,
            },
          ],
        },
      ],
      note: "테스트용 표이며 운동 처방이 아니에요.",
      demo: true,
    },
  },
];

describe("하니램봇 요청과 작성된 안내", () => {
  it.each(["online", "delayed", "offline"] as const)(
    "%s 연결 상태와 실제 외부 연결 없는 체험임을 함께 안내한다",
    async (status) => {
      const api = createMockClientApi({ latencyMs: 0 });
      vi.spyOn(api.inquiries, "availability").mockResolvedValue({
        status,
        queueDepth: 2,
        lastHeartbeatAt: null,
        autoPublish: false,
        demo: true,
      });
      render(
        <HoneyramPanel
          api={api}
          onNavigateToEquipment={vi.fn()}
          onRequestTrainer={vi.fn()}
        />,
      );
      await waitFor(() =>
        expect(screen.getByTestId("honeyram-availability")).toHaveTextContent(
          status === "online" ? "AI 답변 접수 가능" : "답변 준비 중(대기열)",
        ),
      );
      expect(screen.getByTestId("honeyram-availability")).toHaveTextContent(
        "내 요청 대기 2건",
      );
      expect(
        screen.getByText("체험 모드 · 외부 AI 서비스에 연결되지 않아요."),
      ).toBeInTheDocument();
    },
  );

  it.each([
    ["ai_honeyram", "식단 설계 요청", "diet_plan", "diet"],
    ["ai_honeyram_holo", "루틴 설계 요청", "routine_plan", "exercise"],
  ] as const)(
    "%s 설계 버튼은 명시적 클릭으로 문의 초안만 연다",
    (mode, button, requestType, category) => {
      const api = createMockClientApi({ latencyMs: 0 });
      const create = vi.spyOn(api.inquiries, "create");
      const onRequestTrainer = vi.fn();
      render(
        <HoneyramPanel
          api={api}
          mode={mode}
          onNavigateToEquipment={vi.fn()}
          onRequestTrainer={onRequestTrainer}
        />,
      );
      expect(onRequestTrainer).not.toHaveBeenCalled();
      expect(create).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: button }));
      expect(onRequestTrainer).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          category,
          trainerId: "ai_honeyram",
          meta: { trainerId: "ai_honeyram", requestType },
        }),
      );
      expect(create).not.toHaveBeenCalled();
      expect(screen.queryByText(/AI TRAINER/)).not.toBeInTheDocument();
      expect(
        screen.getByText(
          mode === "ai_honeyram_holo"
            ? "AI GUIDE · 유산소 Zone"
            : "AI GUIDE · 인포데스크",
        ),
      ).toBeInTheDocument();
      expect(screen.getByText("인포데스크 AI 안내 로봇")).toBeInTheDocument();
      expect(screen.getByText("실서비스 안내 예시")).toBeInTheDocument();
      expect(
        screen.getByText(
          "이 브라우저에만 저장하며 실제 답변을 전송하지 않아요.",
        ),
      ).toBeInTheDocument();
    },
  );

  it("44개 작성 루틴을 수준·목표·일수로 거르고 실제 exerciseId로 위치를 요청한다", () => {
    const api = createMockClientApi({ latencyMs: 0 });
    const navigate = vi.fn();
    render(
      <HoneyramPanel
        api={api}
        onNavigateToEquipment={navigate}
        onRequestTrainer={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "추천 루틴 보기" }));
    expect(allRoutines).toHaveLength(44);
    expect(screen.getAllByRole("button", { name: /^루틴 보기/ })).toHaveLength(
      44,
    );
    expect(
      screen.getAllByRole("button", { name: /^루틴 보기/ })[0],
    ).toHaveAccessibleName(
      `루틴 보기 ${allRoutines.find((routine) => routine.level === "novice")!.nameKo}`,
    );
    fireEvent.change(screen.getByLabelText("운동 수준"), {
      target: { value: "novice" },
    });
    fireEvent.change(screen.getByLabelText("운동 목표"), {
      target: { value: "health" },
    });
    fireEvent.change(screen.getByLabelText("주당 운동일"), {
      target: { value: "2" },
    });
    expect(screen.getAllByRole("button", { name: /^루틴 보기/ })).toHaveLength(
      1,
    );
    const routine = getRoutine("novice-health-2d")!;
    fireEvent.click(
      screen.getByRole("button", { name: `루틴 보기 ${routine.nameKo}` }),
    );
    expect(screen.getByLabelText("주차 선택")).toHaveValue("0");
    expect(navigate).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole("button", { name: /^위치 안내/ })[0]);
    expect(navigate).toHaveBeenCalledExactlyOnceWith(
      routine.weeks[0].sessions[0].exercises[0].exerciseId,
    );
  });
});

describe("PIN으로 보호하는 설계 요청", () => {
  it("외부 AI 처리에 동의하지 않고 사람의 답변을 명시적으로 선택해 접수한다", async () => {
    const api = createMockClientApi({ latencyMs: 0 });
    vi.spyOn(api.inquiries, "mine").mockResolvedValue([]);
    const create = vi
      .spyOn(api.inquiries, "create")
      .mockResolvedValue({ ...summary, status: "received" });
    render(
      <InquiryPanel
        api={api}
        initialCategory="diet"
        initialTrainerId="ai_honeyram"
        initialContent="사람의 답변을 요청하는 체험 문의입니다."
        initialMeta={{ requestType: "diet_plan" }}
      />,
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "PIN 설정으로 계속" }),
      ).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole("radio", { name: "관리자가 직접 답변" }));
    expect(
      screen.queryByRole("checkbox", {
        name: "외부 AI 처리에 동의합니다 (필수)",
      }),
    ).not.toBeInTheDocument();
    fireEvent.submit(screen.getByRole("form", { name: "고민 접수" }));
    fireEvent.change(screen.getByLabelText("열람 PIN (필수)"), {
      target: { value: "0123" },
    });
    fireEvent.change(screen.getByLabelText("열람 PIN 확인 (필수)"), {
      target: { value: "0123" },
    });
    fireEvent.submit(screen.getByRole("form", { name: "고민 접수" }));
    await waitFor(() =>
      expect(create).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          aiConsent: false,
          meta: { trainerId: "ai_honeyram", requestType: "diet_plan" },
        }),
      ),
    );
    expect(await screen.findByTestId("inquiry-receipt-code")).toHaveTextContent(
      summary.code,
    );
    expect(
      screen.queryByText(/AI가 답변을 작성 중이에요/),
    ).not.toBeInTheDocument();
  });

  it("추가 정보를 수집하고 PIN 확인 후에만 ai_honeyram 설계 요청을 접수한다", async () => {
    const api = createMockClientApi({ latencyMs: 0 });
    vi.spyOn(api.inquiries, "mine").mockResolvedValue([]);
    const create = vi.spyOn(api.inquiries, "create").mockResolvedValue({
      ...summary,
      status: "queued",
      aiConsent: true,
      answeredAt: undefined,
    });
    render(
      <InquiryPanel
        api={api}
        initialCategory="diet"
        initialTrainerId="ai_honeyram"
        initialContent="식단 설계를 요청하고 싶어요."
        initialMeta={{ requestType: "diet_plan" }}
      />,
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "PIN 설정으로 계속" }),
      ).toBeEnabled(),
    );
    fireEvent.change(screen.getByLabelText("키 (cm, 선택)"), {
      target: { value: "170" },
    });
    fireEvent.change(screen.getByLabelText("몸무게 (kg, 선택)"), {
      target: { value: "65" },
    });
    fireEvent.change(screen.getByLabelText("목표 (선택)"), {
      target: { value: "체험 목표" },
    });
    fireEvent.change(screen.getByLabelText("주당 운동 가능한 일수 (선택)"), {
      target: { value: "3" },
    });
    fireEvent.change(screen.getByLabelText("평소 식습관 (선택)"), {
      target: { value: "테스트용 식습관 메모" },
    });
    fireEvent.change(
      screen.getByLabelText("하루 운동 가능한 시간 (분, 선택)"),
      { target: { value: "40" } },
    );
    fireEvent.change(screen.getByLabelText("알레르기·식사 제한 (선택)"), {
      target: { value: "테스트용 제한 메모" },
    });
    expect(
      screen.getByRole("checkbox", {
        name: "외부 AI 처리에 동의합니다 (필수)",
      }),
    ).not.toBeChecked();
    fireEvent.submit(screen.getByRole("form", { name: "고민 접수" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "AI 답변을 요청하려면 외부 AI 처리에 따로 동의해 주세요.",
    );
    expect(screen.queryByLabelText("열람 PIN (필수)")).not.toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
    expect(
      screen.getByRole("link", { name: /^개인정보 처리방침/ }),
    ).toHaveAttribute("href", "/privacy");
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "외부 AI 처리에 동의합니다 (필수)",
      }),
    );
    fireEvent.submit(screen.getByRole("form", { name: "고민 접수" }));
    expect(create).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("열람 PIN (필수)"), {
      target: { value: "0123" },
    });
    fireEvent.change(screen.getByLabelText("열람 PIN 확인 (필수)"), {
      target: { value: "0123" },
    });
    fireEvent.submit(screen.getByRole("form", { name: "고민 접수" }));
    await waitFor(() =>
      expect(create).toHaveBeenCalledExactlyOnceWith({
        category: "diet",
        content: "식단 설계를 요청하고 싶어요.",
        pin: "0123",
        aiConsent: true,
        meta: {
          trainerId: "ai_honeyram",
          requestType: "diet_plan",
          heightCm: 170,
          weightKg: 65,
          goal: "체험 목표",
          availableDaysPerWeek: 3,
          availableMinutesPerDay: 40,
          eatingHabits: "테스트용 식습관 메모",
          dietaryRestrictions: "테스트용 제한 메모",
        },
      }),
    );
    expect(await screen.findByTestId("inquiry-receipt-code")).toHaveTextContent(
      summary.code,
    );
    expect(
      screen.getByText(/지금은 대기열이 있어 더 걸릴 수 있어요/),
    ).toBeInTheDocument();
  });

  it("PIN 확인 전 첨부 표를 숨기고 확인 후 두 종류를 읽을 수 있으며 다시 잠근다", async () => {
    const api = createMockClientApi({ latencyMs: 0 });
    vi.spyOn(api.inquiries, "mine").mockResolvedValue([summary]);
    const open = vi
      .spyOn(api.inquiries, "open")
      .mockImplementation(async ({ pin }) => {
        if (pin !== "0123")
          throw new ClientApiError("PIN_INVALID", "PIN을 다시 확인해 주세요.", {
            attemptsRemaining: 4,
          });
        return {
          ...summary,
          content: "PIN으로 가려야 하는 테스트 문의",
          answer: "PIN으로 가려야 하는 테스트 답변",
          attachments,
        };
      });
    const navigate = vi.fn();
    render(<InquiryPanel api={api} onNavigateToEquipment={navigate} />);
    fireEvent.click(
      await screen.findByRole("button", {
        name: `PIN으로 열기 ${summary.code}`,
      }),
    );
    expect(open).not.toHaveBeenCalled();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(
      screen.queryByText("PIN으로 가려야 하는 테스트 답변"),
    ).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("문의 열람 PIN (필수)"), {
      target: { value: "9999" },
    });
    fireEvent.submit(screen.getByRole("form", { name: "문의 PIN 열람" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "PIN을 다시 확인해 주세요.",
    );
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("문의 열람 PIN (필수)"), {
      target: { value: "0123" },
    });
    fireEvent.submit(screen.getByRole("form", { name: "문의 PIN 열람" }));
    const dietTable = await screen.findByRole("table", {
      name: "끼니별 식단과 영양 정보",
    });
    expect(
      within(dietTable).getByRole("columnheader", { name: "단백질" }),
    ).toBeInTheDocument();
    expect(
      within(dietTable).getByRole("rowheader", { name: /시연 식사/ }),
    ).toBeInTheDocument();
    const routineTable = screen.getByRole("table", {
      name: "테스트 1일 운동 루틴",
    });
    expect(
      within(routineTable).getByRole("columnheader", { name: "반복" }),
    ).toBeInTheDocument();
    expect(
      within(routineTable).getByRole("rowheader", { name: /레그 프레스 시연/ }),
    ).toBeInTheDocument();
    expect(navigate).not.toHaveBeenCalled();
    fireEvent.click(
      within(routineTable).getByRole("button", {
        name: "위치 안내 레그 프레스 시연",
      }),
    );
    expect(navigate).toHaveBeenCalledExactlyOnceWith("leg_press");
    expect(
      screen.getByText("일반 정보이며 의료적 조언이 아니에요."),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "내용 다시 잠그기" }));
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(
      screen.queryByText("PIN으로 가려야 하는 테스트 답변"),
    ).not.toBeInTheDocument();
  });

  it.each(["daily", "pending"] as const)(
    "하니램봇 %s 접수 한도를 표시하고 추가 접수를 막는다",
    async (limit) => {
      const api = createMockClientApi({ latencyMs: 0 });
      const create = vi.spyOn(api.inquiries, "create");
      vi.spyOn(api.inquiries, "mine").mockResolvedValue(
        Array.from({ length: limit === "daily" ? 2 : 3 }, (_, index) => ({
          ...summary,
          code: `DEMO-${index}`,
          status:
            limit === "daily" ? ("answered" as const) : ("received" as const),
          createdAt:
            limit === "daily"
              ? new Date().toISOString()
              : "2025-01-01T00:00:00Z",
        })),
      );
      render(
        <InquiryPanel
          api={api}
          initialCategory="diet"
          initialTrainerId="ai_honeyram"
          initialContent="체험 설계 요청 내용을 작성해요."
          initialMeta={{ requestType: "diet_plan" }}
        />,
      );
      expect(
        await screen.findByText(/접수 한도에 도달했어요/),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "PIN 설정으로 계속" }),
      ).toBeDisabled();
      fireEvent.submit(screen.getByRole("form", { name: "고민 접수" }));
      expect(create).not.toHaveBeenCalled();
      expect(
        screen.queryByLabelText("열람 PIN (필수)"),
      ).not.toBeInTheDocument();
    },
  );

  it("하니램봇 통증/부상 분류는 프리웨이트 트레이너로 확인 후 접수한다", async () => {
    const api = createMockClientApi({ latencyMs: 0 });
    vi.spyOn(api.inquiries, "mine").mockResolvedValue([]);
    const create = vi.spyOn(api.inquiries, "create").mockResolvedValue({
      ...summary,
      category: "pain",
      trainerId: "trainer_free",
    });
    render(
      <InquiryPanel
        api={api}
        initialCategory="exercise"
        initialTrainerId="ai_honeyram"
        initialContent="체험 문의를 남기고 안내를 확인해요."
        initialMeta={{ requestType: "routine_plan" }}
      />,
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "PIN 설정으로 계속" }),
      ).toBeEnabled(),
    );
    expect(
      screen.getByText("흉통·어지럼·급성 통증 등 응급 증상은 119/병원"),
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("문의 분류"), {
      target: { value: "pain" },
    });
    expect(
      screen.getByText(
        "통증/부상 문의는 프리웨이트 트레이너에게 직접 접수돼요.",
      ),
    ).toBeInTheDocument();
    fireEvent.submit(screen.getByRole("form", { name: "고민 접수" }));
    expect(create).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("열람 PIN (필수)"), {
      target: { value: "0123" },
    });
    fireEvent.change(screen.getByLabelText("열람 PIN 확인 (필수)"), {
      target: { value: "0123" },
    });
    fireEvent.submit(screen.getByRole("form", { name: "고민 접수" }));
    await waitFor(() =>
      expect(create).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          category: "pain",
          aiConsent: false,
          meta: { trainerId: "trainer_free" },
        }),
      ),
    );
  });
});

describe("AI 답변의 출처와 검토 상태", () => {
  it.each(["answered", "updated"] as const)(
    "%s여도 철회된 답변은 도착 알림에서 제외하고 미답변 한도에 포함한다",
    async (status) => {
      const api = createMockClientApi({ latencyMs: 0 });
      const create = vi.spyOn(api.inquiries, "create");
      vi.spyOn(api.inquiries, "mine").mockResolvedValue(
        Array.from({ length: 3 }, (_, index): InquirySummary => ({
          ...summary,
          code: `RETRACTED-${index}`,
          status,
          aiConsent: true,
          answerSource: "ai",
          reviewStatus: "retracted",
          createdAt: "2025-01-01T00:00:00Z",
        })),
      );
      render(<InquiryPanel api={api} initialTrainerId="ai_honeyram" />);
      expect(await screen.findAllByText("답변 검토 중 · 체험")).toHaveLength(3);
      expect(screen.queryByText(/답변 도착/)).not.toBeInTheDocument();
      expect(
        screen.queryByText(/답변이 도착했어요|답변이 업데이트됐어요/),
      ).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "새 문의 작성" }));
      expect(
        screen.getByText(/오늘 0\/2건 · 답변 대기 3\/3건/),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "PIN 설정으로 계속" }),
      ).toBeDisabled();
      fireEvent.submit(screen.getByRole("form", { name: "고민 접수" }));
      expect(create).not.toHaveBeenCalled();
    },
  );
  it.each([
    ["answered", "unreviewed", 1, true],
    ["updated", "edited", 2, true],
    ["reviewing", "unreviewed", 1, false],
    ["revoked", "retracted", 2, false],
    ["answered", "retracted", 1, false],
    ["updated", "retracted", 2, false],
  ] as const)(
    "%s 상태에서 게시 여부에 맞게 AI 배지·서버 면책·표를 제공한다",
    async (status, reviewStatus, version, visible) => {
      const api = createMockClientApi({ latencyMs: 0 });
      const aiSummary: InquirySummary = {
        ...summary,
        aiConsent: true,
        status,
        reviewStatus,
        answerSource: "ai",
        answerVersion: version,
        reviewerName: "체험 관리자",
      };
      vi.spyOn(api.inquiries, "mine").mockResolvedValue([aiSummary]);
      vi.spyOn(api.inquiries, "open").mockResolvedValue({
        ...aiSummary,
        content: "체험 문의 본문입니다.",
        answer: "서버에서 전달한 체험 답변 본문입니다.",
        attachments,
        disclaimer: "서버가 첨부한 테스트 면책 문구입니다.",
      });
      render(<InquiryPanel api={api} />);
      fireEvent.click(
        await screen.findByRole("button", {
          name: `PIN으로 열기 ${summary.code}`,
        }),
      );
      expect(
        screen.queryByTestId("inquiry-answer-badge"),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
      fireEvent.change(screen.getByLabelText("문의 열람 PIN (필수)"), {
        target: { value: "0123" },
      });
      fireEvent.submit(screen.getByRole("form", { name: "문의 PIN 열람" }));
      await screen.findByText("체험 문의 본문입니다.");
      if (visible) {
        const badge = screen.getByTestId("inquiry-answer-badge");
        expect(badge).toHaveTextContent("AI 작성 답변");
        expect(badge).toHaveTextContent(
          reviewStatus === "unreviewed"
            ? "관리자 검토 미검토"
            : "관리자 검토 검토됨 · 체험 관리자",
        );
        expect(badge).toHaveTextContent(/12:01/);
        expect(
          screen.getByTestId("inquiry-answer-disclaimer"),
        ).toHaveTextContent("서버가 첨부한 테스트 면책 문구입니다.");
        expect(screen.getAllByRole("table")).toHaveLength(2);
        if (version === 2)
          expect(
            screen.getByRole("heading", { name: "답변 업데이트됨 · v2" }),
          ).toBeInTheDocument();
      } else {
        expect(
          screen.getByRole("heading", { name: "답변 검토 중" }),
        ).toBeInTheDocument();
        expect(
          screen.queryByText("서버에서 전달한 체험 답변 본문입니다."),
        ).not.toBeInTheDocument();
        expect(screen.queryByRole("table")).not.toBeInTheDocument();
        expect(
          screen.queryByTestId("inquiry-answer-badge"),
        ).not.toBeInTheDocument();
      }
    },
  );
});
