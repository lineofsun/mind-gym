/**
 * V1 통합 검증용 Playwright 설정 — 기본 설정(playwright.config.ts)을 상속하고
 *  - 개발 서버 포트를 검증 워크트리 전용 3310으로 바꾸며(마스터 런북: 검증 워커는 3300번대),
 *  - 마스터 §14의 모바일 에뮬레이션(iPhone·Galaxy·iPad)을 Chromium 엔진으로 추가한다.
 * Firefox·WebKit 프로젝트는 브라우저가 설치돼 있을 때만 실행한다(설치 금지 규칙).
 *
 * 실행: pnpm -C web exec playwright test -c playwright.v1.config.ts [--project=...]
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, devices } from "@playwright/test";
import base from "./playwright.config";

const port = Number(process.env.V1_E2E_PORT ?? 3310);
const baseURL = `http://127.0.0.1:${port}`;
const browsersRoot =
  process.env.PLAYWRIGHT_BROWSERS_PATH ??
  join(process.env.LOCALAPPDATA ?? "", "ms-playwright");
// @playwright/test 1.64.1이 기대하는 빌드 번호(playwright install --dry-run 기준).
const hasFirefox = existsSync(join(browsersRoot, "firefox-1555"));
const hasWebKit = existsSync(join(browsersRoot, "webkit-2370"));
const t08Only = /t08-features\.spec\.ts$/;

export default defineConfig({
  ...base,
  use: { ...base.use, baseURL },
  webServer: {
    ...base.webServer,
    command: `pnpm dev --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
  },
  projects: [
    ...(base.projects ?? []),
    {
      name: "iphone-15-chromium",
      testIgnore: t08Only,
      use: { ...devices["iPhone 15"], browserName: "chromium" },
    },
    {
      name: "galaxy-s24-chromium",
      testIgnore: t08Only,
      use: { ...devices["Galaxy S24"], browserName: "chromium" },
    },
    {
      name: "ipad-pro-11-chromium",
      testIgnore: t08Only,
      use: { ...devices["iPad Pro 11"], browserName: "chromium" },
    },
    ...(hasFirefox
      ? [
          {
            name: "desktop-firefox",
            testIgnore: t08Only,
            use: {
              ...devices["Desktop Firefox"],
              viewport: { width: 1440, height: 900 },
              launchOptions: {},
            },
          },
        ]
      : []),
    ...(hasWebKit
      ? [
          {
            name: "desktop-webkit",
            testIgnore: t08Only,
            use: {
              ...devices["Desktop Safari"],
              viewport: { width: 1440, height: 900 },
              launchOptions: {},
            },
          },
        ]
      : []),
  ],
});
