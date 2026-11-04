#!/usr/bin/env node
/**
 * V-final 기기별 구동·UX/UI 자동 점검 (Claude Fable, task_aeda3b93ab2c)
 *
 * 헤드리스 Chromium(SwiftShader 소프트웨어 WebGL) 하나로 기기 매트릭스를 한 기기씩 순서대로 돌며
 * 화면 흐름(랜딩 → 가입 → 입장 직후 기본 시점 → 이동(WASD/조이스틱)·시점 드래그 → 인포데스크·하니램봇
 * → 프리웨이트·요가·유산소·Posing Room 걸어가기 → NPC 프로필 → 기구 패널 시연·체험 → 출석·식단·운동·문의
 * → 설정(HUD·월드)·지도·전체 지도 → FPS 티어 → 회전/창 크기 변경)을 실행하고 각 화면에서
 *   ① DOM UI 겹침(HUD 카드·패널·토스트·버튼 bounding box 교차)·화면 밖 넘침·가로 스크롤·터치 타깃 ≥ 44px
 *   ② 3D 이름표·카드 겹침 — dev 모드에서만(진단 객체 `__MIND_GYM__`·`__MIND_GYM_NPC__`로 스프라이트 화면 좌표 계산)
 *   ③ 콘솔 오류·경고, pageerror, 네트워크 실패·4xx/5xx
 *   ④ 로딩 시간(랜딩 DCL/월드 준비, 입장 → HUD/월드 준비)과 품질 티어별 FPS(소프트웨어 렌더러 수치)
 *   ⑤ axe(wcag2a/2aa/21a/21aa) 위반
 *   ⑥ 가로/세로 회전(패드·폰)·창 크기 변경(PC) 뒤 레이아웃 재검사(캔버스 맞춤·HUD 맞춤 포함)
 *   ⑦ 불필요 요소 후보(같은 이름의 중복 버튼, /dev 링크, 개발용 표시, 예시·미리보기·연결 전 같은 문구)
 * 를 기록한다. 결과: <out>/<device>/<NN>-<step>.png, <out>/results.json, <out>/summary.md
 *
 * 사용: node docs/qa/V-final/vfinal-matrix.cjs --url http://127.0.0.1:3808 [--mode prod|dev]
 *         [--devices all|pc-1440,pc-1920,ipad-768,ipad-1024,iphone-390,galaxy-360,iphone-375]
 *         [--steps all|landing,signup,enter,move,look,infodesk,honeyram,zone-free,zone-yoga,zone-cardio,zone-posing,
 *                  equipment,panel-attendance,panel-meals,panel-workouts,panel-inquiries,settings-hud,settings-world,
 *                  minimap,dollhouse,fps,rotate,resize]
 *         [--checks all|dom,cards,axe,fps,devroutes] [--fps-seconds 4] [--tiers low,medium,high]
 *         [--out docs/qa/V-final] [--timeout-scale 1] [--summary-only] [--list]
 *
 * 한계(보고서에 그대로 적는다): Chromium 엔진 하나로 iOS/Android의 UA·뷰포트·DPR·터치를 에뮬레이션한다
 * (WebKit·Firefox 미설치, 설치 금지 규칙). FPS는 SwiftShader 소프트웨어 렌더러 수치라 실기기 성능이 아니다.
 * 프로덕션 빌드에는 진단 객체가 없으므로 ②는 dev 서버 실행(`--mode dev`)에서만 계산하고, 그 외 검사는 production에서 한다.
 */
"use strict";
const path = require("node:path");
const fs = require("node:fs");

const ROOT = path.resolve(__dirname, "..", "..", "..");
const WEB = path.join(ROOT, "web");
// pnpm은 playwright를 호이스팅하지 않으므로 web/node_modules 기준으로 해석한다(V1 메모).
const fromWeb = (name) => require(require.resolve(name, { paths: [WEB] }));
const { chromium } = fromWeb("@playwright/test");
const axeModule = fromWeb("@axe-core/playwright");
const AxeBuilder = axeModule.AxeBuilder || axeModule.default;
const layout = JSON.parse(fs.readFileSync(path.join(WEB, "content", "layout.json"), "utf8"));

const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  const next = argv[i + 1];
  return i >= 0 && next !== undefined && !next.startsWith("--") ? next : fallback;
};
const flag = (name) => argv.includes(`--${name}`);
const csv = (value) => value.split(",").map((s) => s.trim()).filter(Boolean);

const BASE = arg("url", "http://127.0.0.1:3808").replace(/\/+$/, "");
const MODE = arg("mode", "prod");
const OUT = path.resolve(ROOT, arg("out", "docs/qa/V-final"));
const CHECKS = new Set(csv(arg("checks", "all")));
const want = (check) => CHECKS.has("all") || CHECKS.has(check);
const FPS_SECONDS = Number(arg("fps-seconds", "4"));
const TIERS = csv(arg("tiers", ""));
const DEVICE_FILTER = csv(arg("devices", "all"));
const STEPS = new Set(csv(arg("steps", "all")));
// --steps zone 처럼 접두사(첫 하이픈 앞)만 줘도 zone-free·zone-yoga… 전부 포함한다.
const wantStep = (name) => STEPS.has("all") || STEPS.has(name) || STEPS.has(name.split("-")[0]);
const SCALE = Number(arg("timeout-scale", "1"));
const T = (n) => Math.round(n * SCALE);

// ---------------------------------------------------------------------------
// 기기 매트릭스(코디네이터 지시): PC 1440×900·1920×1080, 패드 768×1024·1024×1366(세로+가로 회전),
// 폰 iPhone 390×844·Galaxy 360×800·iPhone 375×667. UA는 공개 형식의 일반 문자열이다.
const UA = {
  pc: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36",
  iphone:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  ipad: "Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  galaxy:
    "Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Mobile Safari/537.36",
};
const DEVICES = [
  { id: "pc-1440", label: "PC 1440×900", kind: "pc", width: 1440, height: 900, dpr: 1, ua: UA.pc, gender: "male" },
  { id: "pc-1920", label: "PC 1920×1080", kind: "pc", width: 1920, height: 1080, dpr: 1, ua: UA.pc, gender: "female" },
  { id: "ipad-768", label: "iPad 768×1024 세로(+가로 회전)", kind: "tablet", width: 768, height: 1024, dpr: 2, ua: UA.ipad, gender: "female" },
  { id: "ipad-1024", label: "iPad Pro 1024×1366 세로(+가로 회전)", kind: "tablet", width: 1024, height: 1366, dpr: 2, ua: UA.ipad, gender: "male" },
  { id: "iphone-390", label: "iPhone 390×844", kind: "phone", width: 390, height: 844, dpr: 3, ua: UA.iphone, gender: "female" },
  { id: "galaxy-360", label: "Galaxy 360×800", kind: "phone", width: 360, height: 800, dpr: 3, ua: UA.galaxy, gender: "male" },
  { id: "iphone-375", label: "iPhone 375×667", kind: "phone", width: 375, height: 667, dpr: 2, ua: UA.iphone, gender: "female" },
];
const STEP_NAMES = [
  "landing", "signup", "enter", "move", "look", "infodesk", "honeyram", "zone-free", "zone-yoga", "zone-cardio",
  "zone-posing", "equipment", "panel-attendance", "panel-meals", "panel-workouts", "panel-inquiries", "settings-hud",
  "settings-world", "minimap", "dollhouse", "fps", "rotate", "resize",
];

// 겹침·넘침 검사 대상 UI 블록(HUD 카드·패널·토스트·월드 내장 UI·NPC·포징·랜딩 블록). 부모-자식 쌍은 제외한다.
const UI_BLOCKS = [
  ".mg-hud-top > *", ".mg-hud-rail", ".mg-hud-tabs", ".mg-hud-context", ".mg-hud-actions", ".mg-hud-demo-badge",
  ".mg-hud-hint", ".mg-toast", ".mg-hud-panel", ".mg-dialog", ".mg-loading", ".mgw-buttons", ".mgw-minimap",
  ".mgw-settings", ".mgw-help", ".mgw-equipmentCard", ".mgw-joystickBase", ".mgw-fallback", ".npc-nearby",
  ".npc-toast", ".npc-gag", ".npc-yoga", ".posing-entry", ".posing-show-caption", "dialog.posing-panel",
  "[data-testid=world-loading]", ".mg-brandbar", ".mg-entry", ".mg-landing-visual", ".mg-landing-footer",
];

const zoneName = (id) => (layout.zones.find((z) => z.id === id) || {}).nameKo || id;
const waypoint = (id) => layout.waypoints[id];

