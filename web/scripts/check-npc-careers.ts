import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

export function checkNpcCareers(
  root = fileURLToPath(new URL("../../", import.meta.url)),
) {
  const master = readFileSync(
    resolve(root, "00.명령프롬프트/MIND_GYM_마스터_명령프롬프트.md"),
    "utf8",
  );
  const errors: string[] = [];
  const ids = [
    "trainer_lower",
    "trainer_upper",
    "trainer_free",
    "trainer_yoga",
    "ai_honeyram",
    "ai_honeyram_holo",
  ];
  ids.forEach((id, index) => {
    const data = JSON.parse(
      readFileSync(resolve(root, `web/content/npc/${id}.json`), "utf8"),
    );
    let expected: string[] = [];
    if (index < 3) {
      const section = master.match(
        new RegExp(`#### NPC-${index + 1} [\\s\\S]*?(?=\\n####|\\n###|$)`),
      )?.[0];
      const career = section?.match(/^- \*\*이력[^\n]*?\*\*:\s*(.+)$/m)?.[1];
      if (!career) {
        errors.push(`${id}: 마스터 이력 줄을 찾을 수 없습니다.`);
        return;
      }
      expected = career.split(" / ");
    } else if (index === 3) expected = ["이력 준비 중"];
    const normalize = (value: string) => value.replace(/\s+/g, "");
    if (
      !Array.isArray(data.careers) ||
      data.careers.length !== expected.length ||
      data.careers.some(
        (line: string, i: number) =>
          typeof line !== "string" ||
          normalize(line) !== normalize(expected[i] ?? ""),
      )
    )
      errors.push(`${id}: 마스터 §5.2 이력과 다릅니다.`);
    if (data.status !== "draft")
      errors.push(`${id}: 승인 전 상태는 draft여야 합니다.`);
  });
  return errors;
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const errors = checkNpcCareers();
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exitCode = 1;
  } else console.log("NPC 6종 이력·draft 검사 통과 (마스터 §5.2)");
}
