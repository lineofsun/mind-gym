import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "@/styles/design-system.css";

export const metadata: Metadata = {
  title: "MIND GYM",
  description: "처음이어도 괜찮아요. 나만의 속도로 만나는 가상 헬스장.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
