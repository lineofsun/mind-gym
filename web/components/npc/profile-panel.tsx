"use client";
import { useState } from "react";
import { Dialog } from "@/components/ui/kit";
import { dispatchNpcAction, type NpcUiAction } from "@/lib/npc/ui-bridge";
import type { NpcProfile } from "@/lib/npc/types";
import { useNpc } from "./npc-context";

export function NpcProfilePanel({
  profile,
  close,
}: {
  profile: NpcProfile;
  close: () => void;
}) {
  const { store } = useNpc();
  const [line, setLine] = useState(profile.greetings[0]);
  const robot = profile.id.startsWith("ai_");
  const action = (value: NpcUiAction) => {
    dispatchNpcAction(value);
    close();
  };
  const talk = () => {
    dispatchNpcAction({ type: "talk", npcId: profile.id });
    setLine(
      profile.greetings[Math.floor(Math.random() * profile.greetings.length)],
    );
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
      title={profile.displayName}
      description={profile.title}
    >
      <div className="npc-profile">
        <div
          className="npc-portrait"
          style={{ borderColor: profile.color }}
          role="img"
          aria-label={`${profile.displayName} 플레이스홀더 초상`}
        >
          <span aria-hidden="true">{robot ? "🤖" : "●"}</span>
          <small>
            {robot ? "AI GUIDE" : "TRAINER"}
            {profile.id.endsWith("holo") ? " · HOLO" : ""}
          </small>
        </div>
        <p>{profile.introduction ?? profile.personality}</p>
        <p className="npc-muted">대사 검토 중 · 정해진 안내 대본</p>
        <h3>이력</h3>
        {profile.careers.length ? (
          <ul>
            {profile.careers.map((career) => (
              <li key={career}>{career}</li>
            ))}
          </ul>
        ) : (
          <p>AI 안내 로봇입니다.</p>
        )}
        <div className="npc-tags">
          {profile.tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
        <h3>오늘의 한마디</h3>
        <p className="npc-quote" role="status">
          {line}
        </p>
        <div className="npc-actions">
          {robot ? (
            <>
              <button
                onClick={() =>
                  action({ type: "honeyram", action: "diet_plan" })
                }
              >
                식단 설계 요청
              </button>
              <button
                onClick={() =>
                  action({ type: "honeyram", action: "routine_plan" })
                }
              >
                루틴 설계 요청
              </button>
              <button
                onClick={() => action({ type: "honeyram", action: "routines" })}
              >
                추천 루틴 보기
              </button>
              <button
                onClick={() => action({ type: "honeyram", action: "tour" })}
              >
                헬스장 투어
              </button>
              <button
                onClick={() => action({ type: "honeyram", action: "faq" })}
              >
                FAQ
              </button>
              <button onClick={talk}>말 걸기</button>
            </>
          ) : (
            <>
              <button
                onClick={() =>
                  action({
                    type: "inquiry",
                    npcId: profile.id,
                    category: "exercise",
                  })
                }
              >
                운동법 문의
              </button>
              <button
                onClick={() =>
                  action({
                    type: "inquiry",
                    npcId: profile.id,
                    category: "diet",
                  })
                }
              >
                식단 문의
              </button>
              <button
                onClick={() =>
                  action({
                    type: "inquiry",
                    npcId: profile.id,
                    category: "other",
                  })
                }
              >
                고민 접수
              </button>
              <button onClick={talk}>대화하기</button>
            </>
          )}
          {profile.id === "trainer_yoga" && (
            <button
              onClick={() => {
                store.setState({ reminder: true });
                dispatchNpcAction({
                  type: "classReminder",
                  npcId: "trainer_yoga",
                });
                setLine("다음 클래스 1분 전에 이 화면에서 안내할게요.");
              }}
            >
              다음 클래스 알림
            </button>
          )}
        </div>
      </div>
    </Dialog>
  );
}