// ---------------------------------------------------------------------------
// 공통 유틸
const stats = (samples) => {
  const s = samples.filter((d) => Number.isFinite(d) && d > 0);
  const total = s.reduce((a, b) => a + b, 0);
  const sorted = [...s].sort((a, b) => a - b);
  const p = (q) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] || 0;
  return {
    frames: s.length,
    seconds: +(total / 1000).toFixed(2),
    avgFps: total > 0 ? +(s.length / (total / 1000)).toFixed(1) : 0,
    p50ms: +p(0.5).toFixed(1),
    p95ms: +p(0.95).toFixed(1),
    maxMs: +(sorted[sorted.length - 1] || 0).toFixed(1),
  };
};
const errText = (error) => String((error && error.message) || error).split("\n")[0].slice(0, 300);
const uniqBy = (items, key) => {
  const seen = new Map();
  for (const item of items) {
    const k = key(item);
    if (!seen.has(k)) seen.set(k, { ...item, steps: [] });
    if (item.step && !seen.get(k).steps.includes(item.step)) seen.get(k).steps.push(item.step);
  }
  return [...seen.values()];
};

async function sampleFrames(page, durationMs) {
  return page.evaluate(
    (duration) =>
      new Promise((resolve) => {
        const samples = [];
        let previous = performance.now();
        const end = previous + duration;
        const tick = (now) => {
          samples.push(now - previous);
          previous = now;
          if (now < end) requestAnimationFrame(tick);
          else resolve(samples);
        };
        requestAnimationFrame(tick);
        setTimeout(() => resolve(samples), duration + 3000);
      }),
    durationMs,
  );
}

async function gpuInfo(page) {
  return page.evaluate(() => {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return { renderer: "no-webgl" };
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const info = {
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      devicePixelRatio: window.devicePixelRatio,
      coarsePointer: matchMedia("(pointer: coarse)").matches,
      userAgent: navigator.userAgent,
    };
    const lose = gl.getExtension("WEBGL_lose_context");
    if (lose) lose.loseContext();
    return info;
  });
}

// ---------------------------------------------------------------------------
// ① ⑥ ⑦ DOM 검사(페이지 안에서 실행)
async function domChecks(page, device) {
  return page.evaluate(
    ({ selectors, touch }) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const round = (r) => ({ x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) });
      const visible = (el) => {
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return false;
        let node = el;
        while (node && node !== document.body) {
          const cs = getComputedStyle(node);
          if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return false;
          node = node.parentElement;
        }
        return true;
      };
      const describe = (el) => {
        const cls = [...el.classList].filter((c) => /^(mg|mgw|npc|posing)-/.test(c)).slice(0, 2).join(".");
        const label =
          el.getAttribute("aria-label") ||
          el.getAttribute("data-testid") ||
          (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 28);
        return `${el.tagName.toLowerCase()}${cls ? "." + cls : ""}${label ? "「" + label + "」" : ""}`;
      };
      const blocks = [];
      const seen = new Set();
      for (const selector of selectors) {
        for (const el of document.querySelectorAll(selector)) {
          if (seen.has(el) || !visible(el)) continue;
          seen.add(el);
          const r = el.getBoundingClientRect();
          blocks.push({ el, id: describe(el), rect: { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom } });
        }
      }
      const kindOf = (el) =>
        el.matches(".mg-dialog, dialog.posing-panel, .mg-loading")
          ? "dialog"
          : el.matches(".mg-hud-panel")
            ? "panel"
            : el.matches(".mg-toast, .npc-toast, .npc-gag, .posing-show-caption")
              ? "toast"
              : "ui";
      const overlaps = [];
      for (let i = 0; i < blocks.length; i++) {
        for (let j = i + 1; j < blocks.length; j++) {
          const a = blocks[i];
          const b = blocks[j];
          if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
          const dialogA = a.el.closest("[role=dialog], dialog");
          if (dialogA && dialogA === b.el.closest("[role=dialog], dialog")) continue;
          const x = Math.max(0, Math.min(a.rect.r, b.rect.r) - Math.max(a.rect.x, b.rect.x));
          const y = Math.max(0, Math.min(a.rect.b, b.rect.b) - Math.max(a.rect.y, b.rect.y));
          const area = x * y;
          if (area < 36) continue;
          const smaller = Math.max(1, Math.min(a.rect.w * a.rect.h, b.rect.w * b.rect.h));
          const kinds = [kindOf(a.el), kindOf(b.el)];
          const kind = kinds.includes("dialog") ? "dialog" : kinds.includes("panel") ? "panel" : kinds.includes("toast") ? "toast" : "ui";
          overlaps.push({ a: a.id, b: b.id, area: Math.round(area), ratio: +(area / smaller).toFixed(2), kind, rectA: round(a.rect), rectB: round(b.rect) });
        }
      }
      const offscreen = blocks
        .filter((k) => k.rect.x < -1 || k.rect.y < -1 || k.rect.r > vw + 1 || k.rect.b > vh + 1)
        .map((k) => ({
          id: k.id,
          rect: round(k.rect),
          over: {
            left: Math.round(Math.max(0, -k.rect.x)),
            top: Math.round(Math.max(0, -k.rect.y)),
            right: Math.round(Math.max(0, k.rect.r - vw)),
            bottom: Math.round(Math.max(0, k.rect.b - vh)),
          },
        }));
      const doc = document.documentElement;
      const overflow = { vw, vh, scrollWidth: doc.scrollWidth, scrollHeight: doc.scrollHeight, horizontal: doc.scrollWidth > vw + 1 };
      // 터치 타깃(마스터 §6.2: 44px 이상). 체크박스·라디오는 감싼 label 크기로 판정한다.
      const targets = [];
      for (const el of document.querySelectorAll('button, a[href], input, select, textarea, summary, [role="button"], [role="tab"], [role="switch"]')) {
        if (!visible(el) || el.disabled || el.closest('[aria-hidden="true"]')) continue;
        const r = el.getBoundingClientRect();
        let w = r.width;
        let h = r.height;
        if (el.matches("input[type=checkbox], input[type=radio]")) {
          const label = el.closest("label") || (el.id && document.querySelector(`label[for="${el.id}"]`));
          if (label) {
            const lr = label.getBoundingClientRect();
            w = Math.max(w, lr.width);
            h = Math.max(h, lr.height);
          }
        }
        if (w < 44 || h < 44)
          targets.push({
            id: describe(el),
            w: Math.round(w),
            h: Math.round(h),
            tag: el.tagName.toLowerCase(),
            type: el.getAttribute("type") || "",
            inlineText: el.tagName === "A" && !!el.closest("p, li, span"),
            inDialog: !!el.closest("[role=dialog], dialog"),
          });
      }
      // ⑦ 불필요 요소 후보
      const names = new Map();
      for (const el of document.querySelectorAll("button, a[href]")) {
        if (!visible(el)) continue;
        const name = (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ");
        if (!name) continue;
        if (!names.has(name)) names.set(name, []);
        names.get(name).push(describe(el.parentElement || el));
      }
      const duplicates = [...names].filter(([, where]) => where.length > 1).map(([name, where]) => ({ name, count: where.length, where: where.slice(0, 4) }));
      const devLinks = [...document.querySelectorAll('a[href^="/dev"], a[href*="/dev/"]')].filter(visible).map((a) => ({ id: describe(a), href: a.getAttribute("href") }));
      const PATTERN = /(예시|미리보기예요|연결 전|플레이스홀더|준비 중|목 상태|mock|debug|\bfps\b|calls|TODO|lorem|응답 상태 미확인|소리가 없어요)/i;
      const texts = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const text = (node.textContent || "").trim();
        if (text.length < 2 || text.length > 160 || !PATTERN.test(text)) continue;
        const el = node.parentElement;
        if (!el || !visible(el)) continue;
        texts.push({ text: text.slice(0, 120), where: describe(el.closest("[class]") || el) });
      }
      const devMarkers = [...document.querySelectorAll('[data-testid="world-fps"], .mgw-fps')].filter(visible).map(describe);
      // ⑥ 레이아웃 맞춤: 월드 캔버스가 컨테이너를 채우는지, HUD가 뷰포트와 같은지
      const fit = [];
      for (const canvas of document.querySelectorAll(".mgw-world canvas")) {
        if (!visible(canvas)) continue;
        const c = canvas.getBoundingClientRect();
        const p = canvas.parentElement.getBoundingClientRect();
        if (Math.abs(c.width - p.width) > 2 || Math.abs(c.height - p.height) > 2)
          fit.push({ what: "canvas≠container", canvas: round({ x: c.left, y: c.top, w: c.width, h: c.height }), container: round({ x: p.left, y: p.top, w: p.width, h: p.height }) });
      }
      const hud = document.querySelector(".mg-hud");
      if (hud) {
        const r = hud.getBoundingClientRect();
        if (Math.abs(r.width - vw) > 2 || Math.abs(r.height - vh) > 2)
          fit.push({ what: "hud≠viewport", hud: round({ x: r.left, y: r.top, w: r.width, h: r.height }), viewport: { w: vw, h: vh } });
      }
      const world = document.querySelector('[data-testid="mind-gym-world"]');
      const surface = document.querySelector('[data-testid="graphics-surface"]');
      return {
        viewport: { w: vw, h: vh, touch },
        blocks: blocks.map((k) => ({ id: k.id, rect: round(k.rect) })),
        overlaps,
        offscreen,
        overflow,
        targets,
        fit,
        candidates: { duplicates, devLinks, texts, devMarkers },
        world: world
          ? { ready: world.getAttribute("data-world-ready"), view: world.getAttribute("data-world-view"), interactive: world.getAttribute("data-world-interactive") }
          : null,
        graphics: surface ? { tier: surface.getAttribute("data-graphics-tier"), viewMode: surface.getAttribute("data-view-mode") } : null,
      };
    },
    { selectors: UI_BLOCKS, touch: device.kind !== "pc" },
  );
}

