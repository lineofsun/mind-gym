// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import {
  NPC_UI_EVENT,
  parseNpcUiAction,
  resolveNpcUiAction,
  subscribeNpcUiActions,
} from "../../lib/npc-ui-bridge.ts";

describe("T07 NPC 이벤트 검사", () => {
  it.each([
    null,
    undefined,
    42,
    "inquiry",
    [],
    {},
    { type: "other" },
    { type: "inquiry", npcId: "trainer_lower" },
    { type: "inquiry", npcId: "unknown", category: "diet" },
    { type: "inquiry", npcId: "trainer_lower", category: "diet_plan" },
    { type: "inquiry", npcId: "trainer_lower", category: { value: "diet" } },
    { type: "talk", npcId: "trainer_lower " },
    { type: "talk", npcId: ["trainer_lower"] },
    { type: "honeyram", action: "chatStream" },
    { type: "honeyram", action: "tour", npcId: "trainer_upper" },
    { type: "classReminder", npcId: "trainer_free" },
  ])("잘못된 detail %j는 화면을 열지 않는다", (detail) => {
    expect(parseNpcUiAction(detail)).toBeNull();
    expect(resolveNpcUiAction(detail)).toBeNull();
  });

  it("상속된 계약 필드와 예외를 던지는 속성을 무시한다", () => {
    expect(
      parseNpcUiAction(Object.create({ type: "talk", npcId: "trainer_yoga" })),
    ).toBeNull();
    const broken = {
      type: "inquiry",
      npcId: "trainer_lower",
      get category() {
        throw new Error("bad event");
      },
    };
    expect(parseNpcUiAction(broken)).toBeNull();
  });

  it("PIN·동의·본문 등 추가 필드를 초안으로 전달하지 않는다", () => {
    const detail = {
      type: "inquiry",
      npcId: "trainer_upper",
      category: "exercise",
      aiConsent: true,
      pin: "1234",
      content: "이벤트에 붙은 신뢰하지 않는 내용",
      meta: { trainerId: "ai_honeyram" },
    };
    const parsed = parseNpcUiAction(detail);
    expect(parsed).toEqual({
      type: "inquiry",
      npcId: "trainer_upper",
      category: "exercise",
    });
    expect(parsed).not.toBe(detail);
    expect(resolveNpcUiAction(detail)).toEqual({
      type: "inquiry",
      draft: { trainerId: "trainer_upper", category: "exercise", content: "" },
    });
  });
});

describe("NPC 행동을 패널 경로로 변환", () => {
  it.each([
    "trainer_lower",
    "trainer_upper",
    "trainer_free",
    "trainer_yoga",
  ] as const)("%s의 일반 문의는 해당 담당자를 보존한다", (npcId) => {
    expect(
      resolveNpcUiAction({ type: "inquiry", npcId, category: "diet" }),
    ).toEqual({
      type: "inquiry",
      draft: { category: "diet", trainerId: npcId, content: "" },
    });
  });

  it.each([
    "trainer_lower",
    "trainer_yoga",
    "ai_honeyram",
    "ai_honeyram_holo",
  ] as const)(
    "%s의 통증 문의는 사람 프리웨이트 담당자에게 연결한다",
    (npcId) => {
      expect(
        resolveNpcUiAction({ type: "inquiry", npcId, category: "pain" }),
      ).toEqual({
        type: "inquiry",
        draft: { category: "pain", trainerId: "trainer_free", content: "" },
      });
    },
  );

  it.each(["trainer_yoga", "ai_honeyram", "ai_honeyram_holo"] as const)(
    "%s의 유산소 문의도 사람 프리웨이트 담당자에게 연결한다",
    (npcId) => {
      expect(
        resolveNpcUiAction({ type: "inquiry", npcId, category: "cardio" }),
      ).toEqual({
        type: "inquiry",
        draft: { category: "cardio", trainerId: "trainer_free", content: "" },
      });
    },
  );

  it.each([
    ["diet_plan", "diet"],
    ["routine_plan", "exercise"],
  ] as const)(
    "%s은 제출·동의 없이 확인 가능한 초안으로만 변환한다",
    (action, category) => {
      const route = resolveNpcUiAction({
        type: "honeyram",
        action,
        npcId: "ai_honeyram_holo",
        aiConsent: true,
      });
      expect(route).toMatchObject({
        type: "inquiry",
        draft: {
          category,
          trainerId: "ai_honeyram",
          meta: { trainerId: "ai_honeyram", requestType: action },
        },
      });
      if (route?.type !== "inquiry") throw new Error("inquiry route missing");
      expect(route.draft.content.length).toBeGreaterThanOrEqual(10);
      expect(route.draft).not.toHaveProperty("aiConsent");
      expect(route.draft).not.toHaveProperty("pin");
    },
  );

  it.each(["routines", "tour", "faq"] as const)(
    "현재 T07 %s 메뉴 계약을 해당 하위 화면으로 직접 연결한다",
    (action) => {
      expect(resolveNpcUiAction({ type: "honeyram", action })).toEqual({
        type: "honeyram",
        mode: "ai_honeyram",
        view: action,
      });
      expect(
        resolveNpcUiAction({
          type: "honeyram",
          action,
          npcId: "ai_honeyram_holo",
        }),
      ).toEqual({ type: "honeyram", mode: "ai_honeyram_holo", view: action });
    },
  );

  it("사람 대화는 대화 경로를 유지하고 하니램봇 대화는 안내 프로필을 연다", () => {
    expect(resolveNpcUiAction({ type: "talk", npcId: "trainer_yoga" })).toEqual(
      { type: "talk", npcId: "trainer_yoga" },
    );
    expect(
      resolveNpcUiAction({ type: "talk", npcId: "ai_honeyram_holo" }),
    ).toEqual({ type: "honeyram", mode: "ai_honeyram_holo", view: "profile" });
  });

  it("축약 계약과 실제 T07 클래스 알림 계약을 같은 요가 알림 의도로 정규화한다", () => {
    expect(resolveNpcUiAction({ type: "classReminder" })).toEqual({
      type: "classReminder",
      npcId: "trainer_yoga",
    });
    expect(
      resolveNpcUiAction({ type: "classReminder", npcId: "trainer_yoga" }),
    ).toEqual({ type: "classReminder", npcId: "trainer_yoga" });
  });
});

