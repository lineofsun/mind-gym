import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { InquiryPanel } from "@/components/panels/inquiry-panel";
import {
  ClientApiError,
  createMockClientApi,
  type InquiryDetail,
  type InquirySummary,
} from "@/lib/client-api";

const summary: InquirySummary = {
  code: "MG-UPDATES-TEST-0001",
  category: "exercise",
  status: "answered",
  aiConsent: false,
  createdAt: "2026-11-04T03:00:00.000Z",
  answeredAt: "2026-11-04T03:01:00.000Z",
  answerSource: "human",
  answerVersion: 1,
  reviewStatus: "reviewed",
  trainerId: "trainer_free",
  demo: true,
};
const detail: InquiryDetail = {
  ...summary,
  content: "테스트용 문의입니다. 개인 운동 처방을 요청하지 않습니다.",
  answer: "이전 답변 본문 테스트",
  attachments: [
    {
      type: "routine",
      card: {
        title: "이전 답변의 테스트 표",
        days: [
          {
            label: "테스트 일",
            exercises: [
              {
                exerciseId: "leg_press",
                name: "테스트 기구",
                sets: 1,
                reps: "1",
                restSec: 60,
              },
            ],
          },
        ],
        note: "검증용 예시입니다.",
        demo: true,
      },
    },
  ],
};
const retracted: InquirySummary = { ...summary, reviewStatus: "retracted" };

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (cause: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

function fixture() {
  const api = createMockClientApi({ latencyMs: 0 });
  const mine = vi.spyOn(api.inquiries, "mine").mockResolvedValue([summary]);
  const open = vi.spyOn(api.inquiries, "open").mockResolvedValue(detail);
  return { api, mine, open };
}

async function selectAndEnterPin() {
  fireEvent.click(
    await screen.findByRole("button", { name: `PIN으로 열기 ${summary.code}` }),
  );
  fireEvent.change(screen.getByLabelText("문의 열람 PIN (필수)"), {
    target: { value: "1234" },
  });
}

async function showAnswer() {
  await selectAndEnterPin();
  fireEvent.click(screen.getByRole("button", { name: "내용과 답변 열기" }));
  await screen.findByText(detail.answer!);
}

describe("문의 상태 구독 이후 PIN 열람 보호", () => {
  it.each(["opened", "pending"] as const)(
    "A 회수와 B 갱신 배치가 A의 %s 답변을 숨기고 두 목록 상태를 보존한다",
    async (state) => {
      const { api, open } = fixture();
      const pending = deferred<InquiryDetail>();
      if (state === "pending") open.mockReturnValueOnce(pending.promise);
      const { rerender } = render(<InquiryPanel api={api} />);
      if (state === "opened") await showAnswer();
      else {
        await selectAndEnterPin();
        fireEvent.click(
          screen.getByRole("button", { name: "내용과 답변 열기" }),
        );
      }
      rerender(
        <InquiryPanel
          api={api}
          latestUpdates={[
            { revision: 1, summary: retracted },
            {
              revision: 2,
              summary: {
                ...summary,
                code: "MG-B",
                status: "updated",
                answerVersion: 2,
              },
            },
          ]}
        />,
      );
      expect(screen.queryByText(detail.answer!)).not.toBeInTheDocument();
      expect(screen.getByLabelText("문의 열람 PIN (필수)")).toHaveValue("");
      expect(screen.getByRole("status")).toHaveTextContent(
        "이전 답변은 숨겼어요",
      );
      if (state === "pending") {
        await act(async () => {
          pending.resolve(detail);
          await pending.promise;
        });
        expect(screen.queryByText(detail.answer!)).not.toBeInTheDocument();
      }
      fireEvent.click(screen.getByRole("button", { name: "내 문의 목록" }));
      expect(screen.getByText(/^답변 검토 중/)).toBeInTheDocument();
      expect(screen.getByText(/^답변 업데이트됨 · v2/)).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "PIN으로 열기 MG-B" }),
      ).toBeInTheDocument();
      expect(open).toHaveBeenCalledTimes(1);
    },
  );

  it("다른 code의 높은 revision 뒤에도 새로 전달된 낮은 revision 회수를 처리한다", async () => {
    const { api } = fixture();
    const { rerender } = render(<InquiryPanel api={api} />);
    await showAnswer();
    const otherUpdate = { revision: 5, summary: { ...summary, code: "MG-B" } };
    rerender(<InquiryPanel api={api} latestUpdates={[otherUpdate]} />);
    expect(screen.getByText(detail.answer!)).toBeInTheDocument();
    rerender(
      <InquiryPanel
        api={api}
        latestUpdates={[otherUpdate, { revision: 4, summary: retracted }]}
        latestUpdate={{ revision: 3, summary }}
      />,
    );
    expect(screen.queryByText(detail.answer!)).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "이전 답변은 숨겼어요",
    );
  });

  it("회수된 동일 문의의 본문과 첨부를 즉시 잠그고 목록도 갱신한다", async () => {
    const { api, open } = fixture();
    const { rerender } = render(<InquiryPanel api={api} />);
    await showAnswer();
    expect(screen.getByText("이전 답변의 테스트 표")).toBeInTheDocument();
    rerender(
      <InquiryPanel
        api={api}
        latestUpdate={{ revision: 1, summary: retracted }}
      />,
    );
    expect(screen.queryByText(detail.answer!)).not.toBeInTheDocument();
    expect(screen.queryByText(detail.content)).not.toBeInTheDocument();
    expect(screen.queryByText("이전 답변의 테스트 표")).not.toBeInTheDocument();
    expect(screen.getByLabelText("문의 열람 PIN (필수)")).toHaveValue("");
    expect(screen.getByRole("status")).toHaveTextContent(
      "이전 답변은 숨겼어요",
    );
    expect(open).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "내 문의 목록" }));
    expect(screen.getByText(/^답변 검토 중/)).toBeInTheDocument();
    expect(screen.queryByText(/답변 도착/)).not.toBeInTheDocument();
  });

  it.each(["success", "error"] as const)(
    "변경 이전 PIN 열람의 늦은 %s 응답을 무시한다",
    async (result) => {
      const { api, open } = fixture();
      const pending = deferred<InquiryDetail>();
      open.mockReturnValueOnce(pending.promise);
      const { rerender } = render(<InquiryPanel api={api} />);
      await selectAndEnterPin();
      fireEvent.click(screen.getByRole("button", { name: "내용과 답변 열기" }));
      expect(open).toHaveBeenCalledTimes(1);
      rerender(
        <InquiryPanel
          api={api}
          latestUpdate={{ revision: 1, summary: retracted }}
        />,
      );
      await act(async () => {
        if (result === "success") pending.resolve(detail);
        else
          pending.reject(
            new ClientApiError("PIN_INVALID", "오래된 PIN 오류", {
              attemptsRemaining: 3,
            }),
          );
        await pending.promise.catch(() => undefined);
      });
      expect(screen.queryByText(detail.answer!)).not.toBeInTheDocument();
      expect(screen.queryByText("오래된 PIN 오류")).not.toBeInTheDocument();
      expect(screen.getByRole("status")).toHaveTextContent(
        "이전 답변은 숨겼어요",
      );
      expect(screen.getByLabelText("문의 열람 PIN (필수)")).toHaveValue("");
      expect(
        screen.getByRole("button", { name: "내용과 답변 열기" }),
      ).toBeEnabled();
    },
  );

  it("새 버전 알림에 본문이 섞여도 주입하지 않고 새 PIN 확인을 요구한다", async () => {
    const { api, open } = fixture();
    const { rerender } = render(<InquiryPanel api={api} />);
    await showAnswer();
    const updated: InquiryDetail = {
      ...detail,
      status: "updated",
      answerVersion: 2,
      answer: "새 버전 답변 테스트",
    };
    rerender(
      <InquiryPanel
        api={api}
        latestUpdate={{ revision: 2, summary: updated }}
      />,
    );
    expect(screen.queryByText(detail.answer!)).not.toBeInTheDocument();
    expect(screen.queryByText(updated.answer!)).not.toBeInTheDocument();
    open.mockResolvedValueOnce(updated);
    fireEvent.change(screen.getByLabelText("문의 열람 PIN (필수)"), {
      target: { value: "1234" },
    });
    fireEvent.click(screen.getByRole("button", { name: "내용과 답변 열기" }));
    await screen.findByText(updated.answer!);
    expect(open).toHaveBeenCalledTimes(2);
    rerender(
      <InquiryPanel
        api={api}
        latestUpdate={{ revision: 2, summary: updated }}
      />,
    );
    expect(screen.getByText(updated.answer!)).toBeInTheDocument();
  });

  it("다른 문의의 갱신은 현재 열린 문의를 잠그지 않는다", async () => {
    const { api, open } = fixture();
    const { rerender } = render(<InquiryPanel api={api} />);
    await showAnswer();
    rerender(
      <InquiryPanel
        api={api}
        latestUpdate={{
          revision: 1,
          summary: { ...retracted, code: "MG-OTHER" },
        }}
      />,
    );
    expect(screen.getByText(detail.answer!)).toBeInTheDocument();
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("같은 문의를 열었던 뒤 새 문의를 작성 중이면 작성 PIN과 내용은 유지한다", async () => {
    const { api } = fixture();
    const create = vi.spyOn(api.inquiries, "create");
    const { rerender } = render(<InquiryPanel api={api} />);
    await showAnswer();
    fireEvent.click(screen.getByRole("button", { name: "내 문의 목록" }));
    fireEvent.click(screen.getByRole("button", { name: "새 문의 작성" }));
    fireEvent.change(screen.getByLabelText("문의 내용 (필수)"), {
      target: { value: "작성 중인 새 문의를 그대로 유지합니다." },
    });
    fireEvent.click(screen.getByRole("button", { name: "PIN 설정으로 계속" }));
    fireEvent.change(screen.getByLabelText("열람 PIN (필수)"), {
      target: { value: "5678" },
    });
    fireEvent.change(screen.getByLabelText("열람 PIN 확인 (필수)"), {
      target: { value: "5678" },
    });
    rerender(
      <InquiryPanel
        api={api}
        latestUpdate={{ revision: 1, summary: retracted }}
      />,
    );
    expect(screen.getByLabelText("열람 PIN (필수)")).toHaveValue("5678");
    expect(screen.getByLabelText("열람 PIN 확인 (필수)")).toHaveValue("5678");
    expect(create).not.toHaveBeenCalled();
  });

  it("하니 요청 작성 내용과 별도 동의는 상태 알림으로 초기화되지 않는다", async () => {
    const { api, mine } = fixture();
    mine.mockResolvedValue([]);
    const props = {
      api,
      initialCategory: "diet" as const,
      initialTrainerId: "ai_honeyram",
      initialContent: "작성 중인 식단 요청 테스트입니다.",
    };
    const { rerender } = render(<InquiryPanel {...props} />);
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "PIN 설정으로 계속" }),
      ).toBeEnabled(),
    );
    fireEvent.click(screen.getByLabelText("외부 AI 처리에 동의합니다 (필수)"));
    rerender(
      <InquiryPanel
        {...props}
        latestUpdate={{ revision: 1, summary: retracted }}
      />,
    );
    expect(
      screen.getByLabelText("외부 AI 처리에 동의합니다 (필수)"),
    ).toBeChecked();
    expect(screen.getByLabelText("문의 내용 (필수)")).toHaveValue(
      props.initialContent,
    );
  });

  it.each(["initial", "refresh"] as const)(
    "늦은 %s 목록 응답은 나중에 받은 회수 알림을 덮어쓰지 않는다",
    async (request) => {
      const { api, mine } = fixture();
      const pending = deferred<InquirySummary[]>();
      if (request === "initial") mine.mockReturnValueOnce(pending.promise);
      const { rerender } = render(<InquiryPanel api={api} />);
      if (request === "refresh") {
        await screen.findByRole("button", {
          name: `PIN으로 열기 ${summary.code}`,
        });
        mine.mockReturnValueOnce(pending.promise);
        fireEvent.click(
          screen.getByRole("button", { name: "문의 목록 새로고침" }),
        );
      }
      rerender(
        <InquiryPanel
          api={api}
          latestUpdate={{ revision: 1, summary: retracted }}
        />,
      );
      await act(async () => {
        pending.resolve([summary]);
        await pending.promise;
      });
      expect(screen.getByText(/^답변 검토 중/)).toBeInTheDocument();
      expect(screen.queryByText(/답변 도착/)).not.toBeInTheDocument();
    },
  );
});
