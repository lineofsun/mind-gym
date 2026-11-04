import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TurnstileField } from "@/components/ui/turnstile-field";

const script = vi.hoisted(() => ({
  props: null as null | {
    onLoad: () => void;
    onReady: () => void;
    onError: () => void;
    src: string;
  },
}));
vi.mock("next/script", () => ({
  default: (props: typeof script.props) => {
    script.props = props;
    return null;
  },
}));

type WidgetOptions = {
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": (code: string) => boolean;
  "timeout-callback": () => void;
};
const originalTurnstile = Object.getOwnPropertyDescriptor(window, "turnstile");
let options: WidgetOptions;
const widget = {
  render: vi.fn((_container: HTMLElement, value: WidgetOptions) => {
    options = value;
    return "test-widget";
  }),
  reset: vi.fn(),
  remove: vi.fn(),
};

beforeEach(() => {
  vi.clearAllMocks();
  script.props = null;
  Object.defineProperty(window, "turnstile", {
    configurable: true,
    value: widget,
  });
});
afterEach(() => {
  if (originalTurnstile)
    Object.defineProperty(window, "turnstile", originalTurnstile);
  else Reflect.deleteProperty(window, "turnstile");
});

function ready() {
  act(() => script.props!.onReady());
}

describe("Turnstile 가입 확인", () => {
  it("SDK 로딩 중 교체된 필드는 onLoad만 받아도 준비되며 이전 필드 콜백을 무시한다", () => {
    const previous = vi.fn();
    const first = render(
      <TurnstileField siteKey="public-test-key" onTokenChange={previous} />,
    );
    const pendingScript = script.props!;
    expect(widget.render).not.toHaveBeenCalled();
    first.unmount();
    const previousCalls = previous.mock.calls.length;
    const current = vi.fn();
    render(
      <TurnstileField siteKey="public-test-key" onTokenChange={current} />,
    );
    // Next ScriptCache's pending-load branch invokes onLoad, not onReady.
    act(() => script.props!.onLoad());
    expect(widget.render).toHaveBeenCalledTimes(1);
    act(() => options.callback("replacement-token"));
    expect(current).toHaveBeenLastCalledWith("replacement-token");
    act(() => {
      pendingScript.onLoad();
      pendingScript.onReady();
      pendingScript.onError();
      script.props!.onReady();
    });
    expect(previous).toHaveBeenCalledTimes(previousCalls);
    expect(widget.render).toHaveBeenCalledTimes(1);
    expect(current).toHaveBeenLastCalledWith("replacement-token");
    expect(screen.getByRole("status")).toHaveTextContent("완료");
  });

  it("공식 스크립트를 명시적으로 한 번 렌더하고 토큰은 부모에게만 전달한다", () => {
    const onTokenChange = vi.fn();
    render(
      <TurnstileField
        siteKey="public-test-key"
        onTokenChange={onTokenChange}
      />,
    );
    expect(script.props?.src).toBe(
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit",
    );
    expect(widget.render).not.toHaveBeenCalled();
    ready();
    ready();
    expect(widget.render).toHaveBeenCalledTimes(1);
    expect(widget.render.mock.calls[0][1]).toMatchObject({
      sitekey: "public-test-key",
      action: "signup",
      language: "ko",
      size: "compact",
      "response-field": false,
    });
    act(() => options.callback("test-token-not-for-logging"));
    expect(onTokenChange).toHaveBeenLastCalledWith(
      "test-token-not-for-logging",
    );
    expect(screen.getByRole("status")).toHaveTextContent("완료");
    expect(
      screen.queryByText("test-token-not-for-logging"),
    ).not.toBeInTheDocument();
  });

  it("만료 시 토큰을 즉시 비우고 같은 위젯을 재설정한다", async () => {
    const onTokenChange = vi.fn();
    render(
      <TurnstileField
        siteKey="public-test-key"
        onTokenChange={onTokenChange}
      />,
    );
    ready();
    act(() => options.callback("first-token"));
    await act(async () => options["expired-callback"]());
    expect(onTokenChange).toHaveBeenLastCalledWith(null);
    expect(widget.reset).toHaveBeenCalledExactlyOnceWith("test-widget");
    expect(screen.getByRole("status")).toHaveTextContent("시간이 지나");
  });

  it("위젯 오류를 처리하고 명시적 다시 확인 버튼으로만 재시도한다", () => {
    const onTokenChange = vi.fn();
    const onError = vi.fn();
    render(
      <TurnstileField
        siteKey="public-test-key"
        onTokenChange={onTokenChange}
        onError={onError}
      />,
    );
    ready();
    let handled = false;
    act(() => {
      handled = options["error-callback"]("internal-error-never-display");
    });
    expect(handled).toBe(true);
    expect(onTokenChange).toHaveBeenLastCalledWith(null);
    expect(widget.reset).not.toHaveBeenCalled();
    expect(
      screen.queryByText("internal-error-never-display"),
    ).not.toBeInTheDocument();
    expect(onError).toHaveBeenCalledWith(
      "보안 확인을 완료하지 못했어요. 다시 확인해 주세요.",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "보안 확인 다시 하기" }),
    );
    expect(widget.reset).toHaveBeenCalledExactlyOnceWith("test-widget");
  });

  it("스크립트 로드 실패는 토큰을 비우고 새로고침 안내를 제공한다", () => {
    const onTokenChange = vi.fn();
    render(
      <TurnstileField
        siteKey="public-test-key"
        onTokenChange={onTokenChange}
      />,
    );
    act(() => script.props!.onError());
    expect(widget.render).not.toHaveBeenCalled();
    expect(onTokenChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole("status")).toHaveTextContent("불러오지 못했어요");
    expect(
      screen.getByRole("button", { name: "페이지 새로고침" }),
    ).toBeEnabled();
  });

  it("언마운트는 위젯을 제거하고 오래된 콜백이 새 토큰을 전달하지 못한다", () => {
    const onTokenChange = vi.fn();
    const { unmount } = render(
      <TurnstileField
        siteKey="public-test-key"
        onTokenChange={onTokenChange}
      />,
    );
    ready();
    const oldCallback = options.callback;
    act(() => options.callback("old-token"));
    unmount();
    expect(widget.remove).toHaveBeenCalledExactlyOnceWith("test-widget");
    expect(onTokenChange).toHaveBeenLastCalledWith(null);
    const calls = onTokenChange.mock.calls.length;
    act(() => oldCallback("late-token"));
    expect(onTokenChange).toHaveBeenCalledTimes(calls);
  });

  it("콜백 변경은 위젯을 다시 만들지 않고 새 토큰 수신자를 사용한다", () => {
    const previous = vi.fn(),
      current = vi.fn();
    const { rerender } = render(
      <TurnstileField siteKey="public-test-key" onTokenChange={previous} />,
    );
    ready();
    rerender(
      <TurnstileField siteKey="public-test-key" onTokenChange={current} />,
    );
    act(() => options.callback("new-token"));
    expect(widget.render).toHaveBeenCalledTimes(1);
    expect(current).toHaveBeenLastCalledWith("new-token");
    expect(previous).not.toHaveBeenCalledWith("new-token");
  });
});