// ② 3D 이름표·카드(dev 모드 전용). 스프라이트 크기: TrainerCard 1.9×0.71 × clamp(d/7, 0.12, 1), 방문자 이름표 0.65×0.11.
async function cardChecks(page) {
  return page.evaluate((selectors) => {
    const w = window.__MIND_GYM__;
    const n = window.__MIND_GYM_NPC__;
    if (!w || !n) return { available: false };
    const snap = w.snapshot();
    if (snap.view === "dollhouse") return { available: true, skipped: "dollhouse" };
    const canvas = document.querySelector(".mgw-world canvas");
    if (!canvas) return { available: true, skipped: "no-canvas" };
    const rect = canvas.getBoundingClientRect();
    const fov = (snap.camera && snap.camera.fov) || 72;
    const cam = snap.camera.position;
    const dir = snap.camera.direction;
    const ppuAt = (d) => rect.height / (2 * d * Math.tan((fov * Math.PI) / 360));
    const place = (anchor, width, height, id, kind) => {
      const dx = anchor[0] - cam[0];
      const dy = anchor[1] - cam[1];
      const dz = anchor[2] - cam[2];
      const d = Math.hypot(dx, dy, dz);
      if (dx * dir[0] + dy * dir[1] + dz * dir[2] <= 0) return null; // 카메라 뒤
      const p = w.project(anchor);
      const ppu = ppuAt(d);
      const r = { x: p.x - (width * ppu) / 2, y: p.y - (height * ppu) / 2, w: width * ppu, h: height * ppu };
      const onScreen = r.x + r.w > rect.left && r.x < rect.right && r.y + r.h > rect.top && r.y < rect.bottom;
      return { id, kind, distance: +d.toFixed(2), onScreen, rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) } };
    };
    const cards = [];
    for (const actor of n.snapshot().actors) {
      const robot = actor.id.startsWith("ai_");
      const anchor = [actor.position[0], actor.position[1] + (robot ? 2.65 : 2.35), actor.position[2]];
      const d = Math.hypot(anchor[0] - cam[0], anchor[1] - cam[1], anchor[2] - cam[2]);
      if (d > 12) continue; // TrainerCard는 12m 밖에서 숨긴다
      const f = Math.max(0.12, Math.min(1, d / 7));
      const card = place(anchor, 1.9 * f, 0.71 * f, actor.id, "npc-card");
      if (card) cards.push(card);
    }
    if (snap.view === "third") {
      const p = snap.position;
      const tag = place([p[0], p[1] + 1.95, p[2]], 0.65, 0.11, "visitor-nametag", "nametag");
      if (tag) cards.push(tag);
    }
    const inter = (a, b) => {
      const x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
      const y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
      return x * y;
    };
    const cardOverlaps = [];
    for (let i = 0; i < cards.length; i++)
      for (let j = i + 1; j < cards.length; j++) {
        if (!cards[i].onScreen || !cards[j].onScreen) continue;
        const area = inter(cards[i].rect, cards[j].rect);
        if (area >= 16) cardOverlaps.push({ a: cards[i].id, b: cards[j].id, area: Math.round(area) });
      }
    const visibleEl = (el) => {
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      let node = el;
      while (node && node !== document.body) {
        const cs = getComputedStyle(node);
        if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return false;
        node = node.parentElement;
      }
      return true;
    };
    const uiOverlaps = [];
    const seen = new Set();
    for (const selector of selectors)
      for (const el of document.querySelectorAll(selector)) {
        if (seen.has(el) || !visibleEl(el)) continue;
        seen.add(el);
        const r = el.getBoundingClientRect();
        const b = { x: r.left, y: r.top, w: r.width, h: r.height };
        for (const card of cards) {
          if (!card.onScreen) continue;
          const area = inter(card.rect, b);
          if (area >= 16) {
            const cls = [...el.classList].filter((c) => /^(mg|mgw|npc|posing)-/.test(c)).slice(0, 2).join(".");
            uiOverlaps.push({ card: card.id, ui: `${el.tagName.toLowerCase()}.${cls}`, area: Math.round(area) });
          }
        }
      }
    return { available: true, view: snap.view, cards, cardOverlaps, uiOverlaps };
  }, UI_BLOCKS);
}

// ⑤ axe
async function runAxe(page, scope) {
  let builder = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]);
  if (scope && scope !== "page") builder = builder.include(scope);
  const result = await builder.analyze();
  return result.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.length,
    targets: v.nodes.slice(0, 3).map((node) => node.target.join(" ")),
  }));
}

