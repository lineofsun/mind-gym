"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useRef } from "react";
import { Vector3 } from "three";
import type { RenderSpec } from "./catalog";
import { CARDIO } from "./catalog";
import { EquipmentRig } from "./equipment-rig";

export type CameraView = "auto" | "front" | "side" | "threeQuarter";
export interface SceneProps {
  spec: RenderSpec;
  t: number;
  phaseIndex: number;
  activeMistake: string | null;
  highlight: boolean;
  loadKg: number;
  playing: boolean;
  speed: number;
  view: CameraView;
  orbit: boolean;
  reducedMotion: boolean;
  onOrbitEnd: () => void;
  onStats: (stats: { fps: number; calls: number; triangles: number; geometries: number; ikError: number }) => void;
}

function SceneContent(props: SceneProps) {
  const { scene, camera, gl, invalidate } = useThree();
  const rig = useRef<EquipmentRig | null>(null);
  const cycles = useRef(0);
  const measurement = useRef({ frames: 0, elapsed: 0, samples: [] as number[] });
  useEffect(() => {
    const built = new EquipmentRig(props.spec);
    rig.current = built; scene.add(built.group);
    gl.domElement.setAttribute("data-rig-ready", props.spec.id);
    gl.domElement.setAttribute("data-bone-count", String(built.inspect().boneNames.length));
    invalidate();
    return () => { scene.remove(built.group); built.dispose(); rig.current = null; gl.domElement.removeAttribute("data-rig-ready"); };
  }, [props.spec, scene, gl, invalidate]);

  useEffect(() => {
    let position: number[];
    if (props.view === "front") position = [0, 1.9, 5.6];
    else if (props.view === "side") position = [5.6, 1.9, 0];
    else if (props.view === "threeQuarter") position = [3.7, 2.6, 4.3];
    else {
      const preset = props.spec.camera.demo[props.phaseIndex % Math.max(1, props.spec.camera.demo.length)];
      const direction = new Vector3(...((preset?.pos ?? [3.4, 2.4, 4]) as [number, number, number])).setLength(5.5);
      position = direction.toArray();
    }
    camera.position.set(position[0], Math.max(1.8, position[1]), position[2]);
    camera.lookAt(0, 1, 0); camera.updateProjectionMatrix(); invalidate();
  }, [camera, props.view, props.phaseIndex, props.spec, invalidate]);

  useFrame((_, dt) => {
    if (!rig.current) return;
    if (props.playing) cycles.current += Math.min(dt, .1) * props.speed / 1.65;
    rig.current.update(props.t, props.activeMistake, props.highlight, props.loadKg, CARDIO.has(props.spec.id) ? cycles.current % 1 : props.t);
    const m = measurement.current;
    m.frames++; m.elapsed += dt;
    if (dt > 0 && dt < .2) m.samples.push(dt * 1000);
    if (m.elapsed >= 1) {
      const fps = m.frames / m.elapsed;
      const stats = { fps: Math.round(fps), calls: gl.info.render.calls, triangles: gl.info.render.triangles, geometries: gl.info.memory.geometries, ikError: rig.current.maxIkError };
      props.onStats(stats);
      gl.domElement.setAttribute("data-fps", fps.toFixed(2));
      gl.domElement.setAttribute("data-calls", String(stats.calls));
      gl.domElement.setAttribute("data-triangles", String(stats.triangles));
      gl.domElement.setAttribute("data-geometries", String(stats.geometries));
      gl.domElement.setAttribute("data-ik-error", String(stats.ikError));
      gl.domElement.setAttribute("data-frame-p95", String([...m.samples].sort((a, b) => a - b)[Math.floor(m.samples.length * .95)] ?? 0));
      m.frames = 0; m.elapsed = 0; m.samples = [];
    }
    if (props.playing) invalidate();
  });
  return <>
    <color attach="background" args={["#14212a"]} />
    <ambientLight intensity={1.15} />
    <directionalLight position={[3, 6, 4]} intensity={2.7} color="#fff0d4" />
    <directionalLight position={[-4, 3, -2]} intensity={2.1} color="#85d8e9" />
    <gridHelper args={[8, 20, "#42606c", "#263b47"]} position={[0, -.08, 0]} />
    <OrbitControls makeDefault target={[0, 1, 0]} enablePan={false} minDistance={3.4} maxDistance={7.5} minPolarAngle={.35} maxPolarAngle={Math.PI / 2 + .03} autoRotate={props.orbit && !props.reducedMotion} autoRotateSpeed={.35} enableDamping={!props.reducedMotion} onStart={props.onOrbitEnd} />
  </>;
}

export default function SimScene(props: SceneProps) {
  return <Canvas
    camera={{ position: [3.7, 2.6, 4.3], fov: 40, near: .1, far: 50 }}
    dpr={[1, 1.25]}
    frameloop={props.playing || props.orbit && !props.reducedMotion ? "always" : "demand"}
    gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
    fallback={<div className="sim-fallback" role="status">3D 화면을 지원하지 않는 브라우저입니다. 아래 자막과 단계 안내로 동작 순서를 확인할 수 있어요.</div>}
  ><SceneContent {...props} /></Canvas>;
}
