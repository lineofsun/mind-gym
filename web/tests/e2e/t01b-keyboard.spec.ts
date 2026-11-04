import { expect, test, type Locator } from "@playwright/test";

async function expectTouchTargets(scope: Locator) {
  const targets = await scope
    .locator(
      'button:not([disabled]), a[href], input:not([type="radio"]), .mg-segment',
    )
    .evaluateAll((elements) =>
      elements
        .filter((element) => {
          const rect = element.getBoundingClientRect();
          return (
            rect.width > 0 &&
            rect.height > 0 &&
            getComputedStyle(element).visibility !== "hidden"
          );
        })
        .map((element) => {
          const rect = element.getBoundingClientRect();
          return {
            label:
              element.getAttribute("aria-label") ||
              element.textContent?.trim() ||
              element.getAttribute("id") ||
              element.tagName,
            width: rect.width,
            height: rect.height,
          };
        }),
    );

  expect(targets.length).toBeGreaterThan(0);
  expect(
    targets.filter((target) => target.width < 44 || target.height < 44),
    "모든 조작 영역은 가로·세로 44px 이상이어야 해요.",
  ).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/dev/ui");
  await page.evaluate(() => document.fonts.ready);
  await expect(
    page.getByRole("heading", { name: "사용하기 편한 작은 도구들" }),
  ).toBeVisible();
});

test("대화상자는 키보드 초점을 가두고 Esc로 시작 버튼에 돌아간다", async ({
  page,
}) => {
  const trigger = page.getByRole("button", { name: "대화상자 열기" });
  await trigger.focus();
  await trigger.press("Enter");

  const dialog = page.getByRole("dialog", { name: "대화상자 예시" });
  const close = dialog.getByRole("button", { name: "대화상자 예시 닫기" });
  const confirm = dialog.getByRole("button", { name: "확인했어요" });
  await expect(dialog).toBeVisible();
  await expect(close).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(confirm).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await expectTouchTargets(dialog);

  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test("바텀시트 높이를 키보드로 바꾸고 25%에서도 입력에 접근한다", async ({
  page,
}) => {
  const trigger = page.getByRole("button", { name: "바텀시트 열기" });
  await trigger.focus();
  await trigger.press("Enter");
  const sheet = page.getByRole("dialog", { name: "내 기록 패널" });
  const grip = sheet.getByRole("button", { name: /^패널 높이 조절/ });

  async function expectSnap(percent: number) {
    await expect(
      sheet.getByRole("button", { name: `${percent}%`, exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect
      .poll(() =>
        sheet.evaluate(
          (element, expected) =>
            Math.abs(
              element.getBoundingClientRect().height -
                (window.innerHeight * expected) / 100,
            ),
          percent,
        ),
      )
      .toBeLessThanOrEqual(2);
  }

  await expect(grip).toBeFocused();
  await expectSnap(60);
  await grip.press("Enter");
  await expectSnap(95);
  await grip.press("Space");
  await expectSnap(25);

  const note = sheet.getByLabel("오늘의 한 줄 예시");
  await note.focus();
  await note.scrollIntoViewIfNeeded();
  await expect(note).toBeFocused();
  await expect(note).toBeInViewport();
  await note.fill("접힌 패널에서도 키보드로 기록해요.");
  await expect(note).toHaveValue("접힌 패널에서도 키보드로 기록해요.");

  const medium = sheet.getByRole("button", { name: "60%", exact: true });
  await medium.focus();
  await medium.press("Enter");
  await expectSnap(60);
  await expectTouchTargets(sheet);
  await page.keyboard.press("Escape");
  await expect(sheet).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test("토글·라디오·탭은 키보드로 선택되고 PIN의 앞자리 0이 유지된다", async ({
  page,
}) => {
  const sound = page.getByRole("switch", { name: "배경 소리" });
  await expect(sound).not.toBeChecked();
  await sound.focus();
  await sound.press("Space");
  await expect(sound).toBeChecked();
  await sound.press("Enter");
  await expect(sound).not.toBeChecked();

  const male = page.getByRole("radio", { name: "남", exact: true });
  const female = page.getByRole("radio", { name: "여", exact: true });
  await male.focus();
  await male.press("ArrowRight");
  await expect(female).toBeChecked();
  await expect(female).toBeFocused();

  const tabs = page.getByRole("tablist", { name: "기록 예시" });
  const attendance = tabs.getByRole("tab", { name: "출석", exact: true });
  const inquiry = tabs.getByRole("tab", { name: "문의", exact: true });
  const workout = tabs.getByRole("tab", { name: "운동", exact: true });
  await attendance.focus();
  await attendance.press("End");
  await expect(inquiry).toBeFocused();
  await expect(inquiry).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name: "문의" })).toContainText(
    "내가 남긴 문의를 이곳에서 확인할 수 있어요.",
  );
  await inquiry.press("Home");
  await expect(attendance).toBeFocused();
  await attendance.press("ArrowRight");
  await expect(workout).toBeFocused();
  await expect(workout).toHaveAttribute("aria-selected", "true");

  const pin = page.getByLabel("문의 PIN 예시", { exact: true });
  await pin.fill("00a1b2");
  await expect(pin).toHaveValue("0012");
  await pin.fill("001234");
  await pin.press("End");
  await pin.press("9");
  await expect(pin).toHaveValue("001234");
  await expectTouchTargets(page.getByRole("main"));
});
