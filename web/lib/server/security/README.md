# 문의 암호화·PIN 운영 메모

- `INQUIRY_ENC_KEY`는 암호학적 난수 32바이트를 hex 64자 또는 base64 44자로 보관한다. 소스·브라우저·로그·URL에 넣지 않는다.
- 암호문은 `mg1.<keyId>.<nonce>.<ciphertext>.<tag>`이다. AES-256-GCM, 매 암호화마다 새 12바이트 nonce, 16바이트 인증 태그를 사용한다. 문의 번호와 `content`·`meta`·`reply` 필드를 AAD로 묶는다. 아웃박스에는 문의 번호와 수신자 UUID를 묶는다.
- PIN과 복구 코드·트레이너 암호는 Node 24 내장 Argon2id로 해시한다. 16바이트 난수 salt, 메모리 64MiB, 3회 반복, 병렬도 1, 32바이트 출력값이며 PHC 형식으로 저장한다. 값 비교는 `timingSafeEqual`이다. 검증기는 지원하는 비용만 받으므로 저장값의 비용 변조로 임의 메모리 사용을 유도할 수 없다.
- 최소 런타임은 Node 24.7이다. Argon2가 없는 런타임은 모듈 초기화 시 명확한 오류로 중단하며 약한 해시로 대체하지 않는다. 배포 전 Vercel 프로젝트의 Node 런타임을 `24.x`로 고정하고 실제 Argon2 왕복 검증을 실행한다.
- 문의 열람은 서버에서 사용자/담당자 권한과 잠금을 먼저 확인하고 PIN을 검증한 뒤 DB의 원자적 함수로 실패 횟수·잠금·담당 잡기를 갱신한다. 이 함수가 성공할 때만 복호화한다. 답변은 DB에 남은 15분 열람 권한과 30분 담당 잠금을 다시 확인한다.
- 템플릿 JSON은 답변과 함께 암호화한다. 문의 목록과 Realtime 알림에는 상태 메타데이터만 사용한다. 아웃박스 PIN은 24시간 만료되며 성공 시 삭제한다.

## 키 교체 절차

1. 별도 새 키와 새 식별자를 생성하고, 기존 키를 안전한 비밀 저장소에 유지한다. 서비스의 조회를 잠시 유지보수 모드로 전환하고 DB 백업을 확보한다.
2. 서버에서 기존 `createEncryption(oldKey, oldKeyId)`로 각 암호문을 원래 AAD와 함께 해독한 뒤 `createEncryption(newKey, newKeyId)`로 재암호화한다. 문의 내용·선택 정보·답변·미만료 아웃박스를 모두 포함한다. 평문 중간 파일이나 로그를 만들지 않는다.
3. 트랜잭션별 변환 건수와 실패 건수만 기록하고 새 키로 모든 대상의 복호화를 검증한다. 모든 활성 암호문이 바뀌기 전까지 운영 환경의 기본 키를 전환하지 않는다.
4. 새 키/식별자를 배포하고 유지보수를 해제한다. 백업 복구 정책상 필요한 기간까지 이전 키를 보관한다. `createEncryption`은 한 번에 한 키를 사용하므로 무중단 혼합 키 운영은 별도 키링 구현 후 검증해야 한다.

근거: [Node.js 24 Crypto 공식 문서](https://nodejs.org/docs/latest-v24.x/api/crypto.html#cryptoargon2algorithm-parameters-callback), [AES-GCM 인증 태그와 AAD API](https://nodejs.org/docs/latest-v24.x/api/crypto.html#ciphersetaadbuffer-options).