describe("NPC DOM 이벤트 구독", () => {
  it("window 없는 서버에서는 import·기본 구독·해제가 안전하다", () => {
    expect(typeof window).toBe("undefined");
    const onRoute = vi.fn();
    const stop = subscribeNpcUiActions(onRoute);
    expect(() => {
      stop();
      stop();
    }).not.toThrow();
    expect(onRoute).not.toHaveBeenCalled();
  });

  it("오직 올바른 이벤트를 전달하고 해제 뒤 호출하지 않는다", () => {
    const target = new EventTarget();
    const onRoute = vi.fn();
    const stop = subscribeNpcUiActions(onRoute, target);
    target.dispatchEvent(
      new CustomEvent("mind-gym:npc-action", {
        detail: { type: "talk", npcId: "trainer_lower" },
      }),
    );
    target.dispatchEvent(new Event(NPC_UI_EVENT));
    target.dispatchEvent(
      new CustomEvent(NPC_UI_EVENT, {
        detail: { type: "talk", npcId: "unknown" },
      }),
    );
    expect(onRoute).not.toHaveBeenCalled();
    target.dispatchEvent(
      new CustomEvent(NPC_UI_EVENT, {
        detail: { type: "talk", npcId: "trainer_lower" },
      }),
    );
    expect(onRoute).toHaveBeenCalledExactlyOnceWith({
      type: "talk",
      npcId: "trainer_lower",
    });
    stop();
    stop();
    target.dispatchEvent(
      new CustomEvent(NPC_UI_EVENT, {
        detail: { type: "honeyram", action: "faq" },
      }),
    );
    expect(onRoute).toHaveBeenCalledTimes(1);
  });

  it("React 재마운트에서 이전 구독을 남기지 않으며 유효한 반복 클릭은 전달한다", () => {
    const target = new EventTarget();
    const onRoute = vi.fn();
    const firstStop = subscribeNpcUiActions(onRoute, target);
    firstStop();
    const secondStop = subscribeNpcUiActions(onRoute, target);
    const detail = { type: "honeyram", action: "routines" };
    target.dispatchEvent(new CustomEvent(NPC_UI_EVENT, { detail }));
    target.dispatchEvent(new CustomEvent(NPC_UI_EVENT, { detail }));
    expect(onRoute).toHaveBeenCalledTimes(2);
    secondStop();
  });

  it("명시적인 null target은 이벤트를 구독하지 않는다", () => {
    const onRoute = vi.fn();
    expect(() => subscribeNpcUiActions(onRoute, null)()).not.toThrow();
    expect(onRoute).not.toHaveBeenCalled();
  });
});
