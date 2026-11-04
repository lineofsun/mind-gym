"use client";
/* eslint-disable react-hooks/immutability -- 월드 카메라·입력·아바타는 R3F 프레임 자원입니다. */
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Group, PerspectiveCamera, Vector3 } from "three";
import { getPosingPose } from "../../lib/posing/catalog.ts";
import { insidePosingRoom } from "../../lib/posing/reflection.ts";
import { usePosingStore } from "../../lib/posing/store.ts";
import { practiceRemaining } from "../../lib/posing/timeline.ts";
import { POSING_STAGE } from "../../lib/posing/types.ts";
import { useWorld, useWorldValue } from "../world/world-context";
import { PosingAvatar } from "./posing-avatar.tsx";

/** PlayerController 다음에 마운트해 체험 중 카메라를 마지막에 고정합니다. */
export function PosingRoomLayer() {
  const { runtime, store } = useWorld();
  const { scene, camera, gl } = useThree();
  const open = usePosingStore((s) => s.open);
  const poseId = usePosingStore((s) => s.poseId);
  const gender = usePosingStore((s) => s.gender);
  const view = useWorldValue((s) => s.view);
  const reduced = useWorldValue((s) => s.reducedMotion);
  const avatar = useRef<Group>(null);
  const saved = useRef<{
    position: Vector3;
    yaw: number;
    pitch: number;
    zoom: number;
    view: "first" | "third" | "dollhouse";
  } | null>(null);
  useEffect(() => {
    if (!open) return;
    saved.current = {
      position: runtime.position.clone(),
      yaw: runtime.yaw,
      pitch: runtime.pitch,
      zoom: runtime.zoom,
      view: store.getState().view,
    };
    runtime.stop();
    document.exitPointerLock?.();
    runtime.position.set(...POSING_STAGE.position);
    runtime.yaw = 0;
    runtime.pitch = 0;
    store.setState({ view: "third", moving: false });
    return () => {
      const old = saved.current;
      if (old) {
        runtime.position.copy(old.position);
        runtime.yaw = old.yaw;
        runtime.pitch = old.pitch;
        runtime.zoom = old.zoom;
        store.setState({
          view: old.view,
          position: old.position.toArray() as [number, number, number],
        });
      }
      saved.current = null;
    };
  }, [open, runtime, store]);
  useEffect(() => {
    const near = () =>
      insidePosingRoom(
        runtime.position.toArray() as [number, number, number],
      ) &&
      Math.hypot(
        runtime.position.x - POSING_STAGE.position[0],
        runtime.position.z - POSING_STAGE.position[2],
      ) <= POSING_STAGE.interactionRadius &&
      store.getState().view !== "dollhouse";
    const key = (event: KeyboardEvent) => {
      if (usePosingStore.getState().open) {
        if (event.key === "Escape") {
          event.preventDefault();
          usePosingStore.getState().closePractice();
        }
        if (
          [
            "w",
            "a",
            "s",
            "d",
            "v",
            "m",
            "e",
            "arrowup",
            "arrowdown",
            "arrowleft",
            "arrowright",
            " ",
          ].includes(event.key.toLowerCase())
        )
          event.stopImmediatePropagation();
        return;
      }
      const target = event.target;
      if (
        event.code === "KeyE" &&
        !event.repeat &&
        near() &&
        !(
          target instanceof HTMLElement &&
          target.closest("input,textarea,button,select,[contenteditable=true]")
        )
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
        usePosingStore.getState().openPractice();
      }
    };
    window.addEventListener("keydown", key, true);
    const unsubscribe = store.subscribe((state) => {
      if (state.selected === "posing_stage_01" && near()) {
        store.setState({ selected: null });
        usePosingStore.getState().openPractice();
      }
    });
    return () => {
      window.removeEventListener("keydown", key, true);
      unsubscribe();
    };
  }, [runtime, store]);
  useEffect(
    () => () => {
      const old = scene.getObjectByName("visitor-placeholder");
      if (old) old.visible = true;
      usePosingStore.getState().closePractice();
    },
    [scene],
  );
  useFrame(() => {
    const active = insidePosingRoom(
      runtime.position.toArray() as [number, number, number],
    );
    const old = scene.getObjectByName("visitor-placeholder");
    if (old) old.visible = !active;
    if (avatar.current) {
      avatar.current.visible = active && store.getState().view !== "dollhouse";
      avatar.current.position.copy(runtime.position);
      avatar.current.rotation.y = open
        ? POSING_STAGE.rotationY
        : runtime.yaw + Math.PI;
    }
    if (!open) return;
    runtime.stop();
    runtime.position.set(...POSING_STAGE.position);
    camera.position.set(...POSING_STAGE.cameraPosition);
    camera.lookAt(...POSING_STAGE.cameraTarget);
    if (camera instanceof PerspectiveCamera && camera.fov !== 68) {
      camera.fov = 68;
      camera.updateProjectionMatrix();
    }
    const practice = usePosingStore.getState();
    const pose = getPosingPose(practice.poseId);
    if (pose) {
      const remaining = practiceRemaining(
        pose.holdSec,
        performance.now() - practice.practiceStartedAt,
      );
      if (remaining !== practice.remaining)
        usePosingStore.setState({ remaining });
    }
  });
  // 개발 증거용: 실제 렌더 캔버스에서만 픽셀을 읽고, 데이터는 전역 공개를 개발 모드로 제한합니다.
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    const host = window as unknown as Record<string, unknown>;
    host.__POSING_QA__ = {
      snapshot: () => ({
        ...usePosingStore.getState(),
        stencil: gl.getContext().getContextAttributes()?.stencil,
        mainHeadVisible: scene
          .getObjectByName("posing-visitor")
          ?.getObjectByName("posing-head")?.visible,
        reflections: ["west", "north", "east"].map((side) => {
          const root = scene.getObjectByName(
            `reflection-actors-posing-${side}`,
          );
          return {
            side,
            visible: root?.visible,
            count: root?.children.length,
            updateFrames: root?.userData.updateFrames ?? 0,
            updateMs: root?.userData.updateMs ?? 0,
          };
        }),
      }),
      project: (point: [number, number, number]) => {
        const p = new Vector3(...point).project(camera),
          r = gl.domElement.getBoundingClientRect();
        return {
          x: r.left + ((p.x + 1) * r.width) / 2,
          y: r.top + ((1 - p.y) * r.height) / 2,
        };
      },
    };
    return () => {
      delete host.__POSING_QA__;
    };
  }, [scene, camera, gl]);
  return (
    <group name="posing-room-layer">
      <group
        ref={avatar}
        name="posing-visitor"
        userData={{ posingMirrorActor: true }}
      >
        <PosingAvatar
          poseId={poseId}
          gender={gender}
          hideHead={view === "first" && !open}
          instant={reduced}
        />
      </group>
      <pointLight
        position={[29.4, 2.9, 19.1]}
        intensity={5}
        distance={5}
        decay={2}
        castShadow={false}
      />
      <mesh
        position={[29.4, 0.31, 18.65]}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(event) => {
          event.stopPropagation();
          if (
            insidePosingRoom(
              runtime.position.toArray() as [number, number, number],
            )
          )
            usePosingStore.getState().openPractice();
        }}
      >
        <ringGeometry args={[0.93, 1.02, 32]} />
        <meshBasicMaterial color="#e8b84a" />
      </mesh>
    </group>
  );
}
