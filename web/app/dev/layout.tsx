import { notFound } from "next/navigation";
import type { ReactNode } from "react";

/** V-final: 개발용 화면(/dev/ui·smoke·sim·npc)은 production 빌드에서 404 처리한다(코디네이터 결정). */
export default function DevLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound();
  return children;
}
