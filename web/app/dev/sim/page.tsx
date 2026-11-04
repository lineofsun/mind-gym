import type { Metadata } from "next";
import { SimSandbox } from "./sandbox";

export const metadata: Metadata = {
  title: "운동 스튜디오 · MIND GYM",
  robots: { index: false, follow: false },
};
export default function Page() {
  return <SimSandbox />;
}