// ---------------------------------------------------------------------------
// 화면 조작 헬퍼(프로덕션에서도 동작하는 실제 UI 경로만 사용)
const worldButton = (page, text) => page.locator(".mgw-buttons button", { hasText: text }).first();
async function ensureMinimap(page) {
  if (!(await page.locator(".mgw-minimap").isVisible().catch(() => false))) {
    await worldButton(page, /^지도$/).click();
    await page.locator(".mgw-minimap").waitFor({ timeout: T(5000) });
  }
}
async function readMarker(page) {
  return page.evaluate(() => {
    const marker = document.querySelector(".mgw-minimap svg path[transform]");
    // React는 아주 작은 각도를 1e-14 같은 지수 표기로 쓸 수 있어 숫자 패턴에 e/+를 허용한다.
    const m = /translate\(([-\d.e+]+) ([-\d.e+]+)\) rotate\(([-\d.e+]+)\)/.exec((marker && marker.getAttribute("transform")) || "");
    const zone = document.querySelector(".mgw-minimap span");
    return m ? { x: +(+m[1]).toFixed(2), z: +(+m[2]).toFixed(2), deg: +(+m[3]).toFixed(1), zone: zone ? zone.textContent.trim() : "" } : null;
  });
}
async function openWorldSettings(page) {
  if (!(await page.locator(".mgw-settings").isVisible().catch(() => false))) {
    await worldButton(page, /^설정$/).click();
    await page.locator(".mgw-settings").waitFor({ timeout: T(5000) });
  }
}
async function closeWorldSettings(page) {
  if (await page.locator(".mgw-settings").isVisible().catch(() => false)) {
    await worldButton(page, /^설정$/).click();
    await page.locator(".mgw-settings").waitFor({ state: "hidden", timeout: T(5000) }).catch(() => {});
  }
}
async function walkTo(page, zoneId) {
  const target = waypoint(zoneId);
  await ensureMinimap(page);
  await openWorldSettings(page);
  await page.locator(".mgw-settings label", { hasText: "둘러볼 구역" }).locator("select").selectOption(zoneId);
  await page.locator(".mgw-settings button", { hasText: "이 구역으로 걸어가기" }).click();
  const started = Date.now();
  // 도착: 미니맵 마커가 목표 지점 0.9m 안 + 상태 문구, 또는 "멈췄어요/갈 수 없어요"(실패)
  await page.waitForFunction(
    ({ target }) => {
      const marker = document.querySelector(".mgw-minimap svg path[transform]");
      const m = /translate\(([-\d.e+]+) ([-\d.e+]+)\)/.exec((marker && marker.getAttribute("transform")) || "");
      const status = ((document.querySelector(".mgw-help p") || {}).textContent || "").trim();
      const near = m && Math.hypot(+m[1] - target[0], +m[2] - target[2]) < 0.9;
      return (near && /도착|둘러봤어요/.test(status)) || /멈췄어요|갈 수 없어요|찾지 못했어요/.test(status);
    },
    { target },
    { timeout: T(75000), polling: 250 },
  );
  await page.waitForTimeout(T(700));
  const marker = await readMarker(page);
  const status = ((await page.locator(".mgw-help p").textContent().catch(() => "")) || "").trim();
  const distance = marker ? +Math.hypot(marker.x - target[0], marker.z - target[2]).toFixed(2) : null;
  return { zoneId, zoneName: zoneName(zoneId), target, ms: Date.now() - started, marker, distance, status, arrived: distance !== null && distance < 0.9 };
}
async function navButton(page, label) {
  return page.locator(`button[aria-label^="${label}"]:visible`).first();
}
async function openNavPanel(page, label) {
  await (await navButton(page, label)).click();
  await page.locator("#hud-activity-panel").waitFor({ timeout: T(10000) });
  await page.waitForTimeout(T(600));
}
async function closeHudPanel(page) {
  const close = page.locator("#hud-activity-panel .mg-hud-panel-header button").first();
  if (await close.isVisible().catch(() => false)) await close.click();
  await page.locator("#hud-activity-panel").waitFor({ state: "hidden", timeout: T(8000) }).catch(() => {});
  await page.waitForTimeout(T(300));
}
// 이전 단계가 남긴 다이얼로그(예: 드래그 종료 시 NPC 위에서 열린 프로필)를 닫아 연쇄 실패를 막는다.
async function closeAnyDialog(page) {
  let closed = 0;
  for (let i = 0; i < 3; i++) {
    const dialog = page.locator('[role="dialog"]:visible, dialog[open]').first();
    if (!(await dialog.isVisible().catch(() => false))) break;
    const close = dialog.locator('button[aria-label$="닫기"]').first();
    if (await close.isVisible().catch(() => false)) await close.click({ timeout: T(3000) }).catch(() => {});
    else await page.keyboard.press("Escape").catch(() => {});
    await page.waitForTimeout(T(400));
    closed += 1;
  }
  return closed;
}
async function dismissToast(page) {
  const close = page.locator('.mg-hud-toast button[aria-label="알림 닫기"]');
  if (await close.isVisible().catch(() => false)) await close.click().catch(() => {});
}
async function touchDrag(page, from, to, holdMs = 0) {
  const session = await page.context().newCDPSession(page);
  await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: from.x, y: from.y }] });
  await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: to.x, y: to.y }] });
  if (holdMs) await page.waitForTimeout(holdMs);
  await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await session.detach().catch(() => {});
}
async function profileFromNearby(page, device, dev, record, tag) {
  const buttons = page.locator(".npc-nearby button");
  if (!(await buttons.first().isVisible().catch(() => false))) return "근처 트레이너 카드 없음";
  const listed = ((await buttons.first().textContent()) || "").trim();
  await buttons.first().click();
  // 근처 목록은 4Hz로 갱신되어 클릭 직전에 순서가 바뀔 수 있으므로 열린 다이얼로그의 제목을 읽는다.
  const dialog = page.locator('.mg-dialog[role="dialog"]').first();
  await dialog.waitFor({ timeout: T(10000) });
  await page.waitForTimeout(T(500));
  const name = ((await dialog.locator("h2").first().textContent().catch(() => "")) || listed).trim();
  await record.extra(`${tag}-profile-${name.replace(/\s+/g, "")}`, '[role="dialog"]');
  const closeButton = dialog.locator('button[aria-label$="닫기"]').first();
  if (await closeButton.isVisible().catch(() => false)) await closeButton.click();
  else await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden", timeout: T(8000) }).catch(() => {});
  return `NPC 프로필 ${name}${name !== listed ? `(목록 첫 항목은 ${listed})` : ""}`;
}

