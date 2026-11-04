import type { Metadata } from "next";
import { PolicyLayout } from "../policy-layout";

export const metadata: Metadata = { title: "개인정보 처리방침 | MIND GYM" };

export default function PrivacyPage() {
  return (
    <PolicyLayout title="개인정보 처리방침">
      <section>
        <h2>1. 운영자와 문의처</h2>
        <p>
          MIND GYM은 개인이 운영하는 운동 안내·기록 서비스입니다. 개인정보 관련
          열람·정정·삭제 및 운영 문의는 아래 연락처로 보내 주세요.
        </p>
        <a
          href="mailto:lineofsun.root@gmail.com"
          className="inline-flex min-h-11 items-center break-all text-[var(--mg-lime)] underline underline-offset-4"
        >
          lineofsun.root@gmail.com
        </a>
      </section>
      <section>
        <h2>2. 현재 체험에서 저장하는 정보</h2>
        <ul>
          <li>
            가입·로그인: 닉네임, 트레이너 답변 참고용 성별, 비밀번호의 해시, 로그인 상태.
          </li>
          <li>운동 기록: 출석 날짜, 식단·물·운동 기록, 메모, 성장 포인트.</li>
          <li>
            문의: 분류·내용, 열람 PIN의 해시, 접수·답변 상태, 선택한 답변 방식과
            외부 AI 처리 동의 여부.
          </li>
          <li>
            선택 입력: 키·몸무게·운동 경력·목표·운동 가능 시간·식습관·식사 제약.
            입력하지 않아도 일반 문의를 접수할 수 있어요.
          </li>
        </ul>
        <p className="mt-3">
          현재 체험에서는 브라우저 저장소(localStorage)에만 저장하며
          서버·담당자·외부 AI로 보내지 않습니다. 문의 본문은 브라우저 저장소에
          평문으로 남으므로 실제 민감한 내용 대신 예시를 입력해 주세요. PIN은
          체험 화면의 열람 기능이며 브라우저 저장소 자체를 암호화하지 않습니다.
        </p>
      </section>
      <section>
        <h2>3. 가입 연령과 선택 정보</h2>
        <p>
          만 14세 이상만 가입할 수 있어요. 생년월일을 수집하지 않고 가입
          화면에서 만 14세 이상인지 확인합니다. 건강과 관련된 선택 정보는 답변에
          필요한 범위에서 본인이 선택해 입력합니다.
        </p>
      </section>
      <section>
        <h2>4. 외부 AI 처리와 국외 이전</h2>
        <p>
          실제 서비스의 AI 답변 방식을 선택하면 외부 AI 처리에 대해 별도로
          동의해야 합니다. 동의하지 않아도 “관리자가 직접 답변” 경로로 문의할 수
          있어요. 통증·부상 문의는 사람 담당자에게 연결합니다.
        </p>
        <p className="mt-3">
          외부 처리에 사용할 서비스·수탁자·이전 국가·처리 항목·보유 기간은
          운영자가 확정 후 이곳에 고지합니다. 현재 체험에서는 이러한 전송이
          일어나지 않습니다.
        </p>
        <dl className="mt-4 grid gap-3 rounded-2xl border border-white/15 p-5">
          <div>
            <dt className="font-semibold">서비스 제공자·수탁자 / 이전 국가</dt>
            <dd>실제 사용하는 AI 엔진에 따라 확정 예정</dd>
          </div>
          <div>
            <dt className="font-semibold">처리 목적 / 예정 항목</dt>
            <dd>
              질문에 대한 식단·루틴 안내 작성 / 문의 분류·본문과 선택 입력
            </dd>
          </div>
          <div>
            <dt className="font-semibold">
              전송 시점·방법 / 보유 기간 / 수탁자 연락처
            </dt>
            <dd>서비스 운영 전에 구체적인 내용을 확정·고지할 항목</dd>
          </div>
          <div>
            <dt className="font-semibold">전송하지 않는 정보에 관한 설계</dt>
            <dd>
              PIN·닉네임·계정 식별자·IP·텔레그램 식별자는 답변 작업자에게
              전달하지 않으며, 본문 연락처와 URL은 전송 전 마스킹합니다.
            </dd>
          </div>
        </dl>
      </section>
      <section>
        <h2>5. 보관과 삭제</h2>
        <p>
          현재 로컬 체험 기록은 브라우저의 사이트 데이터 삭제 기능으로 직접 지울
          수 있어요. 로그아웃만으로 기록이 삭제되지는 않습니다.
        </p>
        <p className="mt-3">
          실제 서비스의 회원 탈퇴·문의 열람본 보관·백업 삭제 정책은 운영 전에
          확정합니다. 비동기 답변 작업의 설계상 원문 보관 기간은 게시 후 30일,
          감사 메타데이터는 1년이며, 현재 로컬 체험에 이 자동 삭제 주기를 적용한
          것은 아닙니다.
        </p>
      </section>
      <section>
        <h2>6. 정책의 확정과 변경</h2>
        <p>
          이 페이지는 서비스 준비 단계의 골격입니다. 실제 수탁자·국외 이전
          고지·삭제 절차를 확정하고 변경 사항을 안내한 뒤 실제 외부 처리를
          시작합니다.
        </p>
      </section>
    </PolicyLayout>
  );
}
