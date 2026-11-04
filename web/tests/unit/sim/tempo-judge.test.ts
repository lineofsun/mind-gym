import { describe, expect, it } from "vitest";
import { buildPhaseCycle } from "@/lib/sim/phase-cycle";
import { getSimSpec } from "@/lib/sim/spec-registry";
import {
  cycleAccuracy,
  deriveVerbs,
  emptyStats,
  FEEDBACK,
  formScore,
  judgeCadence,
  judgePhase,
  summaryTips,
  tempoAccuracy,
} from "@/lib/sim/tempo-judge";

describe("템포 판정기", () => {
  it("±20% 안이면 1, 비율 3배에서 0으로 선형 감소한다", () => {
    expect(tempoAccuracy(3, 3)).toBe(1);
    expect(tempoAccuracy(3.5, 3)).toBe(1);
    expect(tempoAccuracy(2.5, 3)).toBe(1);
    expect(tempoAccuracy(1.5, 3)).toBeCloseTo(0.442, 2);
    expect(tempoAccuracy(9, 3)).toBe(0);
    expect(tempoAccuracy(1, 3)).toBe(0);
    expect(tempoAccuracy(0, 3)).toBe(0);
    expect(tempoAccuracy(1, 0)).toBe(1);
  });

  it("스쿼트 이완 구간을 너무 빨리 내려오면 '천천히 내려오세요'를 돌려준다", () => {
    const spec = getSimSpec("back_squat");
    const cycle = buildPhaseCycle(spec);
    const verbs = deriveVerbs(spec);
    const eccentric = cycle.phases.find((p) => p.role === "eccentric")!;
    const fast = judgePhase({ phase: eccentric, actualSec: 1.2, rom: 1, verbs });
    expect(fast.verdict).toBe("fast");
    expect(fast.feedbackKo).toBe("너무 빨라요, 천천히 내려오세요");
    const perfect = judgePhase({ phase: eccentric, actualSec: 3.2, rom: 1, verbs });
    expect(perfect.verdict).toBe("perfect");
    expect(perfect.feedbackKo).toBe(FEEDBACK.perfect);
    const partial = judgePhase({ phase: eccentric, actualSec: 1, rom: 0.4, verbs });
    expect(partial.verdict).toBe("partial");
    expect(partial.feedbackKo).toBe("끝까지 내려오세요");
    expect(partial.accuracy).toBeLessThan(0.5);
  });

  it("정지 구간은 반동(목표의 절반 미만)과 긴 정지를 구분한다", () => {
    const cycle = buildPhaseCycle(getSimSpec("back_squat"));
    const verbs = deriveVerbs(getSimSpec("back_squat"));
    const bottom = cycle.phases.find((p) => p.role === "pause")!;
    expect(judgePhase({ phase: bottom, actualSec: 0.1, rom: 1, verbs, pauseSideKo: "하단" })).toMatchObject({
      verdict: "bounce",
      feedbackKo: "하단에서 잠깐 멈춰요 (0.5초)",
    });
    expect(judgePhase({ phase: bottom, actualSec: 0.5, rom: 1, verbs }).verdict).toBe("perfect");
    expect(judgePhase({ phase: bottom, actualSec: 3, rom: 1, verbs }).verdict).toBe("long_pause");
  });

  it("수축 구간 동사는 자막에서 뽑는다(밀어요·당겨요·일어나요)", () => {
    expect(deriveVerbs(getSimSpec("back_squat"))).toEqual({ concentric: "일어나요", eccentric: "내려오세요" });
    expect(deriveVerbs(getSimSpec("lat_pulldown")).concentric).toBe("당겨요");
    expect(deriveVerbs(getSimSpec("leg_press")).concentric).toBe("밀어요");
    expect(deriveVerbs(getSimSpec("leg_extension")).eccentric).toBe("내려오세요");
  });

  it("케이던스는 ±25% 안이면 '리듬이 좋아요'", () => {
    expect(judgeCadence(1.1, 1.1).feedbackKo).toBe(FEEDBACK.cadenceGood);
    expect(judgeCadence(0.6, 1.1).feedbackKo).toBe(FEEDBACK.cadenceFast);
    expect(judgeCadence(2.2, 1.1).feedbackKo).toBe(FEEDBACK.cadenceSlow);
  });

  it("자세 점수는 템포 60%·가동범위 25%·정지 15%로 합산한다", () => {
    const stats = emptyStats();
    expect(formScore(stats)).toBe(100);
    stats.attempted = 4;
    stats.completed = 3;
    stats.cycleAccuracies = [1, 1, 0.5, 0.5];
    stats.pauseCycles = 4;
    stats.pauseRespected = 2;
    // 0.6*0.75 + 0.25*0.75 + 0.15*0.5 = 0.7125
    expect(formScore(stats)).toBe(71);
    expect(cycleAccuracy([])).toBe(1);
  });

  it("요약 팁은 판정 통계와 출처 기반 안전 문구를 합쳐 최대 3개를 만든다", () => {
    const spec = getSimSpec("back_squat");
    const stats = emptyStats();
    stats.attempted = 5;
    stats.completed = 4;
    stats.verdictCounts.partial = 1;
    stats.verdictCounts.fast = 3;
    stats.verdictCounts.bounce = 2;
    const tips = summaryTips(spec, stats, deriveVerbs(spec));
    expect(tips).toHaveLength(3);
    expect(tips[0]).toContain("가동 범위");
    expect(tips[1]).toContain("3초");
    expect(tips.join(" ")).toContain("세이프티");

    const clean = emptyStats();
    clean.attempted = 5;
    clean.completed = 5;
    const good = summaryTips(spec, clean, deriveVerbs(spec));
    expect(good[0]).toContain("템포가 안정적");
  });
});