// ---------------------------------------------------------------------------
async function runDevice(browser, device, shared) {
  const context = await browser.newContext({
    viewport: { width: device.width, height: device.height },
    deviceScaleFactor: device.dpr,
    isMobile: device.kind !== "pc",
    hasTouch: device.kind !== "pc",
    userAgent: device.ua,
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(T(20000));
  const dev = {
    id: device.id, label: device.label, kind: device.kind, viewport: { width: device.width, height: device.height }, dpr: device.dpr, mode: MODE,
    startedAt: new Date().toISOString(), gpu: null, steps: [], console: [], pageErrors: [], network: [], fps: [], load: {}, walks: [], visitor: null,
  };
  let current = "init";
  let shotIndex = 0;
  const outDir = path.join(OUT, device.id);
  fs.mkdirSync(outDir, { recursive: true });
  page.on("console", (message) => {
    const type = message.type();
    if (type === "error" || type === "warning") dev.console.push({ step: current, type, text: message.text().slice(0, 400) });
  });
  page.on("pageerror", (error) => dev.pageErrors.push({ step: current, message: String(error.message).slice(0, 400) }));
  page.on("requestfailed", (request) => {
    const failure = (request.failure() || {}).errorText || "";
    if (/ERR_ABORTED/.test(failure)) return; // 내비게이션 중 취소된 요청은 실패가 아니다
    dev.network.push({ step: current, kind: "failed", url: request.url(), error: failure });
  });
  page.on("response", (response) => {
    if (response.status() >= 400) dev.network.push({ step: current, kind: "status", status: response.status(), url: response.url() });
  });
  const shoot = async (name) => {
    const file = path.join(outDir, `${String(++shotIndex).padStart(2, "0")}-${name}.png`);
    await page.screenshot({ path: file, scale: "css", timeout: T(20000) });
    return path.relative(OUT, file).split(path.sep).join("/");
  };
  const step = async (name, fn, options = {}) => {
    if (!wantStep(name)) return null;
    current = name;
    const started = Date.now();
    const record = { name, ok: false, ms: 0, note: "", shot: null, extraShots: [], checks: null, cards: null, axe: null };
    record.extra = async (label, axeScope) => {
      try {
        record.extraShots.push(await shoot(label));
      } catch (error) {
        record.extraShots.push(`(캡처 실패: ${errText(error)})`);
      }
      if (want("dom")) record[`checks:${label}`] = await domChecks(page, device).catch((error) => ({ error: errText(error) }));
      if (want("cards") && MODE === "dev") record[`cards:${label}`] = await cardChecks(page).catch((error) => ({ error: errText(error) }));
      if (want("axe") && axeScope) record[`axe:${label}`] = await runAxe(page, axeScope).catch((error) => [{ id: "axe-error", impact: "n/a", help: errText(error), nodes: 0, targets: [] }]);
    };
    try {
      const leftover = await closeAnyDialog(page).catch(() => 0);
      if (leftover) record.leftoverDialogsClosed = leftover;
      const note = await fn(record);
      record.ok = true;
      if (typeof note === "string") record.note = note;
    } catch (error) {
      record.error = errText(error);
      console.error(`  [${device.id}] ${name} 실패: ${record.error}`);
    }
    record.ms = Date.now() - started;
    if (options.shot !== false) {
      try {
        record.shot = await shoot(name);
      } catch (error) {
        record.shotError = errText(error);
      }
    }
    if (want("dom") && options.dom !== false) record.checks = await domChecks(page, device).catch((error) => ({ error: errText(error) }));
    if (want("cards") && MODE === "dev" && options.cards !== false) record.cards = await cardChecks(page).catch((error) => ({ error: errText(error) }));
    if (want("axe") && options.axe && !record.axeSkip) record.axe = await runAxe(page, options.axe).catch((error) => [{ id: "axe-error", impact: "n/a", help: errText(error), nodes: 0, targets: [] }]);
    delete record.extra;
    dev.steps.push(record);
    const c = record.checks && !record.checks.error ? record.checks : null;
    console.log(
      `  [${device.id}] ${name} ${record.ok ? "ok" : "FAIL"} ${record.ms}ms` +
        (c ? ` 겹침 ${c.overlaps.length} 넘침 ${c.offscreen.length} 타깃<44 ${c.targets.length}` : "") +
        (record.axe ? ` axe ${record.axe.length}` : "") +
        (record.note ? ` · ${record.note}` : ""),
    );
    return record;
  };
  const world = page.locator('[data-testid="mind-gym-world"]');
  const worldReady = (timeout) => page.locator('[data-testid="mind-gym-world"][data-world-ready="true"]').first().waitFor({ timeout });
  const canvasRect = async () => page.locator(".mgw-world canvas").first().boundingBox();

  console.log(`\n=== ${device.label} (${device.id}) · ${MODE} ===`);
  try {
    // 1) 랜딩
    await step(
      "landing",
      async () => {
        const started = Date.now();
        await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: T(120000) });
        dev.load.landingDomContentLoadedMs = Date.now() - started;
        dev.gpu = await gpuInfo(page);
        let simple = false;
        try {
          await worldReady(T(120000));
        } catch (error) {
          simple = (await page.locator('[data-view-mode="simple"]').count()) > 0;
          if (!simple) throw error;
        }
        dev.load.landingWorldReadyMs = simple ? null : Date.now() - started;
        dev.load.landing = await page.evaluate(() => {
          const nav = performance.getEntriesByType("navigation")[0];
          const resources = performance.getEntriesByType("resource");
          const byType = {};
          for (const r of resources) {
            const key = r.initiatorType || "other";
            byType[key] = byType[key] || { count: 0, kb: 0 };
            byType[key].count += 1;
            byType[key].kb += Math.round((r.transferSize || 0) / 1024);
          }
          return {
            domContentLoadedMs: Math.round((nav && nav.domContentLoadedEventEnd) || 0),
            loadMs: Math.round((nav && nav.loadEventEnd) || 0),
            documentKB: Math.round(((nav && nav.transferSize) || 0) / 1024),
            resourceCount: resources.length,
            resourceKB: resources.reduce((a, r) => a + Math.round((r.transferSize || 0) / 1024), 0),
            byType,
          };
        });
        await page.waitForTimeout(T(1200));
        return simple ? "간편 보기(3D 없음)" : `월드 준비 ${dev.load.landingWorldReadyMs}ms`;
      },
      { axe: "page" },
    );
    // 2) 가입 폼(입력 후, 제출 전)
    await step(
      "signup",
      async () => {
        const nick = `vf${device.id.replace(/[^a-z0-9]/gi, "").slice(0, 5)}${Date.now().toString(36).slice(-4)}`.slice(0, 12);
        if (device.gender === "female") await page.locator(".mg-segmented-options label").filter({ hasText: "여" }).click();
        await page.getByLabel("닉네임", { exact: false }).fill(nick);
        await page.getByLabel("비밀번호 (필수)", { exact: true }).fill("demo-password-123");
        await page.getByLabel("비밀번호 확인", { exact: false }).fill("demo-password-123");
        await page.getByRole("checkbox", { name: "만 14세 이상입니다" }).check();
        dev.visitor = { nickname: nick, gender: device.gender };
        return `닉네임 ${nick} · ${device.gender}`;
      },
      { axe: ".mg-entry" },
    );
    // 3) 입장 → HUD + 월드 준비 → 기본 시점
    await step(
      "enter",
      async () => {
        const started = Date.now();
        await page.getByRole("button", { name: "MIND GYM 입장하기" }).click();
        await page.locator(".mg-hud").waitFor({ timeout: T(60000) });
        dev.load.enterHudMs = Date.now() - started;
        await worldReady(T(120000));
        dev.load.enterWorldReadyMs = Date.now() - started;
        await page.waitForTimeout(T(1800));
        const view = await world.getAttribute("data-world-view");
        const attrs = await page.evaluate(() => {
          const s = document.querySelector('[data-testid="graphics-surface"]');
          return s ? { tier: s.getAttribute("data-graphics-tier"), viewMode: s.getAttribute("data-view-mode") } : null;
        });
        dev.load.enteredView = view;
        dev.load.graphics = attrs;
        const toast = ((await page.locator(".mg-hud-toast").textContent().catch(() => "")) || "").trim();
        return `시점 ${view} · HUD ${dev.load.enterHudMs}ms · 월드 ${dev.load.enterWorldReadyMs}ms${toast ? ` · 토스트「${toast.slice(0, 40)}」` : ""}`;
      },
      { axe: "page" },
    );
    // 4) 이동(WASD / 조이스틱)
    await step("move", async () => {
      await dismissToast(page);
      await ensureMinimap(page);
      const before = await readMarker(page);
      if (device.kind === "pc") {
        await page.locator(".mgw-world canvas").first().focus();
        await page.keyboard.down("KeyW");
        await page.waitForTimeout(T(800));
        await page.keyboard.up("KeyW");
      } else {
        const joystick = await page.getByTestId("world-joystick").boundingBox();
        if (!joystick) throw new Error("조이스틱(world-joystick)이 보이지 않음");
        const x = joystick.x + joystick.width / 2;
        const y = joystick.y + joystick.height / 2;
        await touchDrag(page, { x, y }, { x, y: y - 55 }, T(800));
      }
      await page.waitForTimeout(T(400));
      const after = await readMarker(page);
      const moved = before && after ? +Math.hypot(after.x - before.x, after.z - before.z).toFixed(2) : null;
      dev.walks.push({ step: "move", before, after, moved });
      if (moved === null) throw new Error("미니맵 마커를 읽지 못함");
      if (moved < 0.25) throw new Error(`이동 거리 ${moved}m (0.25m 미만)`);
      return `${device.kind === "pc" ? "W 키 0.8s" : "조이스틱 0.8s"} → ${moved}m`;
    });
    // 5) 시점 드래그(마우스/터치)
    await step("look", async () => {
      const rect = await canvasRect();
      if (!rect) throw new Error("캔버스 없음");
      const before = await readMarker(page);
      // 드래그 시작점은 HUD 카드·힌트·근처 트레이너 목록이 덮지 않은 캔버스 지점을 고른다(폰에서는 우측 카드가 넓다).
      const spot = await page.evaluate(
        ({ rect, candidates }) => {
          for (const [fx, fy] of candidates) {
            const x = rect.x + rect.width * fx;
            const y = rect.y + rect.height * fy;
            const el = document.elementFromPoint(x, y);
            if (el && el.tagName === "CANVAS" && el.closest(".mgw-world")) return { x, y, fx, fy };
          }
          return null;
        },
        { rect, candidates: [[0.62, 0.42], [0.5, 0.62], [0.7, 0.58], [0.35, 0.5], [0.55, 0.3], [0.8, 0.45]] },
      );
      if (!spot) throw new Error("UI에 덮이지 않은 캔버스 드래그 지점을 찾지 못함(화면 과밀 후보)");
      const y = spot.y;
      const x0 = spot.x;
      if (device.kind === "pc") {
        await page.mouse.move(x0, y);
        await page.mouse.down();
        await page.mouse.move(x0 + 90, y, { steps: 10 });
        await page.mouse.up();
      } else await touchDrag(page, { x: x0, y }, { x: x0 + 90, y });
      await page.waitForTimeout(T(400));
      const after = await readMarker(page);
      const turned = before && after ? +Math.abs(((after.deg - before.deg + 540) % 360) - 180).toFixed(1) : null;
      // 조작 문제 후보: 드래그가 NPC 위에서 끝나면 클릭으로 인식돼 프로필 다이얼로그가 열린다.
      const opened = page.locator('.mg-dialog[role="dialog"]').first();
      const popped = (await opened.isVisible().catch(() => false)) ? ((await opened.locator("h2").first().textContent().catch(() => "")) || "?").trim() : "";
      dev.walks.push({ step: "look", before, after, turnedDeg: turned, dialogOpenedByDrag: popped || null });
      if (popped) await record.extra("look-drag-opened-dialog");
      if (turned === null) throw new Error("미니맵 마커를 읽지 못함");
      if (turned < 2) throw new Error(`시점 회전 ${turned}° (2° 미만)`);
      return `드래그 90px → ${turned}°${popped ? ` · 드래그 종료 시 NPC 프로필「${popped}」열림(조작 문제)` : ""}`;
    });
    // 6) 인포데스크: 입구 옆 하니램봇 카드 → 프로필
    await step("infodesk", async (record) => profileFromNearby(page, device, dev, record, "infodesk"));
    // 7) HUD 하니램봇 안내 패널
    await step(
      "honeyram",
      async () => {
        const contextButton = page.locator(".mg-hud-context button", { hasText: "하니램봇 안내" });
        if (await contextButton.isVisible().catch(() => false)) await contextButton.click();
        else {
          await openNavPanel(page, "메뉴");
          await page.locator("#hud-activity-panel button", { hasText: "하니램봇 안내" }).click();
        }
        await page.getByTestId("honeyram-panel").waitFor({ timeout: T(10000) });
        await page.waitForTimeout(T(600));
        return "하니램봇 패널";
      },
      { axe: "#hud-activity-panel" },
    );
    await closeHudPanel(page).catch(() => {});
    // 8) 구역 걸어가기 + NPC 프로필
    for (const zoneId of ["free", "yoga", "cardio"]) {
      await step(`zone-${zoneId}`, async (record) => {
        const walk = await walkTo(page, zoneId);
        dev.walks.push({ step: `zone-${zoneId}`, ...walk });
        if (!walk.arrived) throw new Error(`도착 실패: 거리 ${walk.distance}m · 상태「${walk.status}」`);
        await page.waitForTimeout(T(800));
        const profile = await profileFromNearby(page, device, dev, record, `zone-${zoneId}`).catch((error) => `프로필 실패: ${errText(error)}`);
        return `${walk.zoneName} 도착 ${walk.ms}ms(미니맵 ${walk.marker && walk.marker.zone}) · ${profile}`;
      });
    }
    // 9) Posing Room → 포징 체험
    await step(
      "zone-posing",
      async (record) => {
        const walk = await walkTo(page, "posing");
        dev.walks.push({ step: "zone-posing", ...walk });
        if (!walk.arrived) throw new Error(`도착 실패: 거리 ${walk.distance}m · 상태「${walk.status}」`);
        const entry = page.getByRole("button", { name: /거울 앞 포징 체험|트레이너 시연 중/ });
        await entry.waitFor({ timeout: T(15000) });
        await record.extra("zone-posing-entry");
        const label = ((await entry.textContent()) || "").trim();
        if (/시연 중/.test(label)) return `포징 무대 시연 중(체험 버튼 비활성) · ${label}`;
        const dialog = page.getByRole("dialog", { name: "포징 체험", exact: true });
        let how = "click";
        if (device.kind === "pc") await entry.click();
        else {
          // 터치 기기: tap으로 열리지 않으면 click 폴백(어느 경로가 통했는지 기록 → 터치 버그 분리).
          how = "tap";
          await entry.tap().catch(() => {});
          if (!(await dialog.isVisible().catch(() => false))) await page.waitForTimeout(T(1500));
          if (!(await dialog.isVisible().catch(() => false))) {
            how = "tap 실패 → click";
            await entry.click();
          }
        }
        await dialog.waitFor({ timeout: T(10000) });
        record.posingOpenedBy = how;
        await dialog.locator("button[aria-pressed]").first().click();
        await page.waitForTimeout(T(1200));
        await record.extra("zone-posing-dialog", "dialog.posing-panel");
        await dialog.getByRole("button", { name: "포징 체험 닫기" }).click();
        await dialog.waitFor({ state: "hidden", timeout: T(8000) }).catch(() => {});
        return `${walk.zoneName} 도착 ${walk.ms}ms · 포즈 선택·닫기 (${how})`;
      },
    );
    // 10) 기구 패널: 정보 → 시연 보기 → 체험하기
    await step(
      "equipment",
      async (record) => {
        await openNavPanel(page, "메뉴");
        await page.locator("#hud-activity-panel button", { hasText: "기구 살펴보기" }).click();
        const dialog = page.getByRole("dialog", { name: "기구 정보", exact: true });
        await dialog.waitFor({ timeout: T(10000) });
        await page.waitForTimeout(T(600));
        await record.extra("equipment-info", "#hud-activity-panel");
        await dialog.getByRole("tab", { name: "시연 보기" }).click();
        await dialog.locator("canvas[data-rig-ready]").first().waitFor({ timeout: T(45000) });
        await page.waitForTimeout(T(1500));
        await record.extra("equipment-demo", "#hud-activity-panel");
        await dialog.getByRole("tab", { name: "체험하기" }).click();
        await dialog.getByTestId("hold-button").waitFor({ timeout: T(20000) });
        await page.waitForTimeout(T(800));
        return "기구 정보 → 시연 → 체험";
      },
      { axe: "#hud-activity-panel" },
    );
    await closeHudPanel(page).catch(() => {});
    // 11) 좌측 패널 4종
    for (const [label, name] of [["출석", "panel-attendance"], ["식단", "panel-meals"], ["운동", "panel-workouts"], ["문의", "panel-inquiries"]]) {
      await step(
        name,
        async () => {
          await openNavPanel(page, label);
          const title = ((await page.locator("#hud-activity-panel h2").first().textContent().catch(() => "")) || "").trim();
          return `패널「${title}」`;
        },
        { axe: "#hud-activity-panel" },
      );
      await closeHudPanel(page).catch(() => {});
    }
    // 12) 설정(HUD)
    await step(
      "settings-hud",
      async (record) => {
        // V-final 결정: 설정은 월드 설정으로 통일돼 HUD 진입점이 없을 수 있다 → 있으면 열고, 없으면 기록만 한다.
        const trigger = page.locator('button[aria-label="설정 열기"]:visible').first();
        if (!(await trigger.isVisible().catch(() => false))) {
          record.axeSkip = true;
          return "HUD 설정 진입점 없음(월드 설정으로 통일)";
        }
        await trigger.click();
        const dialog = page.getByRole("dialog", { name: "나에게 편한 환경", exact: true });
        await dialog.waitFor({ timeout: T(10000) });
        await page.waitForTimeout(T(500));
        return "HUD 설정";
      },
      { axe: '[role="dialog"]' },
    );
    {
      const close = page.locator('button[aria-label="설정 닫기"]');
      if (await close.isVisible().catch(() => false)) await close.click().catch(() => {});
      await page.getByRole("dialog", { name: "나에게 편한 환경", exact: true }).waitFor({ state: "hidden", timeout: T(8000) }).catch(() => {});
    }
    // 13) 설정(월드 내장)
    await step("settings-world", async () => {
      await openWorldSettings(page);
      return "월드 설정(화면 품질·시야각·이동)";
    });
    await closeWorldSettings(page).catch(() => {});
    // 14) 미니맵
    await step("minimap", async () => {
      await ensureMinimap(page);
      const marker = await readMarker(page);
      return `미니맵 ${marker ? `${marker.zone} (${marker.x}, ${marker.z})` : "마커 없음"}`;
    });
    // 15) 전체 지도 → 재입장
    await step(
      "dollhouse",
      async (record) => {
        await worldButton(page, /전체 지도/).click();
        await page.locator('[data-testid="mind-gym-world"][data-world-view="dollhouse"]').waitFor({ timeout: T(10000) });
        await page.waitForTimeout(T(1500));
        await record.extra("dollhouse-view");
        await worldButton(page, /^입장하기$/).click();
        await page.waitForFunction(() => {
          const el = document.querySelector('[data-testid="mind-gym-world"]');
          return el && el.getAttribute("data-world-view") !== "dollhouse";
        }, null, { timeout: T(15000) });
        await page.waitForTimeout(T(3000)); // 입장 플라이인(약 2.2s) 안정화
        return `전체 지도 → 재입장(${await world.getAttribute("data-world-view")})`;
      },
    );
    // 16) FPS 티어(소프트웨어 렌더러)
    if (want("fps") && FPS_SECONDS > 0)
      await step(
        "fps",
        async () => {
          const tiers = TIERS.length ? TIERS : device.kind === "pc" ? ["low", "medium", "high"] : ["low", "medium"];
          await openWorldSettings(page);
          const select = page.locator(".mgw-settings label", { hasText: "화면 품질" }).locator("select");
          const autoLabel = ((await select.locator("option[value=auto]").textContent().catch(() => "")) || "").trim();
          for (const tier of tiers) {
            await select.selectOption(tier);
            await page.waitForTimeout(T(2000));
            const samples = await sampleFrames(page, FPS_SECONDS * 1000);
            dev.fps.push({ tier, ...stats(samples) });
          }
          await select.selectOption("auto");
          await closeWorldSettings(page);
          return `자동=${autoLabel} · ` + dev.fps.map((f) => `${f.tier} ${f.avgFps}fps(p95 ${f.p95ms}ms)`).join(" · ");
        },
        { dom: false, cards: false },
      );
    // 17) 회전(패드·폰) / 창 크기(PC)
    if (device.kind !== "pc") {
      await step("rotate", async (record) => {
        await page.setViewportSize({ width: device.height, height: device.width });
        await page.waitForTimeout(T(1500));
        await record.extra("rotate-landscape");
        await openNavPanel(page, "메뉴").catch(() => {});
        await record.extra("rotate-landscape-menu", "#hud-activity-panel");
        await closeHudPanel(page).catch(() => {});
        return `가로 ${device.height}×${device.width}`;
      });
      await step("rotate-back", async () => {
        await page.setViewportSize({ width: device.width, height: device.height });
        await page.waitForTimeout(T(1500));
        return `세로 복귀 ${device.width}×${device.height}`;
      });
    } else {
      for (const [w, h] of [[1280, 720], [1024, 768]]) {
        await step(`resize-${w}x${h}`, async () => {
          await page.setViewportSize({ width: w, height: h });
          await page.waitForTimeout(T(1500));
          return `창 ${w}×${h}`;
        });
      }
      await step("resize-back", async () => {
        await page.setViewportSize({ width: device.width, height: device.height });
        await page.waitForTimeout(T(1200));
        return `원래 크기 ${device.width}×${device.height}`;
      });
    }
  } catch (error) {
    dev.fatal = errText(error);
    console.error(`  [${device.id}] 치명 오류: ${dev.fatal}`);
  } finally {
    dev.finishedAt = new Date().toISOString();
    await context.close().catch(() => {});
  }
  shared.devices.push(dev);
  fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(dev, null, 2));
  return dev;
}

