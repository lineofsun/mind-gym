"use client";
/* eslint-disable react-hooks/immutability -- 프레임 런타임은 React 렌더 외부의 명령형 입력 큐입니다. */
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { useEffect, useRef, useState } from "react";
import { layout } from "@/lib/world/layout";
import { entryCamera, FIRST_PERSON_CAMERA } from "@/lib/world/entry-camera";
import { QUALITY_PRESETS } from "@/lib/world/quality";
import { useReducedMotion } from "@/lib/world/use-reduced-motion";
import type { WorldCanvasProps } from "@/lib/world/types";
import { Building, CityBackdrop } from "./building";
import { EquipmentProxies } from "./equipment";
import { PosingMirrors } from "../posing/posing-mirrors";
import { PosingRoomLayer } from "../posing/posing-room-layer";
import { PosingPanel } from "../posing/posing-panel";
import { PlayerController } from "./player-controller";
import {
  WorldContext,
  WorldRuntime,
  makeWorldStore,
  useWorld,
  useWorldValue,
} from "./world-context";
import { WorldControls } from "./world-controls";
import styles from "./world-styles";
import { NpcProvider, useNpc } from "../npc/npc-context";
import { NpcLayer } from "../npc/npc-layer";
import { NpcOverlay } from "../npc/npc-overlay";

function SceneCanvas({
  interactive = true,
  nickname,
  gender,
}: WorldCanvasProps) {
  const quality = useWorldValue((s) => s.quality),
    view = useWorldValue((s) => s.view);
  // 포징룸 북쪽 통로는 입구입니다. 방의 실제 벽(17.3m) 안에서만 전용 아바타로 전환합니다.
  const inPosingRoom = useWorldValue(
    (s) => s.position[0] >= 24.5 && s.position[2] >= 17.3,
  );
  const preset = QUALITY_PRESETS[quality];
  // 고정 DPR(최대 2.5)은 저사양 폰에서 프레임이 떨어질 수 있어, 기기 DPR(최소 1.5 슈퍼샘플)로 상한을 두고
  // 실제 프레임이 떨어지면 PerformanceMonitor가 0.25 단위로 낮춘다(최저 1).
  const [dprScale, setDprScale] = useState(1);
  const deviceDpr =
    typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
  const targetDpr = Math.min(preset.dpr, Math.max(deviceDpr, 1.5));
  const dpr = Math.max(1, Math.round(targetDpr * dprScale * 4) / 4);
  return (
    <Canvas
      camera={{
        position: entryCamera(layout).position,
        rotation: [0, entryCamera(layout).yaw, 0],
        fov: FIRST_PERSON_CAMERA.fov,
        near: FIRST_PERSON_CAMERA.near,
        far: FIRST_PERSON_CAMERA.far,
      }}
      dpr={dpr}
      shadows={false}
      onCreated={({ gl }) => {
        gl.info.autoReset = false;
      }}
      gl={{
        antialias: false,
        stencil: true,
        powerPreference: "high-performance",
      }}
      fallback={
        <div className={styles.fallback}>
          <p>
            이 브라우저에서는 3D 화면을 표시할 수 없어요. WebGL을 지원하는
            브라우저에서 열어 주세요.
          </p>
        </div>
      }
    >
      <PerformanceMonitor
        flipflops={3}
        onDecline={() => setDprScale((s) => Math.max(0.5, s - 0.25))}
        onIncline={() => setDprScale((s) => Math.min(1, s + 0.25))}
        onFallback={() => setDprScale(0.5)}
      />
      <color
        attach="background"
        args={[view === "dollhouse" ? "#728e9c" : "#233741"]}
      />
      <fog attach="fog" args={["#728e9c", 50, 130]} />
      <ambientLight intensity={1.7} />
      <hemisphereLight args={["#d9f1ff", "#30322c", 1.6]} />
      <directionalLight
        position={[-8, 20, -6]}
        intensity={2.5}
        castShadow={false}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-bias={-0.001}
      />
      {view === "dollhouse" && <CityBackdrop />}
      <Building />
      <EquipmentProxies />
      <PlayerController
        interactive={interactive}
        nickname={nickname}
        gender={gender}
      />
      <NpcLayer />
      {inPosingRoom && <PosingRoomLayer />}
      <PosingMirrors />
      {view !== "dollhouse" && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[layout.spawn.pos[0], 0.04, layout.spawn.pos[2]]}
        >
          <ringGeometry args={[0.5, 0.55, 32]} />
          <meshBasicMaterial color="#c6ff3d" />
        </mesh>
      )}
    </Canvas>
  );
}
function SceneSurface({
  entered,
  onEntered,
  onEquipmentSelect,
  className,
  showControls = true,
  interactive = true,
  nickname,
  gender,
}: WorldCanvasProps) {
  const { store, runtime } = useWorld();
  const { api } = useNpc();
  const entryHandled = useRef(false);
  const reducedMotion = useReducedMotion();
  const selected = useWorldValue((s) => s.selected),
    ready = useWorldValue((s) => s.ready),
    view = useWorldValue((s) => s.view),
    contextLost = useWorldValue((s) => s.contextLost);
  useEffect(() => {
    store.setState({ reducedMotion });
  }, [reducedMotion, store]);
  useEffect(() => {
    if (interactive)
      window.dispatchEvent(
        new CustomEvent("mind-gym:view-changed", { detail: view }),
      );
  }, [interactive, view]);
  useEffect(() => {
    runtime.onEntered = onEntered;
  }, [onEntered, runtime]);
  useEffect(() => {
    if (!entered) entryHandled.current = false;
    if (entered && ready && !entryHandled.current) {
      entryHandled.current = true;
      if (store.getState().view === "dollhouse") runtime.flyRequested = true;
      else runtime.onEntered?.();
    }
  }, [entered, ready, runtime, store]);
  // V1 리뷰(H2): 인라인 콜백이 부모 재렌더마다 effect를 다시 실행하지 않도록 ref로 보관한다.
  const selectRef = useRef(onEquipmentSelect);
  useEffect(() => {
    selectRef.current = onEquipmentSelect;
  }, [onEquipmentSelect]);
  useEffect(() => {
    if (selected && selected !== "posing_stage_01")
      selectRef.current?.(layout.equipment.find((e) => e.id === selected)!);
  }, [selected]);
  return (
    <div
      className={`${styles.world} ${className ?? ""}`}
      data-testid="mind-gym-world"
      data-world-ready={ready}
      data-world-view={view}
      data-world-interactive={interactive}
      data-visitor-name={nickname ?? "방문자"}
      data-visitor-gender={gender ?? "male"}
      style={!interactive ? { pointerEvents: "none" } : undefined}
    >
      <SceneCanvas
        interactive={interactive}
        nickname={nickname}
        gender={gender}
      />
      {interactive && showControls && <WorldControls />}
      {interactive && <NpcOverlay />}
      {interactive && <PosingPanel api={api} />}
      {contextLost && (
        <div className={styles.fallback} role="status">
          <p>
            3D 화면을 복구하고 있어요. 계속 보이지 않으면 다시 불러와 주세요.
          </p>
          <button onClick={() => location.reload()}>다시 불러오기</button>
        </div>
      )}
    </div>
  );
}
export default function WorldScene(props: WorldCanvasProps) {
  const [store] = useState(() => makeWorldStore(props.initialView ?? "third"));
  const [runtime] = useState(() => new WorldRuntime());
  return (
    <WorldContext.Provider value={{ store, runtime }}>
      <NpcProvider>
        <SceneSurface {...props} />
      </NpcProvider>
    </WorldContext.Provider>
  );
}
