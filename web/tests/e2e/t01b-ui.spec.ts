import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
test.use({ isMobile: false, deviceScaleFactor: 1 });
for (const width of [375, 768, 1024, 1440]) {
  test("T01b " + width + "px", async ({ page }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop-chromium",
      "별도 화면 크기 행렬",
    );
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: 1000 });
    const out = path.resolve("../docs/qa/T01b");
    await mkdir(out, { recursive: true });
    async function audit(name: string) {
      const results = await new AxeBuilder({ page }).analyze();
      await writeFile(
        path.join(out, name + "-" + width + "-axe.json"),
        JSON.stringify(
          {
            url: page.url(),
            viewport: { width, height: 1000 },
            violations: results.violations,
          },
          null,
          2,
        ),
      );
      expect(
        results.violations.filter((v) =>
          ["serious", "critical"].includes(v.impact || ""),
        ),
      ).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      await page.screenshot({
        path: path.join(out, name + "-" + width + ".png"),
        fullPage: true,
      });
    }
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await expect(
      page.getByRole("heading", {
        name: "처음이어도 괜찮아요. 천천히 둘러보세요.",
      }),
    ).toBeVisible();
    await audit("landing");
    await page
      .locator(".mg-entry")
      .screenshot({ path: path.join(out, "entry-" + width + ".png") });
    await page.getByLabel("닉네임", { exact: false }).fill("마음" + width);
    await page
      .getByLabel("비밀번호 (필수)", { exact: true })
      .fill("demo-password-123");
    await page
      .getByLabel("비밀번호 확인", { exact: false })
      .fill("demo-password-123");
    await page.getByRole("checkbox", { name: "만 14세 이상입니다" }).check();
    await page.getByRole("button", { name: "MIND GYM 입장하기" }).click();
    await expect(
      page.getByRole("heading", { name: "MIND GYM 가상 헬스장 미리보기" }),
    ).toBeAttached();
    await audit("hud");
    await page.getByRole("button", { name: "출석 열기", exact: true }).click();
    await expect(
      page.getByRole("dialog", { name: "출석", exact: true }),
    ).toBeVisible();
    await audit("attendance");
    await page.getByRole("button", { name: "출석 닫기" }).click();
    await page.getByRole("button", { name: "설정 열기" }).click();
    await audit("settings");
    await page.getByRole("button", { name: "로그아웃", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "다시 만나 반가워요." }),
    ).toBeVisible();
    await page.getByLabel("닉네임", { exact: false }).fill("마음" + width);
    await page
      .getByLabel("비밀번호 (필수)", { exact: true })
      .fill("demo-password-123");
    await page.getByRole("button", { name: "MIND GYM 입장하기" }).click();
    await expect(page.locator(".mg-hud")).toBeVisible();
    await page.goto("/dev/ui");
    await page.evaluate(() => document.fonts.ready);
    await audit("gallery");
    expect(errors).toEqual([]);
  });
}