// ---------------------------------------------------------------------------
// 요약(summary.md)
function writeSummary(results) {
  const lines = [];
  const L = (s = "") => lines.push(s);
  const sum = (arr, fn) => arr.reduce((a, x) => a + fn(x), 0);
  L(`# V-final 자동 점검 요약 (${results.mode}) — ${results.startedAt} → ${results.finishedAt}`);
  L();
  L(`- 대상: ${results.url} · 모드 ${results.mode} · 렌더러: 헤드리스 Chromium + SwiftShader(소프트웨어, 성능 수치는 실기기가 아님)`);
  L(`- 기기 ${results.devices.length}개 · 검사 ${[...CHECKS].join(",")} · FPS 표본 ${FPS_SECONDS}s`);
  if (results.devRoutes && results.devRoutes.length) {
    L(`- 개발용 라우트 응답(프로덕션 서버): ${results.devRoutes.map((r) => `${r.route} ${r.status}`).join(" · ")}`);
  }
  L();
  L(`## 1. 기기별 결과표`);
  L();
  L(`| 기기 | 단계 성공/전체 | 겹침(ui/panel/toast/dialog) | 넘침 | 터치<44 | axe(serious+/전체) | 콘솔 오류/경고 | pageerror | 네트워크 | 랜딩 월드 준비 | 입장→월드 |`);
  L(`|---|---|---|---|---|---|---|---|---|---|---|`);
  for (const d of results.devices) {
    const checks = d.steps.flatMap((s) => Object.entries(s).filter(([k, v]) => (k === "checks" || k.startsWith("checks:")) && v && !v.error).map(([, v]) => v));
    const ov = checks.flatMap((c) => c.overlaps);
    const kinds = ["ui", "panel", "toast", "dialog"].map((k) => uniqBy(ov.filter((o) => o.kind === k).map((o) => ({ ...o, step: "" })), (o) => `${o.a}|${o.b}`).length);
    const off = uniqBy(checks.flatMap((c) => c.offscreen), (o) => o.id).length;
    const tg = uniqBy(checks.flatMap((c) => c.targets), (t) => `${t.id}|${t.w}|${t.h}`).length;
    const axe = d.steps.flatMap((s) => Object.entries(s).filter(([k, v]) => (k === "axe" || k.startsWith("axe:")) && Array.isArray(v)).flatMap(([, v]) => v));
    const axeU = uniqBy(axe, (v) => `${v.id}|${v.impact}`);
    const serious = axeU.filter((v) => v.impact === "serious" || v.impact === "critical").length;
    const errors = d.console.filter((c) => c.type === "error").length;
    const warnings = d.console.filter((c) => c.type === "warning").length;
    L(
      `| ${d.label} | ${d.steps.filter((s) => s.ok).length}/${d.steps.length}${d.fatal ? " ⚠" : ""} | ${kinds.join("/")} | ${off} | ${tg} | ${serious}/${axeU.length} | ${errors}/${warnings} | ${d.pageErrors.length} | ${d.network.length} | ${d.load.landingWorldReadyMs ?? "-"}ms | ${d.load.enterWorldReadyMs ?? "-"}ms |`,
    );
  }
  L();
  L(`## 2. FPS(티어별, 소프트웨어 렌더러 — 실기기 성능 아님)`);
  L();
  L(`| 기기 | 티어 | 평균 fps | p50 ms | p95 ms | 최대 ms | 프레임 |`);
  L(`|---|---|---|---|---|---|---|`);
  for (const d of results.devices) for (const f of d.fps) L(`| ${d.label} | ${f.tier} | ${f.avgFps} | ${f.p50ms} | ${f.p95ms} | ${f.maxMs} | ${f.frames} |`);
  L();
  L(`## 3. 로딩 시간`);
  L();
  L(`| 기기 | 랜딩 DCL(측정) | 랜딩 DCL(nav) | load | 문서 KB | 리소스 수/KB | 랜딩 월드 준비 | 입장→HUD | 입장→월드 준비 | 입장 시점 | 그래픽 티어/모드 | GPU |`);
  L(`|---|---|---|---|---|---|---|---|---|---|---|---|`);
  for (const d of results.devices) {
    const l = d.load.landing || {};
    L(
      `| ${d.label} | ${d.load.landingDomContentLoadedMs ?? "-"} | ${l.domContentLoadedMs ?? "-"} | ${l.loadMs ?? "-"} | ${l.documentKB ?? "-"} | ${l.resourceCount ?? "-"}/${l.resourceKB ?? "-"} | ${d.load.landingWorldReadyMs ?? "-"} | ${d.load.enterHudMs ?? "-"} | ${d.load.enterWorldReadyMs ?? "-"} | ${d.load.enteredView ?? "-"} | ${d.load.graphics ? `${d.load.graphics.tier}/${d.load.graphics.viewMode}` : "-"} | ${d.gpu ? String(d.gpu.renderer).slice(0, 40) : "-"} |`,
    );
  }
  for (const d of results.devices) {
    L();
    L(`## 기기: ${d.label} (${d.id}) · ${d.viewport.width}×${d.viewport.height} @${d.dpr}x${d.fatal ? ` · ⚠ 치명 오류: ${d.fatal}` : ""}`);
    L();
    L(`### 단계`);
    L();
    L(`| 단계 | 결과 | ms | 겹침 | 넘침 | 터치<44 | axe | 메모 | 스크린샷 |`);
    L(`|---|---|---|---|---|---|---|---|---|`);
    for (const s of d.steps) {
      const c = s.checks && !s.checks.error ? s.checks : null;
      const shots = [s.shot, ...(s.extraShots || [])].filter(Boolean).map((p) => `\`${p}\``).join(" ");
      L(`| ${s.name} | ${s.ok ? "✅" : "❌ " + (s.error || "")} | ${s.ms} | ${c ? c.overlaps.length : "-"} | ${c ? c.offscreen.length : "-"} | ${c ? c.targets.length : "-"} | ${s.axe ? s.axe.length : "-"} | ${(s.note || "").replace(/\|/g, "/")} | ${shots} |`);
    }
    const checkEntries = d.steps.flatMap((s) => Object.entries(s).filter(([k, v]) => (k === "checks" || k.startsWith("checks:")) && v && !v.error).map(([k, v]) => ({ step: k === "checks" ? s.name : k.slice(7), ...v })));
    const overlaps = uniqBy(checkEntries.flatMap((c) => c.overlaps.map((o) => ({ ...o, step: c.step }))), (o) => `${o.kind}|${o.a}|${o.b}`);
    L();
    L(`### ① 겹침 (${overlaps.length}쌍, 종류: ui=일반 UI끼리, panel=HUD 패널과, toast=토스트와, dialog=모달과)`);
    L();
    if (overlaps.length) {
      L(`| 종류 | A | B | 교차 px² | 작은 쪽 대비 | A rect | B rect | 단계 |`);
      L(`|---|---|---|---|---|---|---|---|`);
      for (const o of overlaps.sort((p, q) => (p.kind === "ui" ? -1 : 1) - (q.kind === "ui" ? -1 : 1) || q.area - p.area))
        L(`| ${o.kind} | ${o.a} | ${o.b} | ${o.area} | ${o.ratio} | ${JSON.stringify(o.rectA)} | ${JSON.stringify(o.rectB)} | ${o.steps.join(", ")} |`);
    } else L(`없음`);
    const offscreen = uniqBy(checkEntries.flatMap((c) => c.offscreen.map((o) => ({ ...o, step: c.step }))), (o) => o.id);
    L();
    L(`### ① 화면 밖 넘침 (${offscreen.length}) · 가로 스크롤: ${checkEntries.filter((c) => c.overflow.horizontal).map((c) => `${c.step}(${c.overflow.scrollWidth}>${c.overflow.vw})`).join(", ") || "없음"}`);
    L();
    for (const o of offscreen) L(`- ${o.id} rect ${JSON.stringify(o.rect)} 넘침 ${JSON.stringify(o.over)} — ${o.steps.join(", ")}`);
    const targets = uniqBy(checkEntries.flatMap((c) => c.targets.map((t) => ({ ...t, step: c.step }))), (t) => `${t.id}|${t.w}|${t.h}`);
    L();
    L(`### ① 터치 타깃 < 44px (${targets.length})`);
    L();
    for (const t of targets) L(`- ${t.id} ${t.w}×${t.h}${t.inlineText ? " (본문 링크)" : ""}${t.type ? ` type=${t.type}` : ""} — ${t.steps.join(", ")}`);
    const fit = checkEntries.flatMap((c) => c.fit.map((f) => ({ ...f, step: c.step })));
    L();
    L(`### ⑥ 레이아웃 맞춤(캔버스·HUD) 불일치 (${fit.length})`);
    L();
    for (const f of fit) L(`- ${f.step}: ${JSON.stringify(f)}`);
    if (MODE === "dev") {
      const cardEntries = d.steps.flatMap((s) => Object.entries(s).filter(([k, v]) => (k === "cards" || k.startsWith("cards:")) && v && v.available).map(([k, v]) => ({ step: k === "cards" ? s.name : k.slice(6), ...v })));
      const cc = cardEntries.flatMap((c) => (c.cardOverlaps || []).map((o) => ({ ...o, step: c.step })));
      const cu = cardEntries.flatMap((c) => (c.uiOverlaps || []).map((o) => ({ ...o, step: c.step })));
      L();
      L(`### ② 3D 이름표·카드 겹침 — 카드끼리 ${cc.length}건, 카드-UI ${cu.length}건 (기하 계산 후보, 벽 가림은 스크린샷으로 확인)`);
      L();
      for (const o of uniqBy(cc, (o) => `${o.a}|${o.b}`)) L(`- 카드 ${o.a} × ${o.b} 교차 ${o.area}px² — ${o.steps.join(", ")}`);
      for (const o of uniqBy(cu, (o) => `${o.card}|${o.ui}`)) L(`- 카드 ${o.card} × UI ${o.ui} 교차 ${o.area}px² — ${o.steps.join(", ")}`);
    }
    const axe = uniqBy(d.steps.flatMap((s) => Object.entries(s).filter(([k, v]) => (k === "axe" || k.startsWith("axe:")) && Array.isArray(v)).flatMap(([k, v]) => v.map((x) => ({ ...x, step: k === "axe" ? s.name : k.slice(4) })))), (v) => `${v.id}|${v.impact}|${v.targets[0]}`);
    L();
    L(`### ⑤ axe 위반 (${axe.length})`);
    L();
    for (const v of axe.sort((p, q) => ["critical", "serious", "moderate", "minor"].indexOf(p.impact) - ["critical", "serious", "moderate", "minor"].indexOf(q.impact)))
      L(`- [${v.impact}] ${v.id} — ${v.help} · ${v.nodes}개 · ${v.targets.join(" ; ")} — ${v.steps.join(", ")}`);
    L();
    L(`### ③ 콘솔·pageerror·네트워크 (오류 ${d.console.filter((c) => c.type === "error").length}, 경고 ${d.console.filter((c) => c.type === "warning").length}, pageerror ${d.pageErrors.length}, 네트워크 ${d.network.length})`);
    L();
    for (const c of uniqBy(d.console, (c) => `${c.type}|${c.text}`)) L(`- console.${c.type}: ${c.text.replace(/\n/g, " ")} — ${c.steps.join(", ")}`);
    for (const e of uniqBy(d.pageErrors, (e) => e.message)) L(`- pageerror: ${e.message} — ${e.steps.join(", ")}`);
    for (const n of uniqBy(d.network, (n) => `${n.kind}|${n.status || n.error}|${n.url}`)) L(`- network ${n.kind} ${n.status || n.error}: ${n.url} — ${n.steps.join(", ")}`);
    const cand = checkEntries.map((c) => ({ step: c.step, ...c.candidates }));
    const dup = uniqBy(cand.flatMap((c) => c.duplicates.map((x) => ({ ...x, step: c.step }))), (x) => x.name);
    const links = uniqBy(cand.flatMap((c) => c.devLinks.map((x) => ({ ...x, step: c.step }))), (x) => x.href);
    const texts = uniqBy(cand.flatMap((c) => c.texts.map((x) => ({ ...x, step: c.step }))), (x) => x.text);
    const markers = uniqBy(cand.flatMap((c) => c.devMarkers.map((x) => ({ id: x, step: c.step }))), (x) => x.id);
    L();
    L(`### ⑦ 불필요 요소 후보 (중복 이름 ${dup.length} · /dev 링크 ${links.length} · 의심 문구 ${texts.length} · 개발 표시 ${markers.length})`);
    L();
    for (const x of dup) L(`- 같은 이름 버튼/링크 ${x.count}개「${x.name}」 ${x.where.join(" / ")} — ${x.steps.join(", ")}`);
    for (const x of links) L(`- /dev 링크 ${x.href} (${x.id}) — ${x.steps.join(", ")}`);
    for (const x of texts) L(`- 문구「${x.text}」 ${x.where} — ${x.steps.join(", ")}`);
    for (const x of markers) L(`- 개발 표시 ${x.id} — ${x.steps.join(", ")}`);
    if (d.walks.length) {
      L();
      L(`### 이동 기록`);
      L();
      for (const w of d.walks)
        L(`- ${w.step}: ${w.moved !== undefined ? `${w.moved}m` : ""}${w.turnedDeg !== undefined ? `${w.turnedDeg}°` : ""}${w.zoneName ? `${w.zoneName} ${w.arrived ? "도착" : "미도착"} ${w.ms}ms 거리 ${w.distance}m 상태「${w.status}」` : ""}`);
    }
  }
  fs.writeFileSync(path.join(OUT, "summary.md"), lines.join("\n") + "\n");
}

