import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  RecoveryCodeForm,
  RecoveryCodeNotice,
} from "@/components/panels/recovery-code-panel";

const code = "aB_1-cD2eF34";
const originalClipboard = Object.getOwnPropertyDescriptor(
  navigator,
  "clipboard",
);

afterEach(() => {
  vi.restoreAllMocks();
  if (originalClipboard)
    Object.defineProperty(navigator, "clipboard", originalClipboard);
  else Reflect.deleteProperty(navigator, "clipboard");
});

function mockClipboard(writeText: (value: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
}

function fillRecoveryForm() {
  fireEvent.change(screen.getByLabelText("닉네임", { exact: false }), {
    target: { value: "마음운동" },
  });
  fireEvent.change(screen.getByLabelText("복구 코드", { exact: false }), {
    target: { value: code },
  });
  fireEvent.change(
    screen.getByLabelText("새 비밀번호 (필수)", { exact: true }),
    { target: { value: "new-password-123" } },
  );
  fireEvent.change(
    screen.getByLabelText("새 비밀번호 확인", { exact: false }),
    { target: { value: "new-password-123" } },
  );
}

describe("복구 코드 일회성 안내", () => {
  it("저장 확인 전 닫기와 Escape를 막고 확인 후에만 호스트에 완료를 알린다", () => {
    const onDone = vi.fn();
    render(<RecoveryCodeNotice code={code} onDone={onDone} />);
    const dialog = screen.getByRole("dialog", {
      name: "복구 코드를 저장해 주세요",
    });
    expect(screen.getByRole("button", { name: "저장했어요" })).toBeDisabled();
    fireEvent.click(
      screen.getByRole("button", { name: "복구 코드를 저장해 주세요 닫기" }),
    );
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(onDone).not.toHaveBeenCalled();
    expect(dialog).toBeVisible();
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "복구 코드를 안전한 곳에 저장했어요",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "저장했어요" }));
    expect(onDone).toHaveBeenCalledExactlyOnceWith();
  });

  it("코드를 그대로 복사하며 저장소에는 쓰지 않는다", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    mockClipboard(writeText);
    const storageWrite = vi.spyOn(Storage.prototype, "setItem");
    render(<RecoveryCodeNotice code={code} onDone={vi.fn()} />);
    const input = screen.getByLabelText("나의 복구 코드") as HTMLInputElement;
    expect(input).toHaveValue(code);
    expect(input).toHaveAttribute("readonly");
    fireEvent.click(screen.getByRole("button", { name: "코드 복사" }));
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledExactlyOnceWith(code),
    );
    expect(await screen.findByRole("status")).toHaveTextContent("복사했어요");
    expect(storageWrite).not.toHaveBeenCalled();
  });

  it("복사 실패 시 직접 선택을 안내하고 오류 원문을 노출하지 않는다", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error(`private ${code}`));
    mockClipboard(writeText);
    render(<RecoveryCodeNotice code={code} onDone={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "코드 복사" }));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("직접 복사"),
    );
    expect(screen.queryByText(`private ${code}`)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "저장했어요" })).toBeDisabled();
  });

  it("교체된 복구 코드는 저장 확인을 다시 받는다", () => {
    const onDone = vi.fn();
    const { rerender } = render(
      <RecoveryCodeNotice code={code} onDone={onDone} />,
    );
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "복구 코드를 안전한 곳에 저장했어요",
      }),
    );
    rerender(<RecoveryCodeNotice code="Z9y8X7w6V5u4" onDone={onDone} />);
    expect(
      screen.getByRole("checkbox", {
        name: "복구 코드를 안전한 곳에 저장했어요",
      }),
    ).not.toBeChecked();
    expect(screen.getByRole("button", { name: "저장했어요" })).toBeDisabled();
    expect(screen.getByLabelText("나의 복구 코드")).toHaveValue("Z9y8X7w6V5u4");
  });
});

