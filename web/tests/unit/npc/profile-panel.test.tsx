import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NpcProfilePanel } from "../../../components/npc/profile-panel";
import { profileById } from "../../../lib/npc/profiles";

vi.mock("../../../components/npc/npc-context", () => ({
  useNpc: () => ({ store: { setState: vi.fn() } }),
}));
afterEach(cleanup);

describe("T18 트레이너 텍스트 프로필", () => {
  it("실제 이력 문구를 보존하고 전체 문구를 title로 제공한다", () => {
    const profile = profileById.trainer_lower;
    render(<NpcProfilePanel profile={profile} close={vi.fn()} />);
    for (const career of profile.careers) {
      expect(screen.getByText(career)).toHaveAttribute("title", career);
    }
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
  it.each(["trainer_yoga", "ai_honeyram", "ai_honeyram_holo"] as const)(
    "%s의 초상 카드를 없애고 빈 이력 제목도 숨긴다",
    (id) => {
      const profile = profileById[id];
      render(<NpcProfilePanel profile={profile} close={vi.fn()} />);
      expect(screen.queryByRole("img")).not.toBeInTheDocument();
      expect(screen.queryByText("이력 준비 중")).not.toBeInTheDocument();
      if (!profile.careers.length || id === "trainer_yoga")
        expect(
          screen.queryByRole("heading", { name: "이력" }),
        ).not.toBeInTheDocument();
    },
  );
});
