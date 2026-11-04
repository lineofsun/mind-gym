# T04 진행 원장

- Task: task_aff2bc623b03 / Dispatch: ctx_9bee60e53db2
- 작업자: Codex / term_c8030d10-84e9-4ca9-b18e-42b81d7c88f0
- 완료: 7종 컨셉 시트·표정·의상 디테일 생성, 정면 추출, 컨택트 시트, NPC 실루엣 5종. 생성 원본 7개와 프로젝트 사본 SHA-256 일치. 7종 및 실루엣 시각 검수.
- 진행 중: 없음. T04 컨셉 제작과 검토 자료를 완료했으며 G1 사용자 승인 대기.
- 다음: 코디네이터가 G1 사용자 승인을 수집하고, 승인 후 별도 T06으로 3D 제작을 시작한다.
- 파일: assets-src/characters/*/concept/{concept-sheet.png,front.png,prompts.md}, NPC front-silhouette.png 5개, docs/reference/concepts/{contact-sheet.png,silhouettes.png,summary.md,characters.json,qa.json,build_review_sheets.py,manifest.json,file-list.md}.
- 이슈: 코디네이터가 이 경로의 진행 원장과 Pillow를 통한 정면 크롭·배열·흑백 실루엣 가공을 승인함. 레퍼런스 원본 입력과 재생성 없이 생성 결과만 가공한다.
- 승인: G1 대기. 3D 제작은 이 작업에 포함되지 않음.
- 검토: 7종 1536×1024 전체 시트, 요가의 3표정, NPC 5실루엣을 직접 확인했다. 독립적인 사람 대상 블라인드 테스트 및 3D 비율 계측은 수행하지 않았다.
- 커밋: feat(art): original character concept sheets [codex] — 실제 해시는 worker_done 인계 메시지에 기록한다.

## 사용자 직접 수정 요청 · 2026-11-04

- 기존 T04 Dispatch는 완료된 상태이며 이번 수정은 새로운 사용자 직접 요청으로 진행한다.
- 완료: 상체 흰색 긴팔 컴프레션, 하니램봇 남성형 프레임, 하체 볼륨 소폭 축소·짧은 숏컷·남성적인 얼굴을 3면도·표정·디테일에 반영하고 시각 검수했다.
- 원본 보존: 세 캐릭터의 기존 시트를 concept-sheet-v1-*.png로 각각 복사했다.
- 완료: 정면·컨택트·실루엣 갱신, 최초/편집 프롬프트 및 하체 폭 목표 0.72 기록.
- 진행 중: 없음. 수정본 사용자 검토 대기이며 3D 제작은 시작하지 않음.
- 파일: 수정 캐릭터 3개 concept/ 폴더와 docs/reference/concepts/.
