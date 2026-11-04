import type { InquiryAttachment, Meal } from "@/lib/client-api";
import { Button, Pill } from "@/components/ui/kit";

const mealLabels: Record<Meal, string> = {
  breakfast: "아침",
  lunch: "점심",
  dinner: "저녁",
  snack: "간식",
};
const muted = "text-sm leading-relaxed text-[var(--mg-muted)]";
const cell = "border-b border-[var(--mg-border)] px-3 py-3 text-left align-top";

export function InquiryAttachments({
  attachments,
  onNavigateToEquipment,
}: {
  attachments: InquiryAttachment[];
  onNavigateToEquipment?: (exerciseId: string) => void;
}) {
  return (
    <div className="grid min-w-0 gap-5" aria-label="답변에 첨부된 설계표">
      {attachments.map((attachment, index) => (
        <section
          key={`${attachment.type}-${index}`}
          className="min-w-0 rounded-2xl border border-[var(--mg-border)] bg-white/5 p-4"
        >
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h4 className="font-semibold">{attachment.card.title}</h4>
            {attachment.card.demo && <Pill>체험 설계표</Pill>}
          </div>
          {attachment.type === "diet" ? (
            <>
              <p className={`${muted} mb-3`}>
                설계 기준: {attachment.card.rationale}
              </p>
              <div
                className="max-w-full overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--mg-violet)]"
                role="region"
                aria-label="식단표 가로 스크롤"
                tabIndex={0}
              >
                <table className="w-full min-w-[440px] border-collapse text-sm">
                  <caption className="sr-only">끼니별 식단과 영양 정보</caption>
                  <thead>
                    <tr>
                      <th className={cell} scope="col">
                        끼니·음식
                      </th>
                      <th className={cell} scope="col">
                        kcal
                      </th>
                      <th className={cell} scope="col">
                        탄수화물
                      </th>
                      <th className={cell} scope="col">
                        단백질
                      </th>
                      <th className={cell} scope="col">
                        지방
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {attachment.card.meals.map((meal, mealIndex) => (
                      <tr key={`${meal.meal}-${mealIndex}`}>
                        <th className={cell} scope="row">
                          {mealLabels[meal.meal]}
                          <span className="mt-1 block font-normal">
                            {meal.foodName}
                          </span>
                        </th>
                        <td className={cell}>{meal.kcal}</td>
                        <td className={cell}>{meal.carbG}g</td>
                        <td className={cell}>{meal.proteinG}g</td>
                        <td className={cell}>{meal.fatG}g</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="grid gap-4">
              {attachment.card.days.map((day, dayIndex) => (
                <div key={`${day.label}-${dayIndex}`}>
                  <h5 className="mb-2 text-sm font-semibold">{day.label}</h5>
                  <div
                    className="max-w-full overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--mg-violet)]"
                    role="region"
                    aria-label={`${day.label} 운동표 가로 스크롤`}
                    tabIndex={0}
                  >
                    <table className="w-full min-w-[360px] border-collapse text-sm">
                      <caption className="sr-only">
                        {day.label} 운동 루틴
                      </caption>
                      <thead>
                        <tr>
                          <th className={cell} scope="col">
                            운동
                          </th>
                          <th className={cell} scope="col">
                            세트
                          </th>
                          <th className={cell} scope="col">
                            반복
                          </th>
                          <th className={cell} scope="col">
                            휴식
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {day.exercises.map((exercise, exerciseIndex) => (
                          <tr key={`${exercise.exerciseId}-${exerciseIndex}`}>
                            <th className={cell} scope="row">
                              <span>{exercise.name}</span>
                              {onNavigateToEquipment && (
                                <Button
                                  variant="ghost"
                                  className="mt-2"
                                  onClick={() =>
                                    onNavigateToEquipment(exercise.exerciseId)
                                  }
                                  aria-label={`위치 안내 ${exercise.name}`}
                                >
                                  위치 안내
                                </Button>
                              )}
                            </th>
                            <td className={cell}>{exercise.sets}</td>
                            <td className={cell}>{exercise.reps}</td>
                            <td className={cell}>{exercise.restSec}초</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}
          <p className={`${muted} mt-3`}>{attachment.card.note}</p>
        </section>
      ))}
    </div>
  );
}
