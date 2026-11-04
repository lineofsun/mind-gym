// @vitest-environment node
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { authenticateBotToken } from "../../lib/server/bot-auth.ts";

const raw = "test_" + "x".repeat(40);
const token = { id:"test-bridge",hash:createHash("sha256").update(raw).digest("hex"),scopes:["bot:jobs"] };
describe("봇 토큰 스코프와 회전", () => {
  it("알려진 해시와 작업 스코프만 허용한다", () => {
    expect(authenticateBotToken(`Bearer ${raw}`,[token]).id).toBe("test-bridge");
    expect(() => authenticateBotToken(null,[token])).toThrow();
    expect(() => authenticateBotToken(`Bearer ${"y".repeat(40)}`,[token])).toThrow();
    expect(() => authenticateBotToken(`Bearer ${raw}`,[{...token,scopes:["bot:read"]}])).toThrow();
  });
  it("폐기 토큰은 목록 제거로 즉시 무효화된다", () => {
    const newer = "new_"+"z".repeat(40);
    const rotated = {...token,id:"rotated",hash:createHash("sha256").update(newer).digest("hex")};
    expect(authenticateBotToken(`Bearer ${newer}`,[token,rotated]).id).toBe("rotated");
    expect(() => authenticateBotToken(`Bearer ${raw}`,[rotated])).toThrow();
  });
});
