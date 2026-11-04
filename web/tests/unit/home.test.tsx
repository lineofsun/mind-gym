import { fireEvent, render, screen } from "@testing-library/react";
import { useReducedMotion } from "@/lib/world/use-reduced-motion";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Home from "@/app/dev/smoke/page";

vi.mock("@/lib/world/use-reduced-motion", () => ({
  useReducedMotion: vi.fn(() => false),
}));
vi.mock("next/dynamic", () => ({
  default: () =>
    function SceneStub({ animate }: { animate: boolean }) {
      return <div data-testid="scene">{animate ? "playing" : "paused"}</div>;
    },
}));

beforeEach(() => {
  vi.mocked(useReducedMotion).mockReturnValue(false);
});

describe("홈 미리보기", () => {
  it("제목과 3D 장면의 텍스트 설명을 표시한다", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", { level: 1, name: "MIND GYM" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: /노란색 상자/ }),
    ).toBeInTheDocument();
  });

  it("회전을 멈추고 다시 재생할 수 있다", () => {
    render(<Home />);

    expect(screen.getByTestId("scene")).toHaveTextContent("playing");
    fireEvent.click(screen.getByRole("button", { name: "회전 멈추기" }));
    expect(screen.getByTestId("scene")).toHaveTextContent("paused");
    fireEvent.click(screen.getByRole("button", { name: "회전 재생" }));
    expect(screen.getByTestId("scene")).toHaveTextContent("playing");
  });

  it("운영체제의 동작 줄이기 설정이 있으면 회전하지 않는다", () => {
    vi.mocked(useReducedMotion).mockReturnValue(true);
    render(<Home />);

    expect(screen.getByTestId("scene")).toHaveTextContent("paused");
    expect(
      screen.getByRole("button", { name: "화면 움직임 줄이기 사용 중" }),
    ).toBeDisabled();
  });
});
