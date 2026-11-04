import { test, expect } from "../../../../web/node_modules/@playwright/test/index.js";
import { inflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

// 캔버스 픽셀 검사를 위한 무손실 RGB/RGBA PNG 디코더(별도 의존성 없음).
function pixels(png: Buffer) {
  let width = 0,
    height = 0,
    channels = 0;
  const chunks: Buffer[] = [];
  for (let at = 8; at < png.length;) {
    const length = png.readUInt32BE(at),
      type = png.toString("ascii", at + 4, at + 8),
      data = png.subarray(at + 8, at + 8 + length);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      expect(data[8]).toBe(8);
      expect([2, 6]).toContain(data[9]);
      channels = data[9] === 6 ? 4 : 3;
    }
    if (type === "IDAT") chunks.push(data);
    at += length + 12;
  }
  const raw = inflateSync(Buffer.concat(chunks)),
    stride = width * channels,
    out = Buffer.alloc(height * stride);
  const paeth = (a: number, b: number, c: number) => {
    const p = a + b - c,
      x = Math.abs(p - a),
      y = Math.abs(p - b),
      z = Math.abs(p - c);
    return x <= y && x <= z ? a : y <= z ? b : c;
  };
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? out[y * stride + x - channels] : 0,
        b = y ? out[(y - 1) * stride + x] : 0,
        c = y && x >= channels ? out[(y - 1) * stride + x - channels] : 0;
      const predictor =
        filter === 1
          ? a
          : filter === 2
            ? b
            : filter === 3
              ? Math.floor((a + b) / 2)
              : filter === 4
                ? paeth(a, b, c)
                : 0;
      out[y * stride + x] = (raw[y * (stride + 1) + x + 1] + predictor) & 255;
    }
  }
  return { width, height, channels, data: out };
}
interface Qa {
  __MIND_GYM__: {
    navigateTo: (id: string) => boolean;
    snapshot: () => {
      position: number[];
      fps: number;
      frameP95: number;
      calls: number;
      triangles: number;
      quality: string;
    };
  };
  __POSING_QA__: {
    project: (point: [number, number, number]) => { x: number; y: number };
    snapshot: () => {
      stencil: boolean;
      gender: string;
      mainHeadVisible: boolean;
      reflections: {
        side: string;
        visible: boolean;
        count: number;
        updateFrames: number;
        updateMs: number;
      }[];
    };
  };
  __MIND_GYM_NPC__: {
    quality: (tier: "low" | "medium") => void;
    movePlayer: (position: [number, number, number]) => void;
  };
  __NPC_PREVIEW__: { setClock: (iso: string) => void };
}

