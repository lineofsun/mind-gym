"use client";
import { VisitorAvatar } from "./visitor-avatar";
/* eslint-disable react-hooks/immutability -- R3F 카메라와 프레임 런타임은 명령형 자원입니다. React UI는 별도의 Zustand 스냅샷만 구독합니다. */
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  Euler,
  Group,
  PerspectiveCamera,
  Raycaster,
  Vector2,
  Vector3,
  DoubleSide,
} from "three";
import { getGPUTier } from "detect-gpu";
import { layout } from "@/lib/world/layout";
import { entryCamera, FIRST_PERSON_CAMERA } from "@/lib/world/entry-camera";
import { BABY_THIRD_PERSON_FOCUS_Y } from "@/lib/characters/baby-dimensions";
import { pointInPolygon } from "@/lib/world/geometry";
import { CapsuleCollision } from "@/lib/world/physics";
import { createNavigation } from "@/lib/world/navigation";
import { percentile, sampledTier } from "@/lib/world/quality";
import { exerciseIdForEquipment } from "@/lib/world/equipment-exercise";
import { useWorld } from "./world-context";
import type { Vec3, ViewMode, WorldCanvasProps } from "@/lib/world/types";
const KEY_CODES: Record<string, string> = {
  KeyW: "w",
  KeyA: "a",
  KeyS: "s",
  KeyD: "d",
  ArrowUp: "arrowup",
  ArrowDown: "arrowdown",
  ArrowLeft: "arrowleft",
  ArrowRight: "arrowright",
  ShiftLeft: "shift",
  ShiftRight: "shift",
  KeyV: "v",
  KeyM: "m",
  KeyE: "e",
  Escape: "escape",
};

