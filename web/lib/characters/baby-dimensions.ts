// T18 trainers and visitors share the baked 0.7 scale. Do not rescale at runtime.
const SOURCE_SCALE = 2.525399138085589;
const NECK_Y = 0.34325;
const SOURCE_TOP = 0.69;
const SOURCE_FLOOR = 0.001;
export const BABY_HEAD_SCALE = 0.8;
export const BABY_HEIGHT = {
  visitor:
    (NECK_Y + (SOURCE_TOP - NECK_Y) * BABY_HEAD_SCALE - SOURCE_FLOOR) *
    SOURCE_SCALE *
    0.7,
  trainer:
    (NECK_Y + (SOURCE_TOP - NECK_Y) * BABY_HEAD_SCALE - SOURCE_FLOOR) *
    SOURCE_SCALE *
    0.7,
} as const;
export const BABY_VISITOR_LABEL_Y = BABY_HEIGHT.visitor + 0.16;
export const BABY_TRAINER_CARD_Y = BABY_HEIGHT.trainer + 0.48;
export const BABY_THIRD_PERSON_FOCUS_Y = BABY_HEIGHT.visitor * 0.75;
