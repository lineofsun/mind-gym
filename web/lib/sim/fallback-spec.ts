/**
 * 스텁·테스트용 고정 스펙(바벨 백스쿼트 축약판). 실제 콘텐츠는
 * `web/content/sim/<id>.json`(빌드 스크립트 생성)을 쓴다.
 */
import { parseSimSpec, type SimSpec } from "./schema";

export const FALLBACK_SIM_SPEC: SimSpec = parseSimSpec(
  {
    id: "back_squat",
    nameKo: "바벨 백스쿼트",
    nameEn: "Barbell Back Squat",
    machineModel: "/models/equipment/back_squat.glb",
    rig: {
      movingParts: [
        { node: "OlympicBarbell", type: "translate", axis: [0, 1, 0], range: [0, -0.65] },
      ],
    },
    avatar: {
      basePose: "standing_bar_on_back",
      anchors: {
        leftFoot: "PlatformFoot_L",
        rightFoot: "PlatformFoot_R",
        leftHand: "BarGrip_L",
        rightHand: "BarGrip_R",
        upperTraps: "UpperTrapsAnchor",
      },
      ik: ["leftLeg", "rightLeg", "leftArm", "rightArm"],
    },
    phases: [
      { name: "setup", captionKo: "세이프티 바를 확인하고 바를 등 상부에 얹어요", t: [0, 0] },
      {
        name: "eccentric",
        captionKo: "숨을 들이마시고 3초간 천천히 내려가요",
        t: [0, 1],
        durationSec: 3,
        breath: "in",
      },
      {
        name: "bottom",
        captionKo: "허벅지가 바닥과 평행, 0.5초 유지",
        t: [1, 1],
        durationSec: 0.5,
        breath: "hold",
      },
      {
        name: "concentric",
        captionKo: "발바닥 전체로 밀어 올리며 내쉬어요",
        t: [1, 0],
        durationSec: 1.5,
        breath: "out",
      },
    ],
    muscleHighlight: {
      primary: ["quadriceps", "gluteus_maximus"],
      secondary: ["hamstrings", "adductors", "erector_spinae"],
    },
    mistakes: [
      { id: "knee_valgus", labelKo: "무릎이 안으로 모임", poseDelta: { kneeIn: 0.6 }, phase: "concentric" },
      {
        id: "butt_wink_lumbar_flexion",
        labelKo: "하단에서 허리가 말림",
        poseDelta: { lumbarFlexionDeg: 18, barForwardM: 0.08 },
        phase: "bottom",
      },
    ],
    camera: {
      demo: [{ pos: [2.2, 1.4, 1.6], target: "UpperTrapsAnchor", fov: 45 }],
      experience: "third_person_side",
    },
    experience: {
      inputs: ["hold", "drag"],
      tempo: { concentric: 1.5, pause: 0.5, eccentric: 3 },
      defaultSets: 2,
      defaultReps: 8,
      loadOptionsKg: [20, 30, 40, 50, 60],
      beginnerLoadKg: 20,
      loadKind: "barbell",
      loadGuideKo: "빈 올림픽 바벨(20kg)로 시작",
    },
  },
  "fallback back_squat",
);
