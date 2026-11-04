import type { Metadata } from "next";
import { PolicyLayout } from "../policy-layout";

export const metadata: Metadata = { title: "이용약관 | MIND GYM" };

export default function TermsPage() {
  return (
    <PolicyLayout title="이용약관">
      <section>
        <h2>1. 서비스 이용</h2>
        <p>
          MIND GYM은 가상 헬스장을 둘러보고 운동 방법을 알아보며 개인 기록과
          문의 흐름을 체험하는 서비스입니다. 만 14세 이상만 가입할 수 있습니다.
        </p>
      </section>
      <section>
        <h2>2. 계정과 체험 기록</h2>
        <p>
          현재 계정과 기록은 이 브라우저에만 저장됩니다. 다른 기기와
          동기화하거나 실제 담당자에게 문의를 전송하지 않습니다. 닉네임과
          비밀번호를 관리하고, 다른 서비스에서 사용하는 비밀번호나 실제 민감한
          정보를 체험에 입력하지 말아 주세요.
        </p>
      </section>
      <section>
        <h2>3. 운동 안내와 답변</h2>
        <p>
          운동 정보와 하니램봇 답변은 일반적인 안내이며 의료 진단·처방이
          아닙니다. 통증·어지럼·흉통이 있으면 운동을 멈추고 전문의와 상담하세요.
          응급 증상은 119 또는 병원에 도움을 요청하세요.
        </p>
        <p className="mt-3">
          실제 서비스에서 AI가 작성한 답변은 작성 출처와 관리자 검토 상태를
          표시하며, 관리자 검토에 따라 수정·철회할 수 있습니다. 외부 AI 처리에
          동의하지 않은 경우에는 관리자 직접 답변 경로를 선택할 수 있습니다.
          사람 트레이너의 의견을 AI 답변으로 대신하지 않습니다.
        </p>
      </section>
      <section>
        <h2>4. 이용 시 지켜 주세요</h2>
        <ul>
          <li>다른 사람의 개인정보나 타인을 해치는 내용을 입력하지 않아요.</li>
          <li>계정·PIN을 무단으로 열람하거나 서비스 운영을 방해하지 않아요.</li>
          <li>
            운동은 자신의 상태에 맞는 범위에서 진행하고, 필요하면 전문가의
            도움을 받아요.
          </li>
        </ul>
      </section>
      <section>
        <h2>5. 서비스 준비와 정책 변경</h2>
        <p>
          현재는 체험 단계로 기능·기록 구조가 바뀔 수 있어요. 실제 서비스의 이용
          제한·계정 삭제·운영 변경 절차는 운영 전에 별도로 확정하고 안내합니다.
          이 초안은 아직 확정되지 않은 기능이나 서비스 수준을 보장하지 않습니다.
        </p>
      </section>
      <section>
        <h2>6. 운영 문의</h2>
        <p>개인 운영 MIND GYM의 이용·개인정보 관련 문의처입니다.</p>
        <a
          href="mailto:lineofsun.root@gmail.com"
          className="inline-flex min-h-11 items-center break-all text-[var(--mg-lime)] underline underline-offset-4"
        >
          lineofsun.root@gmail.com
        </a>
      </section>
    </PolicyLayout>
  );
}
