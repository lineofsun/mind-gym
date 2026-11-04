"use client";
/* eslint-disable react-hooks/immutability -- 입력 콜백은 React 상태 대신 별도 프레임 런타임에 명령을 전달합니다. */
import { useState, type PointerEvent } from "react";
import { layout, equipmentById, zoneById } from "@/lib/world/layout";
import { equipmentLabel } from "@/lib/world/proxies";
import { QUALITY_PRESETS } from "@/lib/world/quality";
import type { QualityTier } from "@/lib/world/types";
import { useWorld, useWorldValue } from "./world-context";
import styles from "./world-styles";

export function Minimap() {
  const position = useWorldValue((s) => s.position),
    yaw = useWorldValue((s) => s.yaw),
    zone = useWorldValue((s) => s.zone);
  return (
    <div
      className={styles.minimap}
      aria-label={`미니맵, 현재 ${zoneById[zone]?.nameKo ?? "입구"}`}
    >
      <svg viewBox="-1 -1 34 22" aria-hidden="true">
        {layout.zones.map((z) => (
          <polygon
            key={z.id}
            points={z.polygon.map((p) => p.join(",")).join(" ")}
            fill={z.color}
            fillOpacity={z.id === zone ? 0.42 : 0.13}
            stroke={z.color}
            strokeWidth={0.12}
          />
        ))}
        {layout.equipment
          .filter((e) => !e.mountedOn)
          .map((e) => (
            <circle
              key={e.id}
              cx={e.pos[0]}
              cy={e.pos[2]}
              r={0.12}
              fill="#c9d4d9"
              opacity={0.5}
            />
          ))}
        <path
          d="M -.6 .6 L 0 -1 L .6 .6 Z"
          fill="#fff"
          stroke="#121920"
          strokeWidth={0.1}
          transform={`translate(${position[0]} ${position[2]}) rotate(${(-yaw * 180) / Math.PI})`}
        />
        <text x=".5" y="2" fill="#e0e8ed" fontSize="1.1">
          북 ↑
        </text>
      </svg>
      <span>{zoneById[zone]?.nameKo ?? "입구"}</span>
    </div>
  );
}
export function MobileJoystick() {
  const { runtime, store } = useWorld();
  const mobile = useWorldValue((s) => s.mobile),
    view = useWorldValue((s) => s.view);
  const [base, setBase] = useState<{
    id: number;
    x: number;
    y: number;
    left: number;
    top: number;
  } | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  if (!mobile || view === "dollhouse") return null;
  const start = (event: PointerEvent<HTMLDivElement>) => {
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    const rect = event.currentTarget.getBoundingClientRect();
    setBase({
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      left: event.clientX - rect.left,
      top: event.clientY - rect.top,
    });
    runtime.path = [];
    runtime.tourIndex = -1;
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!base || base.id !== event.pointerId) return;
    const dx = event.clientX - base.x,
      dy = event.clientY - base.y,
      length = Math.max(42, Math.hypot(dx, dy));
    const value = { x: dx / length, y: dy / length };
    runtime.stick = value;
    setKnob({ x: value.x * 32, y: value.y * 32 });
  };
  const stop = () => {
    runtime.stick = { x: 0, y: 0 };
    setBase(null);
    setKnob({ x: 0, y: 0 });
    store.setState({ moving: false });
  };
  return (
    <div
      className={styles.joystickArea}
      data-testid="world-joystick"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      aria-label="이동 조이스틱. 원하는 방향으로 끌어 주세요."
    >
      <div
        className={styles.joystickBase}
        style={base ? { left: base.left, top: base.top } : {}}
      >
        <span style={{ transform: `translate(${knob.x}px,${knob.y}px)` }} />
      </div>
      {!base && <small>끌어서 이동</small>}
    </div>
  );
}
export function WorldControls() {
  const { store, runtime } = useWorld();
  const view = useWorldValue((s) => s.view),
    quality = useWorldValue((s) => s.quality),
    mode = useWorldValue((s) => s.qualityMode),
    ready = useWorldValue((s) => s.ready),
    flying = useWorldValue((s) => s.flying),
    locked = useWorldValue((s) => s.locked),
    mobile = useWorldValue((s) => s.mobile),
    status = useWorldValue((s) => s.status),
    selected = useWorldValue((s) => s.selected),
    fov = useWorldValue((s) => s.fov),
    fps = useWorldValue((s) => s.fps),
    calls = useWorldValue((s) => s.calls),
    moving = useWorldValue((s) => s.moving),
    vignette = useWorldValue((s) => s.vignette);
  const clickToMove = useWorldValue((s) => s.clickToMove);
  const [settings, setSettings] = useState(false),
    [map, setMap] = useState(false),
    [zone, setZone] = useState("reception");
  const unlock = () => {
    if (document.pointerLockElement) document.exitPointerLock();
  };
  const enter = () => {
    runtime.flyRequested = true;
  };
  const chosen = selected ? equipmentById[selected] : null;
  return (
    <>
      <div className={styles.toolbar} aria-label="공간 조작">
        <div className={styles.brand}>
          MIND GYM <span>나의 속도로, 한 걸음</span>
        </div>
        <div className={styles.buttons}>
          {view === "dollhouse" ? (
            <button onClick={enter} disabled={!ready || flying}>
              입장하기
            </button>
          ) : (
            <button
              onClick={() => {
                runtime.stop();
                unlock();
                runtime.lastView = view; // 이 분기는 view가 first|third일 때만 렌더된다
                store.setState({ view: "dollhouse" });
              }}
            >
              전체 지도 <kbd>M</kbd>
            </button>
          )}
          {view !== "dollhouse" && (
            <button
              onClick={() => {
                runtime.stop();
                store.setState({ view: view === "first" ? "third" : "first" });
              }}
            >
              {view === "first" ? "근접 시점" : "1인칭"} <kbd>V</kbd>
            </button>
          )}
          <button aria-pressed={map} onClick={() => setMap(!map)}>
            지도
          </button>
          <button
            aria-expanded={settings}
            onClick={() => {
              unlock();
              setSettings(!settings);
            }}
          >
            설정
          </button>
        </div>
      </div>
      {map && <Minimap />}
      {settings && (
        <section className={styles.settings} aria-label="화면과 이동 설정">
          <button
            aria-label="화면과 이동 설정 닫기"
            onClick={() => setSettings(false)}
          >
            닫기
          </button>
          <label>
            화면 품질{" "}
            <select
              value={mode}
              onChange={(e) => {
                const value = e.target.value as "auto" | QualityTier;
                store.setState({
                  qualityMode: value,
                  ...(value === "auto" ? {} : { quality: value }),
                });
              }}
            >
              <option value="auto">
                자동 ({QUALITY_PRESETS[quality].label})
              </option>
              <option value="high">높음</option>
              <option value="medium">보통</option>
              <option value="low">낮음</option>
            </select>
          </label>
          <label>
            시야각 {fov}°{" "}
            <input
              type="range"
              min="60"
              max="90"
              value={fov}
              onChange={(e) => store.setState({ fov: Number(e.target.value) })}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={vignette}
              onChange={(e) => store.setState({ vignette: e.target.checked })}
            />{" "}
            이동할 때 화면 가장자리 어둡게
          </label>
          <p>
            시점 흔들림 없이 이동해요. 기기의 ‘움직임 줄이기’ 설정을 따릅니다.
          </p>
          <label>
            <input
              type="checkbox"
              checked={clickToMove}
              onChange={(e) =>
                store.setState({ clickToMove: e.target.checked })
              }
            />
            바닥 클릭·탭으로 이동 (보조)
          </label>
          <label>
            둘러볼 구역{" "}
            <select value={zone} onChange={(e) => setZone(e.target.value)}>
              {layout.zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.nameKo}
                </option>
              ))}
            </select>
          </label>
          <button
            disabled={!ready || flying || view === "dollhouse"}
            onClick={() => {
              runtime.tourIndex = -1;
              runtime.requestMove(layout.waypoints[zone], store);
              setSettings(false);
            }}
          >
            이 구역으로 걸어가기
          </button>
          <button
            disabled={!ready || flying || view === "dollhouse"}
            onClick={() => {
              runtime.tourIndex = 0;
              runtime.requestMove(layout.waypoints.entrance, store);
              setSettings(false);
            }}
          >
            전체 구역 순회
          </button>
          <button
            onClick={() => {
              runtime.stop();
              runtime.tourIndex = -1;
              store.setState({ moving: false });
            }}
          >
            이동 멈추기
          </button>
        </section>
      )}
      {chosen && (
        <section className={styles.equipmentCard} aria-label="선택한 기구">
          <button
            aria-label="기구 정보 닫기"
            onClick={() => store.setState({ selected: null })}
          >
            닫기
          </button>
          <small>{zoneById[chosen.zone].nameKo}</small>
          <strong>{equipmentLabel(chosen, layout)}</strong>
          <p>선택한 기구를 가까이에서 살펴보세요.</p>
        </section>
      )}
      {view !== "dollhouse" && (
        <>
          <span className={styles.crosshair} aria-hidden="true" />
          {moving && vignette && (
            <div className={styles.vignette} aria-hidden="true" />
          )}
          <MobileJoystick />
        </>
      )}
      <div className={styles.help}>
        <p role="status" aria-live="polite">
          {status}
        </p>
        <small>
          {view === "dollhouse"
            ? "드래그로 돌려 보고, 입장해서 천천히 걸어 보세요."
            : mobile
              ? "조이스틱 이동 · 드래그로 둘러보기 · 핀치로 확대/축소"
              : locked
                ? "WASD / 방향키 이동 · Shift 빠르게 · E 기구 선택 · Esc 마우스 해제"
                : "WASD 이동 · 드래그로 둘러보기 · 휠로 확대/축소"}
        </small>
      </div>
      {process.env.NODE_ENV === "development" && (
        <output className={styles.fps} data-testid="world-fps">
          {fps.toFixed(1)} fps · {calls} calls · {quality}
        </output>
      )}
    </>
  );
}
