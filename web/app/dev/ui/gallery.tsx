"use client";

import Link from "next/link";
import {
  CalendarDays,
  Dumbbell,
  HelpCircle,
  MessageCircle,
  Volume2,
} from "lucide-react";
import { useState } from "react";
import {
  BottomSheet,
  Button,
  CalendarCell,
  Dialog,
  GlassPanel,
  IconButton,
  IconRail,
  Input,
  Pill,
  PinInput,
  ProfileCard,
  ProgressRing,
  SegmentedControl,
  StatChip,
  Tabs,
  Toast,
  Toggle,
  Tooltip,
} from "@/components/ui/kit";

const zones = [
  { label: "하체", tone: "lower", color: "#FF6B5B" },
  { label: "상체", tone: "upper", color: "#3D8BFF" },
  { label: "프리웨이트", tone: "free", color: "#FFB627" },
  { label: "요가·명상", tone: "yoga", color: "#8FBF9F" },
  { label: "인포데스크", tone: "info", color: "#7C5CFF" },
  { label: "유산소", tone: "cardio", color: "#22D3EE" },
  { label: "포징 룸", tone: "posing", color: "#E8B84A" },
];

export function ComponentGallery() {
  const [sound, setSound] = useState(false);
  const [gender, setGender] = useState("male");
  const [pin, setPin] = useState("");
  const [dialog, setDialog] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [toast, setToast] = useState("");
  const [rail, setRail] = useState("attendance");

  return (
    <main className="mg-gallery" id="main-content">
      <header className="mg-gallery-header">
        <Link href="/" className="mg-wordmark">
          MIND GYM
        </Link>
        <h1>사용하기 편한 작은 도구들</h1>
        <p>
          버튼부터 기록 패널까지, 가상 공간을 위한 UI 갤러리예요. 표시된 기록과
          프로필은 시연용입니다.
        </p>
      </header>

      <div className="mg-gallery-grid">
        <GlassPanel className="mg-gallery-section">
          <h2>색과 상태</h2>
          <p>구역 이름과 색을 함께 표시해요.</p>
          <div className="mg-swatch-list">
            {zones.map((zone) => (
              <div key={zone.tone} className="mg-swatch">
                <span style={{ background: zone.color }} aria-hidden="true" />
                <Pill tone={zone.tone}>{zone.label}</Pill>
                <code>{zone.color}</code>
              </div>
            ))}
          </div>
        </GlassPanel>

        <GlassPanel className="mg-gallery-section">
          <h2>버튼과 안내</h2>
          <div className="mg-gallery-row">
            <Button onClick={() => setToast("버튼 동작을 확인했어요.")}>
              시작하기
            </Button>
            <Button
              variant="secondary"
              onClick={() => setToast("기록 예시를 저장했어요.")}
            >
              기록 저장
            </Button>
            <Button disabled>준비 중</Button>
            <Tooltip content="화면에서 소리를 켜거나 끌 수 있어요.">
              <IconButton label="소리 안내">
                <Volume2 aria-hidden="true" size={20} />
              </IconButton>
            </Tooltip>
          </div>
          <Toggle
            label="배경 소리"
            checked={sound}
            onCheckedChange={setSound}
          />
          <p className="mg-gallery-note">
            현재 예시 설정: 소리 {sound ? "켜짐" : "꺼짐"}
          </p>
          <div className="mg-gallery-row">
            <Pill tone="lime">입장 가능</Pill>
            <Pill>아직 기록 없음</Pill>
          </div>
        </GlassPanel>

        <GlassPanel className="mg-gallery-section">
          <h2>입력과 선택</h2>
          <Input
            label="닉네임 예시"
            placeholder="마음근육"
            hint="한글·영문·숫자 2~12자"
            maxLength={12}
          />
          <Input
            label="오류 표시 예시"
            defaultValue="a"
            error="닉네임은 2자 이상 입력해 주세요."
          />
          <SegmentedControl
            label="캐릭터 선택"
            value={gender}
            onValueChange={setGender}
            options={[
              { value: "male", label: "남" },
              { value: "female", label: "여" },
            ]}
          />
          <PinInput label="문의 PIN 예시" value={pin} onChange={setPin} />
        </GlassPanel>

        <GlassPanel className="mg-gallery-section">
          <h2>기록과 진행률</h2>
          <div className="mg-gallery-row">
            <StatChip label="이번 주 출석 예시" value="2 / 3일" />
            <ProgressRing value={67} label="주간 출석 목표 예시" />
          </div>
          <div className="mg-gallery-calendar" aria-label="7일간 출석 예시">
            {[0, 1, 0, 1, 0, 0, 0].map((count, index) => (
              <CalendarCell
                key={index}
                day={index + 1}
                count={count}
                onClick={() =>
                  setToast(`${index + 1}일: 출석 기록 ${count}회예요.`)
                }
              />
            ))}
          </div>
          <p className="mg-gallery-note">
            체크 표시가 있는 날은 출석한 날이에요.
          </p>
        </GlassPanel>

        <GlassPanel className="mg-gallery-section">
          <h2>탭과 메뉴</h2>
          <Tabs
            label="기록 예시"
            items={[
              {
                value: "attendance",
                label: "출석",
                content: <p>이번 주에는 이틀 방문했어요. 시연용 기록입니다.</p>,
              },
              {
                value: "workout",
                label: "운동",
                content: <p>아직 운동 기록이 없어요. 첫 기록을 남겨 보세요.</p>,
              },
              {
                value: "inquiry",
                label: "문의",
                content: <p>내가 남긴 문의를 이곳에서 확인할 수 있어요.</p>,
              },
            ]}
          />
          <IconRail
            label="아이콘 레일 예시"
            value={rail}
            onValueChange={setRail}
            items={[
              {
                id: "attendance",
                label: "출석 메뉴",
                icon: <CalendarDays aria-hidden="true" size={20} />,
              },
              {
                id: "workout",
                label: "운동 메뉴",
                icon: <Dumbbell aria-hidden="true" size={20} />,
              },
              {
                id: "inquiry",
                label: "문의 메뉴",
                icon: <MessageCircle aria-hidden="true" size={20} />,
              },
            ]}
          />
          <p className="mg-gallery-note">
            선택한 메뉴:{" "}
            {rail === "attendance"
              ? "출석"
              : rail === "workout"
                ? "운동"
                : "문의"}
          </p>
        </GlassPanel>

        <GlassPanel className="mg-gallery-section">
          <h2>프로필과 대화</h2>
          <ProfileCard
            name="트레이너 프로필 자리"
            role="인포데스크 · 시연용"
            description="확정된 트레이너 소개와 응답 상태가 여기에 표시돼요. 실제 인물의 정보가 아닙니다."
          />
          <div className="mg-gallery-row">
            <Dialog
              open={dialog}
              onOpenChange={setDialog}
              title="대화상자 예시"
              description="닫기 버튼이나 Esc 키로 돌아갈 수 있어요."
              trigger={<Button variant="secondary">대화상자 열기</Button>}
            >
              <p>필요한 순간에만 잠시 화면 위로 올라오는 안내예요.</p>
              <Button onClick={() => setDialog(false)}>확인했어요</Button>
            </Dialog>
            <BottomSheet
              open={sheet}
              onOpenChange={setSheet}
              title="내 기록 패널"
              description="25%, 60%, 95% 버튼으로 화면 높이를 바꿀 수 있어요."
              trigger={<Button variant="secondary">바텀시트 열기</Button>}
            >
              <p>기록을 확인하면서도 가상 공간을 계속 볼 수 있어요.</p>
              <Input
                label="오늘의 한 줄 예시"
                placeholder="오늘은 천천히 둘러봤어요."
              />
              <Button
                onClick={() => {
                  setSheet(false);
                  setToast("예시 기록을 확인했어요.");
                }}
              >
                완료
              </Button>
            </BottomSheet>
            <Tooltip content="버튼에 초점을 두면 도움말이 표시돼요.">
              <IconButton label="갤러리 도움말">
                <HelpCircle aria-hidden="true" size={20} />
              </IconButton>
            </Tooltip>
          </div>
        </GlassPanel>
      </div>
      {toast && <Toast message={toast} onDismiss={() => setToast("")} />}
    </main>
  );
}
