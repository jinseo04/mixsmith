# 작업 기록 (WORKLOG)

두 사람의 Claude Code가 서로 무슨 작업을 하는지 알 수 있게 하는 공유 메모입니다. 작업을 시작할 때와 끝낼 때 고치고 커밋하세요. 오래된 항목은 "완료"에서 지워도 됩니다.

## 진행 중

| 담당 | 브랜치 | 건드리는 곳 | 시작일 | 메모 |
| --- | --- | --- | --- | --- |
| (예) jinseo04 | `feature/검색-추천` | `frontend/src/components/ProductSearch.jsx` | 2026-11-30 | 비슷한 이름 추천 |

## 완료

| 담당 | 브랜치/PR | 내용 | 다음 사람이 알아야 할 점 |
| --- | --- | --- | --- |
| jinseo04 | `main` | 프로젝트 초기 업로드, README·CLAUDE.md 정리 | `.env`는 각자 만들어야 함 |
| SH0315 | `fix/mac-gradlew` | Mac/Linux에서 `./gradlew` 실행 권한 추가, `backend/data/`를 .gitignore에 추가 | Windows에는 영향 없음 |

## 아이디어 · 할 일

- 검색어와 비슷한 이름 추천 (목업 `artifact/mixsmith.html`에는 구현됨, 실제 프론트에는 아직)
- 검색 결과에서 품목을 담으면 결과 목록 닫기 (목업에만 반영)

## 확인 못 한 것

- 공공 API 실제 응답으로 DUR 병용금기가 잡히는지 (`README.md`의 "아직 검증하지 않은 것" 참고)