describe("비밀번호 재설정 폼", () => {
  it("닉네임·12자리 코드·새 비밀번호 불일치를 네트워크 호출 전에 거절한다", async () => {
    const recover = vi.fn();
    render(
      <RecoveryCodeForm
        recover={recover}
        onRecovered={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "비밀번호 재설정" }));
    expect(screen.getAllByRole("alert").length).toBeGreaterThan(0);
    fillRecoveryForm();
    fireEvent.change(screen.getByLabelText("복구 코드", { exact: false }), {
      target: { value: "12345678901!" },
    });
    fireEvent.change(
      screen.getByLabelText("새 비밀번호 확인", { exact: false }),
      { target: { value: "different-password" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "비밀번호 재설정" }));
    expect(
      screen.getByText("복구 코드는 영문·숫자·밑줄·하이픈 12자리예요."),
    ).toBeVisible();
    expect(screen.getByText("두 비밀번호가 같지 않아요.")).toBeVisible();
    expect(recover).not.toHaveBeenCalled();
  });

  it("대소문자와 기호를 보존해 재설정하고 성공 시 입력을 지운 뒤 알린다", async () => {
    const recover = vi.fn().mockResolvedValue(undefined);
    const onRecovered = vi.fn();
    render(
      <RecoveryCodeForm
        recover={recover}
        onRecovered={onRecovered}
        onCancel={vi.fn()}
      />,
    );
    fillRecoveryForm();
    fireEvent.click(screen.getByRole("button", { name: "비밀번호 재설정" }));
    await waitFor(() => expect(onRecovered).toHaveBeenCalledExactlyOnceWith());
    expect(recover).toHaveBeenCalledExactlyOnceWith({
      nickname: "마음운동",
      recoveryCode: code,
      password: "new-password-123",
    });
    expect(screen.getByLabelText("복구 코드", { exact: false })).toHaveValue(
      "",
    );
    expect(
      screen.getByLabelText("새 비밀번호 (필수)", { exact: true }),
    ).toHaveValue("");
  });

  it("재설정 중 중복 제출과 취소를 막는다", async () => {
    let finish!: () => void;
    const recover = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const onCancel = vi.fn();
    render(
      <RecoveryCodeForm
        recover={recover}
        onRecovered={vi.fn()}
        onCancel={onCancel}
      />,
    );
    fillRecoveryForm();
    const button = screen.getByRole("button", { name: "비밀번호 재설정" });
    fireEvent.click(button);
    fireEvent.submit(button.closest("form")!);
    expect(
      screen.getByRole("button", { name: "로그인으로 돌아가기" }),
    ).toBeDisabled();
    expect(recover).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    await act(async () => finish());
  });

  it("실패하면 입력을 유지하고 민감한 오류 원문 대신 고정 안내를 보여 준다", async () => {
    const recover = vi
      .fn()
      .mockRejectedValue(new Error(`private ${code} new-password-123`));
    const onRecovered = vi.fn();
    render(
      <RecoveryCodeForm
        recover={recover}
        onRecovered={onRecovered}
        onCancel={vi.fn()}
      />,
    );
    fillRecoveryForm();
    fireEvent.click(screen.getByRole("button", { name: "비밀번호 재설정" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("연결을 확인");
    expect(screen.queryByText(/private/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("복구 코드", { exact: false })).toHaveValue(
      code,
    );
    expect(
      screen.getByLabelText("새 비밀번호 (필수)", { exact: true }),
    ).toHaveValue("new-password-123");
    expect(onRecovered).not.toHaveBeenCalled();
  });

  it("요청 제한은 한국어로 안내하고 취소할 때 입력을 지운다", async () => {
    const recover = vi.fn().mockRejectedValue({ code: "RATE_LIMITED" });
    const onCancel = vi.fn();
    render(
      <RecoveryCodeForm
        recover={recover}
        onRecovered={vi.fn()}
        onCancel={onCancel}
      />,
    );
    fillRecoveryForm();
    fireEvent.click(screen.getByRole("button", { name: "비밀번호 재설정" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("요청이 많아요");
    fireEvent.click(
      screen.getByRole("button", { name: "로그인으로 돌아가기" }),
    );
    expect(onCancel).toHaveBeenCalledExactlyOnceWith();
    expect(screen.getByLabelText("복구 코드", { exact: false })).toHaveValue(
      "",
    );
  });
});
