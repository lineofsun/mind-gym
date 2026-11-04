import { SmokeCanvas } from "@/components/world/smoke-canvas";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col justify-center gap-8 px-6 py-12 sm:px-10">
      <header className="space-y-4">
        <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
          MIND GYM
        </h1>
        <p className="text-xl font-medium sm:text-2xl">처음이어도 괜찮아요.</p>
        <p className="max-w-lg text-base leading-7 text-muted">
          나만의 속도로 운동을 시작할 가상 헬스장을 준비하고 있어요.
        </p>
      </header>
      <SmokeCanvas />
    </main>
  );
}
