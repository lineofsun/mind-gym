"use client";
/* eslint-disable react-hooks/immutability -- 프레임 런타임은 React 렌더 외부의 명령형 입력 큐입니다. */
import { Canvas } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { layout } from "@/lib/world/layout";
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

function SceneCanvas() {
  const quality = useWorldValue((s) => s.quality),
    view = useWorldValue((s) => s.view);
  const preset = QUALITY_PRESETS[quality];
  return (
    <Canvas
      camera={{ position: [40, 32, 40], fov: 48, near: 0.08, far: 160 }}
      dpr={preset.dpr}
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
      <color attach="background" args={["#728e9c"]} />
      <fog attach="fog" args={["#728e9c", 50, 130]} />
      <ambientLight intensity={1.5} />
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
      <CityBackdrop />
      <Building />
      <EquipmentProxies />
      <PlayerController />
      <NpcLayer />
      <PosingRoomLayer />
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
    runtime.onEntered = onEntered;
  }, [onEntered, runtime]);
  useEffect(() => {
    if (!entered) entryHandled.current = false;
    if (entered && ready && !entryHandled.current) {
      entryHandled.current = true;
      runtime.flyRequested = true;
    }
  }, [entered, ready, runtime]);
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
      style={!interactive ? { pointerEvents: "none" } : undefined}
    >
      <SceneCanvas />
      {showControls && <WorldControls />}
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
  const [store] = useState(() => makeWorldStore(props.initialView ?? "first"));
  const [runtime] = useState(() => new WorldRuntime());
  return (
    <WorldContext.Provider value={{ store, runtime }}>
      <NpcProvider>
        <SceneSurface {...props} />
      </NpcProvider>
    </WorldContext.Provider>
  );
}