test("기본 포즈 선택 → 실제 거울 아바타 픽셀 → 유지 완료 → 원래 시점 복귀", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  testInfo.setTimeout(240_000);
  page.on("pageerror", (error) => errors.push(error.message));
  // 공유 개발 서버 재시작·첫 컴파일을 기다립니다. 초기 로드만 한 번 재시도합니다.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await page.goto("/dev/npc", { timeout: 90_000 });
      expect(response?.status()).toBe(200);
      await expect(page.getByTestId("mind-gym-world")).toHaveAttribute(
        "data-world-ready",
        "true",
        { timeout: 90_000 },
      );
      break;
    } catch (error) {
      if (attempt === 1 || errors.length > 0) throw error;
    }
  }
  await page.getByTestId("mind-gym-world").evaluate((el) => {
    let fiber = (el as unknown as Record<string, any>)[Object.keys(el).find(k => k.startsWith("__reactFiber"))!];
    while (fiber) { const v = fiber.memoizedProps?.value; if (v?.runtime?.position && v?.store) { v.runtime.yaw = 0; v.runtime.pitch = 0; break; } fiber = fiber.return; }
  });
  await page.evaluate(() => {
    const app = window as unknown as Qa;
    app.__NPC_PREVIEW__.setClock("2026-11-04T05:05:00Z");
    app.__MIND_GYM__.navigateTo("posing");
  });
  await page.evaluate((mobile) => {
    (window as unknown as Qa).__MIND_GYM_NPC__.quality(
      mobile ? "low" : "medium",
    );
  }, testInfo.project.name.includes("mobile"));
  await page.waitForTimeout(12000);
  console.log("T14 navigation", await page.evaluate(() => (window as unknown as Qa).__MIND_GYM__.snapshot()));
  await expect(
    page.getByRole("button", { name: /거울 앞 포징 체험/ }),
  ).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const p = (window as unknown as Qa).__MIND_GYM__.snapshot().position;
        return Math.hypot(p[0] - 29.4, p[2] - 18.65);
      }),
    )
    .toBeLessThan(0.25);
  if (testInfo.project.name.includes("mobile"))
    await page.getByRole("button", { name: /거울 앞 포징 체험/ }).tap();
  else await page.keyboard.press("e");
  const dialog = page.getByRole("dialog", { name: "포징 체험", exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("button[aria-pressed]")).toHaveCount(6);
  await dialog.getByRole("button", { name: /프론트 더블 바이셉스/ }).click();
  await expect(
    dialog.getByRole("button", { name: /프론트 더블 바이셉스/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.getByRole("heading", { name: "핵심 팁" })).toBeVisible();
  await expect(page.getByTestId("mind-gym-world")).toHaveAttribute(
    "data-world-view",
    "third",
  );
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as unknown as Qa).__POSING_QA__
          .snapshot()
          .reflections.every((mirror) => mirror.count > 0),
      ),
    )
    .toBe(true);
  const snapshot = await page.evaluate(() =>
    (window as unknown as Qa).__POSING_QA__.snapshot(),
  );
  expect(snapshot.stencil).toBe(true);
  expect(snapshot.gender).toBe("female");
  // 실제 아바타는 z=18.65, 북측 거울 면 z=17.38, 복제본은 z=16.11입니다.
  const point = await page.evaluate(() =>
    (window as unknown as Qa).__POSING_QA__.project([29.4, 1.54, 16.11]),
  );
  const viewport = page.viewportSize()!;
  expect(point.x).toBeGreaterThan(20);
  expect(point.x).toBeLessThan(viewport.width - 20);
  expect(point.y).toBeGreaterThan(20);
  expect(point.y).toBeLessThan(viewport.height - 20);
  const crop = await page.screenshot({
    clip: {
      x: Math.round(point.x) - 12,
      y: Math.round(point.y) - 12,
      width: 24,
      height: 24,
    },
    scale: "css",
  });
  const decoded = pixels(crop);
  let avatarPixels = 0;
  for (let i = 0; i < decoded.data.length; i += decoded.channels) {
    const [r, g, b] = decoded.data.subarray(i, i + 3);
    if (g > 130 && b > 140 && g - r > 30 && b - r > 30) avatarPixels++;
  }
  expect(
    avatarPixels,
    "북측 거울 복제 위치의 청록색 상의 픽셀",
  ).toBeGreaterThan(25);
  const performanceSample = await page.evaluate(async () => {
    const frameMs: number[] = [],
      mirrorCpuMs: number[] = [];
    let previous = performance.now();
    for (let i = 0; i < 30; i++) {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve()),
      );
      const now = performance.now();
      frameMs.push(now - previous);
      previous = now;
      mirrorCpuMs.push(
        (window as unknown as Qa).__POSING_QA__
          .snapshot()
          .reflections.reduce((sum, mirror) => sum + mirror.updateMs, 0),
      );
    }
    const mean = (values: number[]) =>
      values.reduce((a, b) => a + b, 0) / values.length;
    const p95 = (values: number[]) =>
      [...values].sort((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1];
    return {
      frames: frameMs.length,
      fps: 1000 / mean(frameMs),
      frameP95Ms: p95(frameMs),
      mirrorCpuMeanMs: mean(mirrorCpuMs),
      mirrorCpuP95Ms: p95(mirrorCpuMs),
      renderer: "Chromium ANGLE D3D11 (GPU)",
    };
  });
  const evidence = resolve("../docs/qa/T14/posing-e2e");
  mkdirSync(evidence, { recursive: true });
  await page.screenshot({
    path: resolve(evidence, `posing-${testInfo.project.name}.png`),
  });
  writeFileSync(
    resolve(evidence, `posing-${testInfo.project.name}-pixels.json`),
    JSON.stringify(
      {
        point,
        avatarPixels,
        performanceSample,
        snapshot,
        world: await page.evaluate(() =>
          (window as unknown as Qa).__MIND_GYM__.snapshot(),
        ),
      },
      null,
      2,
    ),
  );
  await expect(dialog.getByText("유지 완료!", { exact: true })).toBeVisible({
    timeout: 10_000,
  });
  await dialog.getByRole("button", { name: "포징 체험 닫기" }).click();
  await expect(dialog).not.toBeVisible();
  await page.locator("canvas").focus();
  await page.keyboard.press("v");
  await expect(page.getByTestId("mind-gym-world")).toHaveAttribute(
    "data-world-view",
    "first",
  );
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as unknown as Qa).__POSING_QA__.snapshot().mainHeadVisible,
      ),
    )
    .toBe(false);
  const head = await page.evaluate(() => {
    const app = window as unknown as Qa,
      p = app.__MIND_GYM__.snapshot().position;
    return app.__POSING_QA__.project([p[0], p[1] + 1.7, 34.76 - p[2]]);
  });
  const headPixels = pixels(
    await page.screenshot({
      clip: {
        x: Math.round(head.x) - 10,
        y: Math.round(head.y) - 10,
        width: 20,
        height: 20,
      },
      scale: "css",
    }),
  );
  let skinPixels = 0;
  for (let i = 0; i < headPixels.data.length; i += headPixels.channels) {
    const [r, g, b] = headPixels.data.subarray(i, i + 3);
    if (r > 140 && r - g > 8 && g - b > 5) skinPixels++;
  }
  expect(
    skinPixels,
    "1인칭에서도 거울 복제 머리의 피부색 픽셀",
  ).toBeGreaterThan(15);
  writeFileSync(
    resolve(
      evidence,
      `posing-${testInfo.project.name}-first-person-pixels.json`,
    ),
    JSON.stringify(
      {
        head,
        skinPixels,
        snapshot: await page.evaluate(() =>
          (window as unknown as Qa).__POSING_QA__.snapshot(),
        ),
      },
      null,
      2,
    ),
  );
  await page.screenshot({
    path: resolve(evidence, `posing-${testInfo.project.name}-first-person.png`),
  });
  // 방 밖에서는 거울 소스 탐색·본·행렬 복사가 전부 멈춥니다.
  const inactiveFrames = await page.evaluate(async () => {
    const app = window as unknown as Qa;
    const roomQa = app.__POSING_QA__;
    app.__MIND_GYM_NPC__.movePlayer([23.5, 0, 16.7]);
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
    const before = roomQa.snapshot().reflections;
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
    return { before, after: roomQa.snapshot().reflections };
  });
  expect(inactiveFrames.after.every((mirror) => !mirror.visible)).toBe(true);
  expect(inactiveFrames.after.map((mirror) => mirror.updateFrames)).toEqual(
    inactiveFrames.before.map((mirror) => mirror.updateFrames),
  );
  expect(errors).toEqual([]);
});