export function PlayerController({
  interactive = true,
  nickname,
  gender,
}: WorldCanvasProps) {
  const { camera, gl, scene, size } = useThree();
  const { runtime, store } = useWorld();
  const avatar = useRef<Group>(null);
  const timer = useRef({
    sample: 0,
    ui: 0,
    stuck: 0,
    last: new Vector3(),
    frames: [] as number[],
    qualityWindows: 0,
  });
  const scratch = useRef({
    eye: new Vector3(),
    desired: new Vector3(),
    focus: new Vector3(),
    ray: new Raycaster(),
    forward: new Vector3(),
    euler: new Euler(0, 0, 0, "YXZ"),
    orbit: 0.7,
    orbitDistance: 35,
    indoorMin: new Vector3(0.35, 0.35, 0.35),
    indoorMax: new Vector3(
      layout.building.width - 0.35,
      layout.building.ceiling - 0.3,
      layout.building.depth - 0.35,
    ),
  });
  useEffect(() => {
    let cancelled = false;
    const physics = new CapsuleCollision(layout);
    runtime.physics = physics;
    const mobile = matchMedia("(pointer: coarse)").matches;
    store.setState({ mobile });
    createNavigation(layout)
      .then((nav) => {
        if (cancelled) {
          nav.dispose();
          return;
        }
        runtime.navigation = nav;
        store.setState({
          ready: true,
          status: mobile
            ? "조이스틱으로 천천히 걸어 보세요."
            : "WASD 또는 방향키로 천천히 걸어 보세요.",
        });
      })
      .catch((error) => {
        if (!cancelled) store.setState({ status: String(error) });
      });
    const context = gl.getContext(),
      debug = context.getExtension("WEBGL_debug_renderer_info");
    const renderer = String(
      debug
        ? context.getParameter(debug.UNMASKED_RENDERER_WEBGL)
        : context.getParameter(context.RENDERER),
    );
    store.setState({ renderer });
    // 패키지와 같은 버전의 로컬 벤치마크를 사용하고 실제 프레임 표본으로 보정한다.
    // V1 리뷰(H1): three의 라이브 GL 컨텍스트를 넘기면 iOS에서 detect-gpu가 핑거프린트 드로우로
    // viewport/clearColor 상태를 바꿔 흰 화면이 남을 수 있다. 이미 읽은 렌더러 문자열만 넘긴다.
    getGPUTier({
      override: { renderer },
      benchmarksURL: "/models/env/gpu-benchmarks",
    })
      .then((result) => {
        if (!cancelled && store.getState().qualityMode === "auto")
          store.setState({
            // ADR-007(베타): 자동 판별 상한은 PC Medium·모바일 Low(그림자·후처리 없음).
            // "높음"은 설정에서 수동으로만 고른다.
            quality:
              result.type === "BLOCKLISTED" ||
              result.tier === 0 ||
              mobile ||
              (result.type === "BENCHMARK" && result.tier < 2)
                ? "low"
                : "medium",
          });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      runtime.stop();
      runtime.navigation?.dispose();
      runtime.navigation = null;
      runtime.physics = null;
      physics.dispose();
    };
  }, [gl, runtime, store]);

  useEffect(() => {
    const canvas = gl.domElement;
    canvas.tabIndex = interactive ? 0 : -1;
    canvas.setAttribute(
      "aria-label",
      interactive
        ? "가상 헬스장 3D 화면. WASD 이동, 드래그 시점, 휠 확대와 축소, V 시점 전환, M 전체 보기"
        : "입구에서 인포데스크를 바라보는 헬스장 미리보기",
    );
    if (interactive) canvas.focus({ preventScroll: true });
    const pointers = new Map<
      number,
      { x: number; y: number; startX: number; startY: number; type: string }
    >();
    let pinchDistance = 0;
    const editable = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      !!target.closest("input,select,textarea,button,[contenteditable=true]");
    const clear = () => {
      runtime.stop();
      store.setState({ moving: false });
    };
    const lockChange = () => {
      const locked = document.pointerLockElement === canvas;
      store.setState({ locked });
      if (!locked) {
        runtime.keys.clear();
        store.setState({
          status: "마우스가 풀렸어요. 바닥 클릭 또는 드래그로 둘러보세요.",
        });
      }
    };
    const requestLock = () => {
      if (
        store.getState().view === "first" &&
        !store.getState().mobile &&
        document.pointerLockElement !== canvas
      )
        try {
          const request = canvas.requestPointerLock();
          request?.catch(() =>
            store.setState({
              status:
                "마우스 잠금을 사용할 수 없어 드래그 시점으로 전환했어요.",
            }),
          );
        } catch {
          store.setState({ status: "드래그로 시점을 돌릴 수 있어요." });
        }
    };
    const cast = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const p =
        document.pointerLockElement === canvas
          ? new Vector2(0, 0)
          : new Vector2(
              ((clientX - rect.left) / rect.width) * 2 - 1,
              (-(clientY - rect.top) / rect.height) * 2 + 1,
            );
      const ray = scratch.current.ray;
      ray.setFromCamera(p, camera);
      const hits = ray.intersectObjects(scene.children, true);
      const hit = hits.find(
        (h) => h.object.userData.floor || h.object.userData.equipment,
      );
      if (hit?.object.userData.equipment) {
        const ids = hit.object.userData.ids as string[];
        store.setState({ selected: ids[hit.instanceId ?? 0] });
        return;
      }
      if (hit?.object.userData.floor && store.getState().clickToMove) {
        if (store.getState().view === "dollhouse")
          store.setState({ status: "입장한 뒤 바닥을 눌러 이동할 수 있어요." });
        else runtime.requestMove([hit.point.x, 0, hit.point.z], store);
      }
    };
    const down = (event: PointerEvent) => {
      if (!interactive) return;
      if (event.button !== 0 && event.button !== 2) return;
      canvas.focus({ preventScroll: true });
      pointers.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
        startX: event.clientX,
        startY: event.clientY,
        type: event.pointerType,
      });
      if (!document.pointerLockElement)
        canvas.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!interactive) return;
      const current = pointers.get(event.pointerId);
      const locked = document.pointerLockElement === canvas;
      if (!locked && !current) return;
      const dx = locked ? event.movementX : event.clientX - current!.x,
        dy = locked ? event.movementY : event.clientY - current!.y;
      if (current) {
        current.x = event.clientX;
        current.y = event.clientY;
      }
      if (pointers.size === 2 && store.getState().view === "third") {
        const [a, b] = [...pointers.values()],
          distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDistance)
          runtime.zoom = Math.max(
            1.5,
            Math.min(6, runtime.zoom - (distance - pinchDistance) * 0.015),
          );
        pinchDistance = distance;
        return;
      }
      if (store.getState().view === "dollhouse") {
        scratch.current.orbit -= dx * 0.004;
        return;
      }
      runtime.yaw -= dx * 0.0025;
      runtime.pitch = Math.max(
        -1.15,
        Math.min(1.15, runtime.pitch - dy * 0.0025),
      );
    };
    const up = (event: PointerEvent) => {
      if (!interactive) return;
      const current = pointers.get(event.pointerId);
      pointers.delete(event.pointerId);
      pinchDistance = 0;
      if (
        current &&
        Math.hypot(
          event.clientX - current.startX,
          event.clientY - current.startY,
        ) < 7 &&
        event.button === 0
      ) {
        cast(event.clientX, event.clientY);
        if (current.type === "mouse") requestLock();
      }
    };
    const cancel = (event: PointerEvent) => {
      pointers.delete(event.pointerId);
      pinchDistance = 0;
      runtime.stick = { x: 0, y: 0 };
    };
    const wheel = (event: WheelEvent) => {
      if (!interactive) return;
      event.preventDefault();
      if (store.getState().view === "dollhouse")
        scratch.current.orbitDistance = Math.max(
          27,
          Math.min(55, scratch.current.orbitDistance + event.deltaY * 0.02),
        );
      else if (store.getState().view === "third")
        runtime.zoom = Math.max(
          1.5,
          Math.min(6, runtime.zoom + event.deltaY * 0.005),
        );
    };
    // V1 리뷰(M4): 한글 IME에서는 event.key가 "ㅈ" 등으로 오므로 물리 키(code)로 먼저 판정한다.
    const keyOf = (event: KeyboardEvent) =>
      KEY_CODES[event.code] ?? event.key.toLowerCase();
    const keydown = (event: KeyboardEvent) => {
      if (
        !interactive ||
        editable(event.target) ||
        !(
          canvas === document.activeElement ||
          document.pointerLockElement === canvas
        )
      )
        return;
      const key = keyOf(event);
      if (
        [
          "w",
          "a",
          "s",
          "d",
          "arrowup",
          "arrowdown",
          "arrowleft",
          "arrowright",
          "shift",
        ].includes(key)
      ) {
        event.preventDefault();
        runtime.path = [];
        runtime.target = null;
        runtime.tourIndex = -1;
        runtime.keys.add(key);
      }
      if (!event.repeat && key === "v") {
        store.setState((s) => ({
          view: s.view === "first" ? "third" : "first",
        }));
        runtime.stop();
      }
      if (!event.repeat && key === "m") {
        store.setState((s) => ({
          view: s.view === "dollhouse" ? "first" : "dollhouse",
        }));
        runtime.stop();
        if (document.pointerLockElement === canvas) document.exitPointerLock();
      }
      if (key === "escape") {
        if (document.pointerLockElement === canvas) document.exitPointerLock();
        runtime.stop();
        runtime.tourIndex = -1;
        store.setState({ selected: null, moving: false });
      }
      if (key === "e")
        cast(
          canvas.getBoundingClientRect().left + canvas.clientWidth / 2,
          canvas.getBoundingClientRect().top + canvas.clientHeight / 2,
        );
    };
    const keyup = (event: KeyboardEvent) => runtime.keys.delete(keyOf(event));
    const visibility = () => {
      if (document.hidden) {
        clear();
        runtime.frames = [];
        timer.current.frames = [];
      }
    };
    const contextLost = (event: Event) => {
      event.preventDefault();
      clear();
      store.setState({
        contextLost: true,
        ready: false,
        status: "3D 화면 연결이 끊겼어요. 복구를 기다리고 있어요.",
      });
    };
    const contextRestored = () =>
      store.setState({
        contextLost: false,
        ready: !!runtime.navigation,
        status: "3D 화면을 복구했어요. 다시 걸어 보세요.",
      });
    const prevent = (event: Event) => event.preventDefault();
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", cancel);
    canvas.addEventListener("wheel", wheel, { passive: false });
    canvas.addEventListener("contextmenu", prevent);
    canvas.addEventListener("webglcontextlost", contextLost);
    canvas.addEventListener("webglcontextrestored", contextRestored);
    // V1 배선: T08 패널의 "이 기구 위치 안내" → 해당 운동의 기구까지 걸어간다(내비메시 최근접점).
    const navigateToEquipment = (event: Event) => {
      if (!interactive) return;
      const id = (event as CustomEvent<{ exerciseId?: string }>).detail
        ?.exerciseId;
      if (!id) return;
      const candidates = layout.equipment.filter(
        (e) => exerciseIdForEquipment(e) === id,
      );
      const target = candidates.find((e) => e.interactive) ?? candidates[0];
      if (!target) return;
      const moved = runtime.requestMove(
        [target.pos[0], 0, target.pos[2]],
        store,
      );
      store.setState({
        status: moved
          ? `${layout.catalog[target.type]?.nameKo ?? "기구"} 쪽으로 걸어갑니다.`
          : "그 기구까지 가는 길을 찾지 못했어요.",
      });
    };
    window.addEventListener(
      "mind-gym:navigate-to-equipment",
      navigateToEquipment,
    );
    const setView = (event: Event) => {
      if (!interactive) return;
      const view = (event as CustomEvent<ViewMode>).detail;
      if (!["first", "third", "dollhouse"].includes(view)) return;
      runtime.stop();
      store.setState({ view });
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      canvas.focus({ preventScroll: true });
    };
    window.addEventListener("mind-gym:set-view", setView);
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("pointerlockchange", lockChange);
    if (process.env.NODE_ENV === "development") {
      const host = window as unknown as Record<string, unknown>;
      host.__MIND_GYM__ = {
        snapshot: () => ({
          ...store.getState(),
          zoom: runtime.zoom,
          camera: {
            position: camera.position.toArray(),
            direction: camera.getWorldDirection(new Vector3()).toArray(),
            fov: camera instanceof PerspectiveCamera ? camera.fov : null,
            near: camera.near,
            far: camera.far,
          },
          rendererInfo: {
            geometries: gl.info.memory.geometries,
            textures: gl.info.memory.textures,
            pixelRatio: gl.getPixelRatio(),
            drawingBuffer: [gl.domElement.width, gl.domElement.height],
          },
          pathLength: runtime.path.length,
          position: runtime.position.toArray(),
          samples: [...runtime.frames],
        }),
        navigateTo: (id: string) => {
          const p = layout.waypoints[id];
          return interactive && !!p && runtime.requestMove(p, store);
        },
        // V1 E2E: 기구 선택 → 호스트 onEquipmentSelect(기구 패널) 경로를 결정적으로 검사한다.
        selectEquipment: (id: string) => {
          if (!layout.equipment.some((e) => e.id === id)) return false;
          store.setState({ selected: id });
          return true;
        },
        project: (point: Vec3) => {
          const p = new Vector3(...point).project(camera);
          const r = canvas.getBoundingClientRect();
          return {
            x: r.left + ((p.x + 1) * r.width) / 2,
            y: r.top + ((1 - p.y) * r.height) / 2,
          };
        },
      };
    }
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("wheel", wheel);
      canvas.removeEventListener("contextmenu", prevent);
      canvas.removeEventListener("webglcontextlost", contextLost);
      canvas.removeEventListener("webglcontextrestored", contextRestored);
      window.removeEventListener(
        "mind-gym:navigate-to-equipment",
        navigateToEquipment,
      );
      window.removeEventListener("mind-gym:set-view", setView);
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("pointerlockchange", lockChange);
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      if (process.env.NODE_ENV === "development")
        delete (window as unknown as Record<string, unknown>).__MIND_GYM__;
    };
  }, [camera, gl, interactive, runtime, scene, store]);

  useFrame((_, rawDelta) => {
    if (document.hidden || store.getState().contextLost) return;
    const delta = Math.min(rawDelta, 0.045),
      state = store.getState(),
      s = scratch.current,
      t = timer.current;
    if (runtime.flyRequested) {
      runtime.flyRequested = false;
      runtime.flyProgress = state.reducedMotion ? 1 : 0;
      runtime.flyStart.copy(camera.position);
      runtime.position.set(...layout.spawn.pos);
      runtime.yaw = entryCamera(layout).yaw;
      runtime.pitch = 0;
      // V-final: 전체 지도에서 재입장하면 이전 시점(기본 근접 시점)으로 돌아간다.
      store.setState({
        view: runtime.lastView ?? "first",
        flying: !state.reducedMotion,
      });
      if (state.reducedMotion) runtime.onEntered?.();
    }
    let moving = false;
    if (
      interactive &&
      state.ready &&
      state.view !== "dollhouse" &&
      !state.flying
    ) {
      const forward =
        (runtime.keys.has("w") || runtime.keys.has("arrowup") ? 1 : 0) -
        (runtime.keys.has("s") || runtime.keys.has("arrowdown") ? 1 : 0) -
        runtime.stick.y;
      const right =
        (runtime.keys.has("d") || runtime.keys.has("arrowright") ? 1 : 0) -
        (runtime.keys.has("a") || runtime.keys.has("arrowleft") ? 1 : 0) +
        runtime.stick.x;
      const magnitude = Math.hypot(forward, right);
      if (magnitude > 0.05) {
        runtime.path = [];
        runtime.tourIndex = -1;
        const speed =
          ((runtime.keys.has("shift") ? 4.8 : 2.6) * delta) /
          Math.max(1, magnitude);
        const dx =
          (-Math.sin(runtime.yaw) * forward + Math.cos(runtime.yaw) * right) *
          speed;
        const dz =
          (-Math.cos(runtime.yaw) * forward - Math.sin(runtime.yaw) * right) *
          speed;
        runtime.avatarYaw = Math.atan2(dx, dz);
        runtime.physics?.move(runtime.position, dx, dz);
        moving = true;
      } else if (runtime.path.length) {
        const target = runtime.path[0];
        const dx = target.x - runtime.position.x,
          dz = target.z - runtime.position.z,
          distance = Math.hypot(dx, dz);
        if (distance < 0.1) {
          runtime.path.shift();
        } else {
          const step = Math.min(distance, delta * 2.8);
          runtime.avatarYaw = Math.atan2(dx, dz);
          t.last.copy(runtime.position);
          runtime.physics?.move(
            runtime.position,
            (dx / distance) * step,
            (dz / distance) * step,
          );
          moving = true;
          t.stuck =
            runtime.position.distanceTo(t.last) < 0.001 ? t.stuck + delta : 0;
          if (t.stuck > 1) {
            runtime.stop();
            runtime.tourIndex = -1;
            t.stuck = 0;
            store.setState({
              status: "이동을 멈췄어요. 조금 더 넓은 바닥을 선택해 주세요.",
            });
          }
        }
        if (!runtime.path.length) {
          runtime.target = null;
          store.setState({ status: "도착했어요. 주변 기구를 눌러 보세요." });
        }
      }
      if (!runtime.path.length && runtime.tourIndex >= 0) {
        runtime.tourIndex++;
        const stop = layout.tour[runtime.tourIndex];
        if (stop) {
          if (!runtime.requestMove(layout.waypoints[stop], store))
            runtime.tourIndex = -1;
        } else {
          runtime.tourIndex = -1;
          store.setState({ status: "모든 구역을 둘러봤어요." });
        }
      }
    }
    if (state.view === "dollhouse") {
      const distance =
        s.orbitDistance / Math.min(1, size.width / size.height / 1.4);
      camera.position.set(
        16 + Math.sin(s.orbit) * distance,
        distance * 0.82,
        10 + Math.cos(s.orbit) * distance,
      );
      camera.lookAt(16, 0, 10);
    } else if (runtime.flyProgress < 1) {
      runtime.flyProgress = Math.min(1, runtime.flyProgress + delta / 2.2);
      const p = runtime.flyProgress,
        ease = p * p * (3 - 2 * p);
      s.eye.set(
        runtime.position.x,
        FIRST_PERSON_CAMERA.eyeHeight,
        runtime.position.z,
      );
      camera.position.lerpVectors(runtime.flyStart, s.eye, ease);
      s.desired.set(...layout.waypoints.reception);
      s.desired.y = FIRST_PERSON_CAMERA.eyeHeight;
      camera.lookAt(s.desired);
      if (p === 1) {
        store.setState({
          flying: false,
          status: "어서 오세요. WASD 또는 조이스틱으로 걸어 보세요.",
        });
        runtime.onEntered?.();
      }
    } else {
      s.eye.copy(runtime.position);
      s.eye.y += FIRST_PERSON_CAMERA.eyeHeight;
      s.euler.set(runtime.pitch, runtime.yaw, 0);
      camera.quaternion.setFromEuler(s.euler);
      if (state.view === "third") {
        s.eye.y = runtime.position.y + BABY_THIRD_PERSON_FOCUS_Y;
        s.forward.set(0, 0, 1).applyEuler(s.euler);
        s.focus.copy(s.eye);
        s.focus.x += Math.cos(runtime.yaw) * 0.42;
        s.focus.z -= Math.sin(runtime.yaw) * 0.42;
        s.desired.copy(s.focus).addScaledVector(s.forward, runtime.zoom);
        s.desired.y += 0.25;
        s.desired.clamp(s.indoorMin, s.indoorMax);
        s.forward.copy(s.desired).sub(s.eye).normalize();
        s.ray.set(s.eye, s.forward);
        const wall = runtime.physics?.bvh.raycastFirst(
          s.ray.ray,
          DoubleSide,
          0.05,
          s.eye.distanceTo(s.desired),
        );
        if (wall)
          s.desired
            .copy(s.eye)
            .addScaledVector(s.forward, Math.max(0.05, wall.distance - 0.18));
        camera.position.copy(s.desired);
        camera.lookAt(s.focus);
      } else camera.position.copy(s.eye);
    }
    if (camera instanceof PerspectiveCamera) {
      const fov = state.view === "dollhouse" ? 48 : state.fov;
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }
    camera.layers.set(0);
    if (state.view !== "first") camera.layers.enable(1);
    if (avatar.current) {
      avatar.current.position.copy(runtime.position);
      avatar.current.rotation.y = runtime.avatarYaw;
    }
    t.ui += delta;
    t.sample += rawDelta;
    if (rawDelta > 0) {
      // V1 리뷰(M1): 탭 전환·셰이더 컴파일 같은 250ms 초과 정지는 자동 품질 판정 표본에서 제외한다.
      if (rawDelta < 0.25) t.frames.push(rawDelta * 1000);
      runtime.frames.push(rawDelta * 1000);
      if (runtime.frames.length > 3600) runtime.frames.shift();
    }
    if (t.ui > 0.1) {
      t.ui = 0;
      const zone = layout.zones.find((z) =>
        pointInPolygon([runtime.position.x, runtime.position.z], z.polygon),
      );
      store.setState({
        position: runtime.position.toArray() as Vec3,
        yaw: runtime.yaw,
        zone: zone?.id ?? "entrance",
        moving,
      });
    }
    if (t.sample > 3 && t.frames.length > 10) {
      const mean = t.frames.reduce((a, b) => a + b, 0) / t.frames.length;
      store.setState({
        fps: 1000 / mean,
        frameP95: percentile(t.frames, 0.95),
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
      });
      t.qualityWindows++;
      if (state.qualityMode === "auto" && t.qualityWindows > 1)
        store.setState({
          quality: sampledTier(state.quality, mean, state.mobile),
        });
      t.sample = 0;
      t.frames = [];
    }
    // 반사 패스까지 합친 이전 프레임 통계를 읽은 뒤 새 프레임을 시작한다.
    gl.info.reset();
  });
  return (
    <group ref={avatar} name="visitor-placeholder">
      <VisitorAvatar nickname={nickname} gender={gender} />
    </group>
  );
}
