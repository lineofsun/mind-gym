"use client";
import { useEffect, useRef, useState } from "react";
import { createMockClientApi } from "../../lib/client-api/index.ts";
import type { ClientApi } from "../../lib/client-api/index.ts";
import {
  basicPoses,
  getPoseSource,
  getPosingPose,
} from "../../lib/posing/catalog.ts";
import { insidePosingRoom } from "../../lib/posing/reflection.ts";
import { usePosingStore } from "../../lib/posing/store.ts";
import { practiceDuration } from "../../lib/posing/timeline.ts";
import { POSING_STAGE } from "../../lib/posing/types.ts";
import { useWorldValue } from "../world/world-context";
import "./posing.css";

export function PosingPanel({ api }: { api?: ClientApi }) {
  const state = usePosingStore();
  const position = useWorldValue((s) => s.position);
  const view = useWorldValue((s) => s.view);
  const [fallbackApi] = useState(() => createMockClientApi());
  const dialog = useRef<HTMLDialogElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const pose = getPosingPose(state.poseId);
  const near =
    insidePosingRoom(position) &&
    Math.hypot(
      position[0] - POSING_STAGE.position[0],
      position[2] - POSING_STAGE.position[2],
    ) <= POSING_STAGE.interactionRadius &&
    view !== "dollhouse";
  const showCaption = Boolean(state.show && near);
  useEffect(() => {
    const element = caption.current;
    if (!showCaption || !element) return;
    const world = element.closest(".mgw-world");
    if (!(world instanceof HTMLElement)) return;
    const obstacles = Array.from(
      world.querySelectorAll<HTMLElement>(
        ".npc-nearby, .mgw-toolbar, .mg-scene-hud .mgw-help",
      ),
    );
    const place = () => {
      if (window.innerWidth > 640) {
        element.style.top = "";
        element.style.bottom = "";
        return;
      }
      const origin = world.getBoundingClientRect().top;
      const bottom = Math.max(
        0,
        ...obstacles
          .filter((node) => node.offsetHeight > 0)
          .map((node) => node.getBoundingClientRect().bottom - origin),
      );
      element.style.top = `${Math.ceil(bottom + 12)}px`;
      element.style.bottom = "auto";
    };
    const observer = new ResizeObserver(place);
    obstacles.forEach((node) => observer.observe(node));
    observer.observe(world);
    window.addEventListener("resize", place);
    place();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [showCaption]);
  useEffect(() => {
    let live = true;
    (api ?? fallbackApi).auth
      .session()
      .then((visitor) => {
        if (live && visitor)
          usePosingStore.setState({ gender: visitor.gender });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [api, fallbackApi, state.open]);
  useEffect(() => {
    if (state.open && !dialog.current?.open) dialog.current?.showModal();
    if (!state.open && dialog.current?.open) {
      dialog.current.close();
      trigger.current?.focus();
    }
  }, [state.open]);
  return (
    <>
      {near && !state.open && (
        <div className="posing-entry">
          <button
            ref={trigger}
            className="posing-button"
            onClick={state.openPractice}
            disabled={!!state.show}
          >
            {state.show ? "트레이너 시연 중" : "거울 앞 포징 체험"}{" "}
            {!state.show && <kbd>E</kbd>}
          </button>
          <span>
            {state.show
              ? "시연이 끝나면 무대에서 체험할 수 있어요."
              : "6가지 기본 포즈를 가볍게 따라 해 보세요."}
          </span>
        </div>
      )}
      {state.show && near && (
        <div ref={caption} className="posing-show-caption" role="status">
          <strong>포징 타임</strong>
          <p>{state.show.caption}</p>
          <span>{state.show.remaining}초 남음</span>
        </div>
      )}
      <dialog
        ref={dialog}
        className="posing-panel"
        aria-labelledby="posing-title"
        onCancel={(event) => {
          event.preventDefault();
          state.closePractice();
        }}
        onClose={state.closePractice}
      >
        <header>
          <div>
            <span className="posing-label">거울 앞에서 배우기</span>
            <h2 id="posing-title">포징 체험</h2>
          </div>
          <button
            className="posing-close"
            onClick={state.closePractice}
            aria-label="포징 체험 닫기"
          >
            닫기 ×
          </button>
        </header>
        <p className="posing-intro">
          포즈를 고르면 거울 속 내 모습을 볼 수 있어요.
        </p>
        <div className="posing-options" aria-label="기본 포즈 6종">
          {basicPoses.map((item) => (
            <button
              key={item.id}
              aria-pressed={state.poseId === item.id}
              onClick={() =>
                state.selectPose(item.id, practiceDuration(item.holdSec))
              }
            >
              {item.nameKo}
              <span>{practiceDuration(item.holdSec)}초</span>
            </button>
          ))}
        </div>
        {pose ? (
          <section className="posing-detail" aria-label="선택한 포즈 안내">
            <div className="posing-progress" role="status" aria-live="polite">
              <strong>
                {state.remaining > 0
                  ? `${state.remaining}초 유지`
                  : "유지 완료!"}
              </strong>
              <span>
                {state.remaining > 0
                  ? "거울 속 자세를 살펴보세요."
                  : "다른 포즈도 골라 보세요."}
              </span>
            </div>
            <h3>{pose.nameKo}</h3>
            <ol>
              {pose.descriptionKo.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ol>
            <h4>핵심 팁</h4>
            <ul>
              {pose.keyTipsKo.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <button
              className="posing-retry"
              onClick={() =>
                state.selectPose(pose.id, practiceDuration(pose.holdSec))
              }
            >
              이 포즈 다시 해보기
            </button>
            <details>
              <summary>설명 출처</summary>
              <ul>
                {pose.sources.map((id) => {
                  const source = getPoseSource(id);
                  return source ? (
                    <li key={id}>
                      <a href={source.url} target="_blank" rel="noreferrer">
                        {String(source.title ?? id)}
                      </a>
                    </li>
                  ) : null;
                })}
              </ul>
            </details>
            <p className="posing-note">
              가상 자세 체험이에요. 실제 운동에서는 통증이 나면 멈추세요. 의료
              조언이 아니에요.
            </p>
          </section>
        ) : (
          <p className="posing-empty">위에서 포즈 하나를 선택해 주세요.</p>
        )}
      </dialog>
    </>
  );
}