// ---------------------------------------------------------------------------
(async () => {
  if (flag("list")) {
    console.log("devices:", DEVICES.map((d) => `${d.id} (${d.label})`).join(", "));
    console.log("steps:", STEP_NAMES.join(", "));
    return;
  }
  fs.mkdirSync(OUT, { recursive: true });
  const resultsPath = path.join(OUT, "results.json");
  if (flag("summary-only")) {
    writeSummary(JSON.parse(fs.readFileSync(resultsPath, "utf8")));
    console.log("summary.md 재생성:", path.join(OUT, "summary.md"));
    return;
  }
  const selected = DEVICES.filter((d) => DEVICE_FILTER.includes("all") || DEVICE_FILTER.includes(d.id));
  if (!selected.length) throw new Error(`기기 선택이 비었습니다: --devices ${DEVICE_FILTER.join(",")}`);
  const results = { url: BASE, mode: MODE, startedAt: new Date().toISOString(), checks: [...CHECKS], fpsSeconds: FPS_SECONDS, devices: [], devRoutes: [] };
  const browser = await chromium.launch({ headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  try {
    if (want("devroutes")) {
      const probe = await browser.newContext();
      for (const route of ["/dev/ui", "/dev/smoke", "/dev/sim", "/dev/npc", "/admin", "/trainer", "/privacy", "/terms"]) {
        try {
          const response = await probe.request.get(`${BASE}${route}`, { timeout: T(30000), maxRedirects: 0 });
          results.devRoutes.push({ route, status: response.status() });
        } catch (error) {
          results.devRoutes.push({ route, status: `error: ${errText(error)}` });
        }
      }
      await probe.close();
      console.log("routes:", results.devRoutes.map((r) => `${r.route}=${r.status}`).join(" "));
    }
    for (const device of selected) {
      await runDevice(browser, device, results);
      fs.writeFileSync(resultsPath, JSON.stringify(results, null, 2));
    }
  } finally {
    await browser.close().catch(() => {});
  }
  results.finishedAt = new Date().toISOString();
  fs.writeFileSync(resultsPath, JSON.stringify(results, null, 2));
  writeSummary(results);
  const failed = results.devices.flatMap((d) => d.steps.filter((s) => !s.ok).map((s) => `${d.id}/${s.name}`));
  console.log(`\n저장: ${resultsPath}\n요약: ${path.join(OUT, "summary.md")}\n실패 단계 ${failed.length}: ${failed.join(", ") || "없음"}`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
