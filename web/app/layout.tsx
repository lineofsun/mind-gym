import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "@/styles/design-system.css";

const siteUrl = process.env.APP_URL ?? "https://mind-gym-two.vercel.app";
const title = "MIND GYM · 초보자를 위한 가상 헬스장";
const description =
  "처음이어도 괜찮아요. 3D 헬스장을 천천히 걸어 다니며 기구 사용법을 보고, 트레이너에게 운동·식단을 편하게 물어보세요.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "MIND GYM",
  description,
  openGraph: {
    type: "website",
    siteName: "MIND GYM",
    locale: "ko_KR",
    url: "/",
    title,
    description,
  },
  // Small square thumbnail (app/opengraph-image.jpg, app/twitter-image.jpg).
  twitter: { card: "summary", title, description },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
