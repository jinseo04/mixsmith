# 작업 기록 (WORKLOG)

두 사람의 Claude Code가 서로 무슨 작업을 하는지 알 수 있게 하는 공유 메모입니다. 작업을 시작할 때와 끝낼 때 고치고 커밋하세요. 오래된 항목은 "완료"에서 지워도 됩니다.

## 진행 중

| 담당 | 브랜치 | 건드리는 곳 | 시작일 | 메모 |
| --- | --- | --- | --- | --- |
| (예) jinseo04 | `feature/검색-추천` | `frontend/src/components/ProductSearch.jsx` | 2026-11-30 | 비슷한 이름 추천 |
| SH0315 | `fix/dur-taboo-ingredient` | `backend/.../publicapi/DurClient.java`, `check/CheckService.java`, `check/CheckEngine.java`(병용금기 부분), `application.yml` | 2026-11-30 | DUR 병용금기를 성분 기준 API로 전환 |

## 완료

| 담당 | 브랜치/PR | 내용 | 다음 사람이 알아야 할 점 |
| --- | --- | --- | --- |
| jinseo04 | `main` | 프로젝트 초기 업로드, README·CLAUDE.md 정리 | `.env`는 각자 만들어야 함 |
| jinseo04 | `feature/ci-automerge` | GitHub Actions: PR 테스트·빌드 통과 시 자동 머지 (`.github/workflows/ci.yml`) | 실제 Actions 실행은 PR을 올려야 확인됨. 충돌은 자동으로 못 풀어서 PR에 남음 |
| jinseo04 | `feature/search-suggest` | 검색 화면: 비슷한 이름 추천(`frontend/src/similar.js`), 품목 선택 시 결과 목록 닫기 | `npm run build` 통과. 브라우저에서 직접 눌러 보는 확인은 아직 안 함 |
| SH0315 | `fix/mac-gradlew` | Mac/Linux에서 `./gradlew` 실행 권한 추가, `backend/data/`를 .gitignore에 추가 | Windows에는 영향 없음 |
| SH0315 | `fix/ingredient-normalize` | 성분명 정규화: 제형·가공 단어(granules, micronized, coated, powder 등)와 함량 숫자, bisulfate 염을 떼고 비교해 같은 성분 중복을 놓치지 않게 함 | 이미 DB에 저장된 약은 그 약을 한 번 다시 검색해야 새 기준으로 바뀜(판정은 DB 값을 씀). 확인 못 함: Windows |

## 아이디어 · 할 일

- **[다음 작업] DUR 병용금기를 성분 기준 API로 바꾸기** (SH0315, 2026-11-30 조사)
  - 문제: 지금 쓰는 제품 기준 API(`DURPrdlstInfoService03/getUsjntTabooInfoList03`)는 한 줄이 "내 제품 ↔ 상대 제품" 쌍이라 같은 성분이 제품 수만큼 반복된다. 케토롤락(케토라신정)은 1,383줄인데 `DurClient`가 앞 500줄(`MAX_PAGES = 5`)만 읽어서 **케토롤락 + 피록시캄 병용금기를 놓치고** "일부 확인 불가"로 나온다.
  - 해결: 성분 기준 API `https://apis.data.go.kr/1471000/DURIrdntInfoService03/getUsjntTabooInfoList02`를 쓴다. 식약처 병용금기 **전체가 1,836쌍**뿐이라 서버가 전체를 한 번 받아 캐시해 두고, 담은 약들의 성분끼리 짝지어 목록에 있으면 "위험"으로 판정한다. 한도 숫자가 필요 없고 발표 때 설명하기 쉽다.
  - 응답 메모: `items`가 `[{"item": {...}}]` 형태. 주요 필드 `INGR_CODE`, `INGR_ENG_NAME`(예: Ketorolac), `MIXTURE_INGR_CODE`, `MIXTURE_INGR_ENG_NAME`, `PROHBT_CONTENT`, `DEL_YN`. `ingrCode=D000274`로 조회하면 케토롤락 금기 34건(피록시캄 포함). `ingrName` 파라미터는 걸러지지 않는다.
  - 성분 비교는 `IngredientNormalizer`로 영문명을 맞추면 된다 ("Ketorolac Tromethamine" → "ketorolac").
  - 바꿀 곳: `DurClient`, `CheckService`, `application.yml`(새 주소), 판정 테스트(케토롤락 + 피록시캄 = 위험), `.env.example`·README 안내.
  - 키: data.go.kr에서 **"의약품안전사용서비스(DUR)성분정보"**를 따로 활용신청해야 한다(품목정보와 별개). jinseo04 키는 신청 완료.
- 비슷한 이름 추천은 지금 "검색해서 본 이름"만 후보로 씁니다. 처음 검색하는 품목까지 추천하려면 백엔드에 이름 목록/자동완성 API가 필요합니다.

## 확인 못 한 것

- 공공 API 실제 응답으로 DUR 병용금기가 잡히는지 (`README.md`의 "아직 검증하지 않은 것" 참고)
  - 2026-11-30 확인: 케토롤락+아스피린, 케토롤락+이부프로펜, 클래리스로마이신+심바스타틴은 "위험"으로 잡힘. 케토롤락+피록시캄은 놓침(위 "다음 작업" 참고).
