import Link from "next/link";
import type { ReactNode } from "react";

export function PolicyLayout({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto min-h-dvh max-w-3xl px-6 py-10 text-[var(--mg-ink)] sm:py-16">
      <Link
        href="/"
        className="inline-flex min-h-11 items-center text-sm text-[var(--mg-lime)]"
      >
        ← MIND GYM으로 돌아가기
      </Link>
      <header className="mb-10 mt-8 border-b border-white/15 pb-8">
        <p className="mb-3 text-sm text-[var(--mg-muted)]">
          체험 서비스 정책 초안 · 2026년 11월 4일
        </p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="mt-5 leading-7 text-[var(--mg-muted)]">
          현재는 브라우저에 저장하는 로컬 체험이에요. 실제 서비스와 외부 처리에
          관한 항목은 운영자가 확정한 뒤 적용합니다.
        </p>
      </header>
      <article className="grid gap-9 text-sm leading-7 [&_h2]:mb-3 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:ml-5 [&_ul]:list-disc">
        {children}
      </article>
      <footer className="mt-12 border-t border-white/15 pt-5">
        <nav aria-label="서비스 정책" className="flex flex-wrap gap-5 text-sm">
          <Link
            href="/privacy"
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            개인정보 처리방침
          </Link>
          <Link
            href="/terms"
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            이용약관
          </Link>
        </nav>
      </footer>
    </main>
  );
}
