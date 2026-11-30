# 작업 기록 (WORKLOG)

두 사람의 Claude Code가 서로 무슨 작업을 하는지 알 수 있게 하는 공유 메모입니다. 작업을 시작할 때와 끝낼 때 고치고 커밋하세요. 오래된 항목은 "완료"에서 지워도 됩니다.

## 진행 중

| 담당 | 브랜치 | 건드리는 곳 | 시작일 | 메모 |
| --- | --- | --- | --- | --- |
| (예) jinseo04 | `feature/검색-추천` | `frontend/src/components/ProductSearch.jsx` | 2026-11-30 | 비슷한 이름 추천 |
| SH0315 | `fix/ingredient-normalize` | `backend/.../check/IngredientNormalizer.java`, `src/test/.../check` | 2026-11-30 | 성분명 제형 단어(granules, micronized 등) 때문에 같은 성분 중복을 놓치는 문제 |

## 완료

| 담당 | 브랜치/PR | 내용 | 다음 사람이 알아야 할 점 |
| --- | --- | --- | --- |
| jinseo04 | `main` | 프로젝트 초기 업로드, README·CLAUDE.md 정리 | `.env`는 각자 만들어야 함 |
| jinseo04 | `feature/search-suggest` | 검색 화면: 비슷한 이름 추천(`frontend/src/similar.js`), 품목 선택 시 결과 목록 닫기 | `npm run build` 통과. 브라우저에서 직접 눌러 보는 확인은 아직 안 함 |
| SH0315 | `fix/mac-gradlew` | Mac/Linux에서 `./gradlew` 실행 권한 추가, `backend/data/`를 .gitignore에 추가 | Windows에는 영향 없음 |

## 아이디어 · 할 일

- 비슷한 이름 추천은 지금 "검색해서 본 이름"만 후보로 씁니다. 처음 검색하는 품목까지 추천하려면 백엔드에 이름 목록/자동완성 API가 필요합니다.

## 확인 못 한 것

- 공공 API 실제 응답으로 DUR 병용금기가 잡히는지 (`README.md`의 "아직 검증하지 않은 것" 참고)
