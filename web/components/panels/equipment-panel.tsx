"use client";
import { useState } from "react";
import { Button, Tabs } from "@/components/ui/kit";
import {
  allExercises,
  getExercise,
  getExerciseSources,
  type Exercise,
} from "@/lib/content";
import { fieldClass, sectionClass } from "./panel-utils";
import { MachineSim } from "@/components/sim";
import { hasSimSpec, type SimSummary } from "@/lib/sim";
const muscleNames: Record<string, string> = {
  quadriceps: "앞 허벅지",
  hamstrings: "뒤 허벅지",
  gluteus_maximus: "큰볼기근",
  gluteus_medius: "중간볼기근",
  gluteus_minimus: "작은볼기근",
  adductors: "모음근",
  adductor_magnus: "큰모음근",
  pectoralis_major: "큰가슴근",
  anterior_deltoid: "앞 어깨",
  lateral_deltoid: "옆 어깨",
  posterior_deltoid: "뒤 어깨",
  deltoids: "어깨",
  triceps_brachii: "위팔 뒤쪽",
  biceps_brachii: "위팔 앞쪽",
  brachialis: "위팔근",
  brachioradialis: "위팔노근",
  core_stabilizers: "몸통 안정근",
  rectus_abdominis: "배곧은근",
  transversus_abdominis: "배가로근",
  external_obliques: "배바깥빗근",
  internal_obliques: "배속빗근",
  latissimus_dorsi: "넓은등근",
  trapezius: "등세모근",
  middle_trapezius: "중부 등세모근",
  upper_trapezius: "상부 등세모근",
  rhomboids: "마름근",
  erector_spinae: "척추세움근",
  thoracic_erector_spinae: "등 척추세움근",
  gastrocnemius: "장딴지근",
  soleus: "가자미근",
  rotator_cuff: "회전근개",
  forearms: "아래팔",
  forearm_flexors: "아래팔 굽힘근",
  serratus_anterior: "앞톱니근",
  upper_back: "윗등",
  iliopsoas: "엉덩허리근",
  gracilis: "두덩정강근",
  pectineus: "두덩근",
  sartorius: "넙다리빗근",
  supraspinatus: "가시위근",
  teres_major: "큰원근",
  tensor_fasciae_latae: "넙다리근막긴장근",
  tibialis_anterior: "앞정강근",
  tibialis_posterior: "뒤정강근",
  peroneals: "종아리근",
  ankoneus: "팔꿈치근",
};
function names(ids: string[]) {
  return ids.map((id) => muscleNames[id] ?? id).join(" · ");
}
function MuscleMap({ exercise }: { exercise: Exercise }) {
  function fill(pattern: RegExp) {
    if (exercise.primaryMuscles.some((m) => pattern.test(m)))
      return "var(--mg-lime)";
    if (exercise.secondaryMuscles.some((m) => pattern.test(m)))
      return "#B8A8FF";
    return "#46515E";
  }
  return (
    <figure className="rounded-xl bg-black/15 p-3">
      <svg
        viewBox="0 0 260 250"
        role="img"
        aria-label="앞·뒤 근육 위치 개념도"
        className="mx-auto h-48 max-w-full"
      >
        {[60, 195].map((x, i) => (
          <g key={x} transform={`translate(${x},15)`}>
            <circle cy={12} r={14} fill="#687483" />
            <path
              d="M-20 34 Q0 26 20 34 L24 85 16 119 -16 119 -24 85Z"
              fill="#46515E"
            />
            <path
              d="M-29 34 -43 94 -32 98 -18 48 M29 34 43 94 32 98 18 48"
              fill={fill(
                i === 0
                  ? /(^biceps|^brachialis|^brachioradialis|forearm)/
                  : /triceps|forearm/,
              )}
            />
            <ellipse
              cx={-21}
              cy={38}
              rx={9}
              ry={12}
              fill={fill(/deltoid|supraspinatus|rotator/)}
            />
            <ellipse
              cx={21}
              cy={38}
              rx={9}
              ry={12}
              fill={fill(/deltoid|supraspinatus|rotator/)}
            />
            {i === 0 ? (
              <>
                <path
                  d="M-17 39 H-2 V59 H-19Z M2 39 H17 L19 59 H2Z"
                  fill={fill(/pectoral/)}
                />
                <rect
                  x={-12}
                  y={65}
                  width={24}
                  height={38}
                  rx={6}
                  fill={fill(/core|abdominis|oblique/)}
                />
              </>
            ) : (
              <>
                <path
                  d="M-17 39 H17 L18 83 0 96 -18 83Z"
                  fill={fill(
                    /latissimus|trapezius|rhomboid|upper_back|erector/,
                  )}
                />
                <rect
                  x={-16}
                  y={100}
                  width={32}
                  height={23}
                  rx={8}
                  fill={fill(/gluteus/)}
                />
              </>
            )}
            <path
              d="M-16 122 -19 168 -4 168 -1 122Z M1 122 4 168 19 168 16 122Z"
              fill={fill(
                i === 0
                  ? /quadriceps|adduct|sartorius|gracilis|iliopsoas/
                  : /hamstring|adduct/,
              )}
            />
            <path
              d="M-19 172 -17 200 -6 200 -4 172Z M4 172 6 200 17 200 19 172Z"
              fill={fill(/gastrocnemius|soleus|tibialis|peroneal/)}
            />
            <text y={224} textAnchor="middle" fontSize={12} fill="#BFC7D2">
              {i === 0 ? "앞" : "뒤"}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="grid gap-2 text-xs">
        <span className="text-[var(--mg-lime)]">
          ● 주근육: {names(exercise.primaryMuscles)}
        </span>
        <span className="text-[#D3C9FF]">
          ● 보조근육: {names(exercise.secondaryMuscles)}
        </span>
        <span className="text-[var(--mg-muted)]">
          단순화한 위치 안내이며 정밀 해부도는 아니에요.
        </span>
      </figcaption>
    </figure>
  );
}
function Usage({
  exercise,
  onSelect,
}: {
  exercise: Exercise;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="grid gap-5 text-sm leading-relaxed">
      <section>
        <h4 className="mb-2 font-semibold">세팅과 시작 자세</h4>
        <ol className="list-decimal space-y-2 pl-5">
          {exercise.setup.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      </section>
      <section>
        <h4 className="mb-2 font-semibold">동작과 복귀 · 호흡</h4>
        <ol className="grid gap-3">
          {exercise.execution.map((step, i) => (
            <li key={i} className="rounded-xl bg-white/5 p-3">
              <strong>
                {i + 1}. {step.cueKo}
              </strong>
              <p className="mt-1 text-xs text-[var(--mg-muted)]">
                {step.tempoSec}초 ·{" "}
                {step.breath === "in"
                  ? "들이마셔요"
                  : step.breath === "out"
                    ? "내쉬어요"
                    : step.breath === "hold"
                      ? "호흡 유지 구간"
                      : "호흡을 편하게 이어가요"}
              </p>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h4 className="mb-2 font-semibold">흔한 실수와 교정</h4>
        {exercise.commonMistakes.map((m) => (
          <div
            className="mb-3 rounded-xl border border-white/15 p-3"
            key={m.id}
          >
            <p>피할 점: {m.mistakeKo}</p>
            <p className="mt-2 text-[#D5E4C2]">교정: {m.fixKo}</p>
          </div>
        ))}
      </section>
      <section>
        <h4 className="mb-2 font-semibold">안전 수칙</h4>
        <ul className="list-disc space-y-2 pl-5">
          {exercise.safety.map((tip, i) => (
            <li key={i}>{tip}</li>
          ))}
        </ul>
      </section>
      <section className={sectionClass}>
        <h4 className="font-semibold">콘텐츠의 초보 안내</h4>
        <p>
          {exercise.beginnerPrescription.sets}세트 ·{" "}
          {exercise.beginnerPrescription.reps}회 · 휴식{" "}
          {exercise.beginnerPrescription.restSec.join("–")}초
        </p>
        <p>{exercise.beginnerPrescription.loadGuideKo}</p>
        <p className="text-xs text-[var(--mg-muted)]">
          개인 상태에 따른 처방이 아니에요. 통증이 있거나 동작이 익숙하지 않다면
          담당자에게 확인해 주세요.
        </p>
      </section>
      <section>
        <h4 className="mb-2 font-semibold">다른 운동 살펴보기</h4>
        <div className="flex flex-wrap gap-2">
          {exercise.alternatives.map((id) => (
            <Button key={id} variant="secondary" onClick={() => onSelect(id)}>
              {getExercise(id)?.nameKo ?? id}
            </Button>
          ))}
        </div>
      </section>
    </div>
  );
}
export function EquipmentPanel({
  exerciseId,
  onSelect,
  onNavigateToEquipment,
  onExperienceComplete,
}: {
  exerciseId: string;
  onSelect: (id: string) => void;
  onNavigateToEquipment: (id: string) => void;
  /** V1 배선: 체험 완료 요약(T09) → 호스트가 운동기록 제안(§6.9 ⑥)으로 바꾼다. */
  onExperienceComplete?: (summary: SimSummary) => void;
}) {
  const [tabReset, setTabReset] = useState(0),
    exercise = getExercise(exerciseId);
  if (!exercise)
    return (
      <p role="alert" className="mt-5">
        선택한 기구 정보를 찾지 못했어요.
      </p>
    );
  function select(id: string) {
    onSelect(id);
    setTabReset((n) => n + 1);
  }
  const difficulty: Record<string, string> = {
    novice: "입문",
    beginner: "초급",
    intermediate: "중급",
    advanced: "상급",
  };
  return (
    <div className="mt-5 grid gap-4 [&_.mg-tabs-trigger]:flex-1 [&_.mg-tabs-trigger]:whitespace-nowrap [&_.mg-tabs-trigger]:px-2!">
      <label className="grid gap-2 text-sm">
        기구 선택
        <select
          className={fieldClass}
          value={exerciseId}
          onChange={(e) => select(e.target.value)}
        >
          {allExercises.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nameKo}
            </option>
          ))}
        </select>
      </label>
      <header>
        <p className="text-xs text-[var(--mg-muted)]">
          {difficulty[exercise.difficulty] ?? exercise.difficulty} ·{" "}
          {exercise.category === "big3"
            ? "3대 운동"
            : exercise.category === "cardio"
              ? "유산소"
              : "운동 기구"}
        </p>
        <h3 className="mt-1 text-2xl font-semibold">{exercise.nameKo}</h3>
        <p className="mt-1 text-sm text-[var(--mg-muted)]">{exercise.nameEn}</p>
      </header>
      <MuscleMap exercise={exercise} />
      <Button
        variant="secondary"
        onClick={() => onNavigateToEquipment(exercise.id)}
      >
        이 기구 위치 안내
      </Button>
      <Tabs
        key={`${exerciseId}-${tabReset}`}
        label="기구 정보"
        items={[
          {
            value: "usage",
            label: "사용법",
            content: <Usage exercise={exercise} onSelect={select} />,
          },
          {
            value: "demo",
            label: "시연 보기",
            content: hasSimSpec(exercise.id) ? (
              <div className="sim-embedded" data-machine-sim-slot="demo">
                <MachineSim exerciseId={exercise.id} mode="demo" />
              </div>
            ) : (
              <div className={sectionClass}>
                <h4 className="font-semibold">시연 장면을 준비하고 있어요</h4>
                <p className="text-sm">
                  이 기구의 시연과 속도 조절은 가상 공간 연결 후 사용할 수
                  있어요.
                </p>
                <div
                  className="flex min-h-32 items-center justify-center rounded-xl bg-black/20 text-sm text-[var(--mg-muted)]"
                  data-machine-sim-slot="demo"
                >
                  시연 화면 자리
                </div>
              </div>
            ),
          },
          {
            value: "experience",
            label: "체험하기",
            content: hasSimSpec(exercise.id) ? (
              <div className="sim-embedded" data-machine-sim-slot="experience">
                <MachineSim
                  exerciseId={exercise.id}
                  mode="experience"
                  onComplete={onExperienceComplete}
                />
              </div>
            ) : (
              <div className={sectionClass}>
                <h4 className="font-semibold">함께 따라 하는 체험</h4>
                <p className="text-sm">
                  기구 체험이 연결되면 완료 결과를 확인하고 운동 기록에 저장할
                  수 있어요.
                </p>
                <div
                  className="flex min-h-32 items-center justify-center rounded-xl bg-black/20 text-sm text-[var(--mg-muted)]"
                  data-machine-sim-slot="experience"
                >
                  체험 화면 자리
                </div>
              </div>
            ),
          },
          {
            value: "sources",
            label: "출처",
            content: (
              <section className="grid gap-4 text-sm">
                <h4 className="font-semibold">자료와 검토 상태</h4>
                <p className="text-xs text-[var(--mg-muted)]">
                  {exercise.reviewStatus === "trainer_approved"
                    ? "트레이너 승인"
                    : exercise.reviewStatus === "claude_reviewed"
                      ? "리서치 검토 완료 · 트레이너 승인 전"
                      : "검토 전 초안"}
                </p>
                {getExerciseSources(exercise.id).map((source) => (
                  <a
                    key={source.id}
                    className="grid min-h-11 gap-2 rounded-xl border border-white/15 p-3 underline underline-offset-4"
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <strong>{source.title}</strong>
                    <span className="text-xs text-[var(--mg-muted)]">
                      {source.publisher} · 확인 {source.accessed}
                    </span>
                  </a>
                ))}
                <p className="break-words leading-relaxed">
                  {exercise.consensusNotes}
                </p>
              </section>
            ),
          },
        ]}
      />
    </div>
  );
}
