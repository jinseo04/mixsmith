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
| jinseo04 | `feature/wireframe-screens` | 와이어프레임(복용 알림·기록 제외) 반영. 백엔드: 이메일 중복 확인, 가입 약관·출생연도·비밀번호 규칙(영문+숫자), 마이페이지 API(정보 수정·비밀번호 변경·요약·동의 철회·탈퇴), 회원 정지(`status`), 관리자 회원 목록·정지, 호출 현황(`/admin/stats`), 내 목록 용량·복용 시간·수정(PATCH), 키워드 '연결 성분', 약 분류·이미지·효능, 병용금기 상대 성분(`/products/{type}/{id}/taboo`), 성분 이름 검색. 프론트: 메인·품목 검색·판정 결과·로그인·가입·내 목록·마이페이지·관리자 화면 구성(색은 그대로, 나중에 바꿈) | 서버를 **다시 켜야** 새 칸(`member.status`·`birth_year`, `user_item.dose`·`timing`, `product.category`·`image_url`·`efficacy_text`, `food_keyword.linked_ingredient`)이 자동으로 생겨요. 확인: `gradlew test`, `npm run build`, 새 API 전부 직접 호출, 메인·검색·결과·가입·로그인·내 목록·마이페이지·관리자 화면 직접 클릭. 못 한 것: 판정 기록 화면 재확인, 비밀번호 변경·탈퇴·정지의 화면 클릭(API로만 확인), 휴대폰 너비, 영양제 판정. 정지는 로그인에서만 막아서 이미 받은 토큰은 최대 1시간 더 쓸 수 있음. 호출 현황은 서버 메모리라 재시작하면 0부터 |
| jinseo04 | `feature/ci-automerge` | GitHub Actions: PR 테스트·빌드 통과 시 자동 머지 (`.github/workflows/ci.yml`) | 실제 Actions 실행은 PR을 올려야 확인됨. 충돌은 자동으로 못 풀어서 PR에 남음 |
| jinseo04 | `feature/search-suggest` | 검색 화면: 비슷한 이름 추천(`frontend/src/similar.js`), 품목 선택 시 결과 목록 닫기 | `npm run build` 통과. 브라우저에서 직접 눌러 보는 확인은 아직 안 함 |
| SH0315 | `fix/mac-gradlew` | Mac/Linux에서 `./gradlew` 실행 권한 추가, `backend/data/`를 .gitignore에 추가 | Windows에는 영향 없음 |
| SH0315 | `fix/ingredient-normalize` | 성분명 정규화: 제형·가공 단어(granules, micronized, coated, powder 등)와 함량 숫자, bisulfate 염을 떼고 비교해 같은 성분 중복을 놓치지 않게 함 | 이미 DB에 저장된 약은 그 약을 한 번 다시 검색해야 새 기준으로 바뀜(판정은 DB 값을 씀). 확인 못 함: Windows |
| SH0315 | `fix/dur-taboo-ingredient` | DUR 병용금기를 성분 기준 API(`DURIrdntInfoService03`)로 전환. 전체 성분 쌍(약 1,800줄, 삭제 규칙 제외)을 처음 한 번 받아 캐시하고 담은 약끼리 양방향·복합 규칙까지 비교. `[{item:{}}]` 응답 모양 처리 추가 | 키에 **DUR 성분정보 활용신청** 필요. 첫 판정만 약 2.5초(이후 캐시). 확인함: 케토롤락+피록시캄/아스피린/이부프로펜, 클래리스로마이신+심바스타틴 = 위험, 아스피린+아세트아미노펜 = 안전. 확인 못 함: Windows, 화면에서 직접 클릭 |
| SH0315 | `feature/hide-user-role` | 상단 사용자 표시: 일반 회원은 닉네임만, 관리자만 `(ADMIN)` 표시 (`frontend/src/App.jsx`) | `npm run build` 통과. 관리자 표시는 화면에서 확인함 |
| SH0315 | `feature/ingredient-korean-name` | 약 성분을 화면에 한글로 표시: 식약처 '의약품 주성분 상세' 전체(125,286줄, 42,090개 제품)로 영문→한글 사전 `backend/src/main/resources/ingredient-ko.tsv`(2,477개)를 만들어 `Ingredient.displayName()`에서 사용. 판정 비교는 그대로 영문 | 사전 다시 만들기: 주성분 상세를 500줄씩 JSON으로 받은 폴더를 `MCPN_DIR`로 주고 `./gradlew test --tests com.mixsmith.tools.IngredientKoDictionaryBuilder`. 짝을 확신 못 하는 성분(수액의 아미노산 일부, 효소제 상품명 등)은 영문으로 남음. 확인 못 함: Windows |
| SH0315 | `feature/search-autocomplete` | 검색창 자동 검색: 입력이 0.3초 멈추면 검색 버튼 없이 결과 목록 표시(디바운스, 2글자 이상). 결과 목록은 3~4개 높이로 보이고 나머지는 스크롤(`styles.css`의 `.search-results`). 입력하면 이름에 그 글자가 들어간 품목 중 **판정에 많이 쓰인 이름 3개**를 '혹시 이 이름을 찾으시나요?'로 추천(`product.check_count` 칸 추가, `GET /api/products/popular`). 팀원의 비슷한 이름 추천은 결과가 0건일 때만 표시. 탭을 바꾸면 검색창을 비움. 검색창 안 오른쪽에 초기화(✕) 버튼(글자가 있을 때만 보임, 누르면 검색어·결과·추천을 비우고 커서는 검색창에 남김). 품목을 고르면 결과 목록을 접고(결과는 유지), 검색창을 다시 클릭하면 펼침. 음식 빠른 선택은 버튼 없이 칩을 누르면 바로 담기(내 목록 화면에서는 내 목록에 추가). 늦게 도착한 예전 검색 결과는 버림 (`frontend/src/components/ProductSearch.jsx`) | `npm run build` 통과. 화면에서 '클래리시드' 빠르게 입력 시 검색 요청 1번만 나가는 것 확인. 비슷한 이름 추천(칩)은 그대로 둠. 확인 못 함: Windows |
| SH0315 | `feature/search-autocomplete` | 회원가입 화면: 텍스트 필드 상태(기본·포커스·오류·통과·제출 중 비활성)와 칸별 인라인 오류. 기준은 서버 `SignupRequest`와 같음(이메일 형식, 비밀번호 8~64자, 닉네임 30자, 동의 필수). 칸을 벗어난 뒤·제출 뒤부터 오류 표시, 첫 오류 칸으로 커서 이동, 중복 이메일(409)은 이메일 칸 아래 표시 (`SignupPage.jsx`, `styles.css`의 `.field`) | 화면에서 빈 제출·형식 오류·중복 이메일 확인. 실제 가입 성공 흐름은 이번에 다시 해 보지 않음. 로그인 화면도 같은 방식 적용(입력칸은 공통 `components/Field.jsx`). 로그인 실패(401)는 서버가 이메일·비밀번호 중 무엇이 틀렸는지 알려 주지 않으므로 두 칸 모두 빨갛게, 문구는 비밀번호 칸 아래 하나만, 비밀번호는 비움 |
| SH0315 | `feature/search-autocomplete` | 토스트 알림(`components/Toast.jsx`, 라이브러리 없이 Context로 구현): 담기·빼기·내 목록 추가·삭제 결과를 화면 아래에 2.5초 표시. 빼기는 '되돌리기' 버튼(4초). 이미 담은 품목·10개 초과·서버 오류는 빨간 토스트. 판정 오류는 화면 안 표시 그대로 | 판정 화면에서 담기·중복·빼기·되돌리기 확인. 내 목록 화면(로그인 필요)의 추가·삭제 토스트는 화면에서 확인 못 함 |
| SH0315 | `fix/popular-suggest-match` | '혹시 이 이름을 찾으시나요?' 추천이 제품명 괄호 속 성분명에 걸려('아세' → 타이레놀정500밀리그람(아세트아미노펜)) 엉뚱한 이름이 나오던 문제 수정. 괄호 속은 빼고 비교, 입력으로 시작하는 이름 먼저·그다음 판정 횟수 순 (`PopularNameRanker`) | 단위 테스트 3개 추가, 실제 서버로 '아세'·'타이'·'케토' 확인 |
| SH0315 | `fix/remaining-screens` | 남은 화면 점검 후 수정: ① 판정 기록 목록이 '일부 확인 불가' 판정을 '안전'으로 보이던 팀 규칙 위반 수정(`check_history.complete` 칸 추가, 예전 기록은 저장된 JSON에서 읽음) ② 내 목록 전체 판정 중 버튼 막기(중복 저장 방지) ③ 관리자 화면: USER는 안내만, 삭제 전 확인 창, 칸별 인라인 오류(공통 Field), 등급 한글, 추가·수정·삭제 토스트 ④ 판정 결과 종류 한글, 기록 목록의 개발용 안내 제거 ⑤ 기록·상세·내 목록·관리자 '불러오는 중' 표시. ⑦ 화면 전환·판정 결과 등장에 짧은 효과(0.22초 페이드+살짝 위로, 움직임 줄이기 설정이면 끔): `App.jsx`의 `.page` key, `styles.css`의 `fade-up`. ⑥ 기록 번호(id)는 모든 회원이 같이 쓰는 번호라 화면에 쓰지 않음: 목록은 등급·제품명·'11월 30일 22:30', 상세는 전체 조합([약] A + [음식] B) + 판정 날짜, 목록 이름은 약 → 영양제 → 음식 순으로 첫 이름 + 외 N(예전 기록도 저장된 결과로 다시 만듦, `HistoryNames`), 판정 직후에는 '판정 기록에 저장됨' 링크(API에는 내 기록 안 순번 seq도 있음). 주소의 번호는 그대로라 403 시연 가능(README 3번 수정). 한글 이름표는 `frontend/src/labels.js`로 모음 | `./gradlew test` 26개, `npm run build` 통과. 점검용 계정으로 화면 확인(일부 확인 불가 표시는 DB 값을 바꿔 확인). 확인 못 함: Windows, 공공 API가 실제로 실패하는 상황 |
| SH0315 | `docs/readme-update` | README 최신화: API 수·테스트·실행 확인 상태, Mac 명령, CI 자동 머지 설명, 시연 순서(병용금기·검색창 추가, 옛 문구 수정), 프론트 코드 구조, 발표 질문 대비 8개 추가, '확인한 것 / 아직 검증하지 않은 것' 재정리 | 아직 검증 안 함: 영양제 판정, Windows, 좁은 화면 |
| SH0315 | `feature/health-data-manage` | 마이페이지 '동의 관리 (건강정보)' 메뉴와 제목을 '건강정보 관리'로 변경, 안쪽 묶음 제목은 '수집·이용 동의'(제목과 겹치지 않게) (`MyPage.jsx`) | `npm run build` 통과. 화면은 로그인 필요라 직접 확인 못 함 |
| SH0315 | `feature/health-data-manage` | 판정 기록 개별 삭제: `DELETE /api/checks/{id}`(본인 기록만, 남의 기록 403·없는 기록 404, 성공 204, `CheckHistoryService.delete`). 기록 목록 각 줄과 상세 화면에 '삭제' 버튼(확인 창 → 토스트, 상세에서 지우면 목록으로 이동). 단위 테스트 3개(`CheckHistoryDeleteTest`) | `./gradlew test`(39개, 1개 건너뜀)·`npm run build` 통과. 실제 서버로 403·404·401·204 확인, 화면에서 목록 삭제·상세 삭제 확인(임시 계정은 확인 후 삭제). 전체 삭제는 넣지 않음(마이페이지 '건강정보 관리'의 철회가 내 목록까지 같이 지움). 확인 못 함: Windows |
| SH0315 | `feature/health-data-manage` | 판정 기록 삭제 확인을 브라우저 기본 확인 창(`window.confirm`) 대신 화면 안 모달로 변경: 공통 `components/ConfirmDialog.jsx`(라이브러리 없이 브라우저 기본 `<dialog>`·`showModal()`, 뒤 화면 막힘·어두운 배경). 닫기는 취소·Esc·바깥 클릭, 처음 커서는 '취소'(실수 삭제 방지), 지우는 중엔 버튼 막고 '삭제 중…'. 스타일은 `styles.css`의 `.confirm-dialog` | `npm run build` 통과. 화면에서 목록·상세 모두 모달 열기·Esc 취소·바깥 클릭 취소·삭제 확인(임시 계정은 확인 후 삭제). 관리자 화면 삭제는 아직 `window.confirm` 그대로. 확인 못 함: Windows, 휴대폰 너비 |
| SH0315 | `feature/health-data-manage` | 판정 기록 목록 줄 맞춤: 오른쪽 묶음(`.actions`)이 자식 높이를 늘려 날짜 글자는 위, '삭제'는 가운데에 놓여 약 3px 어긋나던 것 수정(`.history-actions`·`.history-name`, 모두 세로 가운데). 삭제를 글자 링크 대신 빨간 테두리 작은 버튼(`button.danger-outline`, 마우스 올리면 채움)으로, 상세 화면 '이 기록 삭제'도 같은 버튼으로 오른쪽 아래 배치 | `npm run build` 통과. 화면에서 배지·이름·날짜·버튼 세로 위치 차이 1px 이내 확인(임시 계정은 확인 후 삭제) |
| SH0315 | `fix/search-detail-hint` | 품목 검색 오른쪽 안내 문구가 넓은 화면에서 '보여 / 요.'처럼 글자 중간에서 끊기던 것 수정: 글자 크기를 상세 본문과 같은 14px로 맞춰 넓은 화면에선 한 줄로 표시, 좁아질 때는 단어 단위 줄바꿈(`word-break: keep-all`)과 줄 길이 고르게(`text-wrap: balance`) (`wireframe.css`의 `.detail-empty`). 메인 화면 품목 이름 칸 아래 '입력하면 공공 API 검색 결과가…' 안내 문구 삭제(`HomePage.jsx`의 `hint`) | 1440px 너비에서 한 줄로 보이는 것 확인, 메인 화면에서 문구가 사라진 것 확인. 확인 못 함: Windows |
| SH0315 | `feature/ui-polish` | UI 정돈 + 색 적용: 새 파일 `frontend/src/theme.css`(main.jsx에서 맨 마지막에 불러옴, 기존 styles.css·wireframe.css는 그대로 두고 덮기만). 팔레트 아이보리 바탕 `#f3f1ec` + 남청 강조 `#2c5877`(신호등 3색과 안 겹치게 강조는 파랑 하나): 주 버튼·선택 탭·로고·링크·포커스 테두리, 버튼 마우스 올림·누름 반응, 판정 카드·미리보기 등급 색, 체크박스 강조색. 정돈: 한글 단어 중간 줄바꿈 방지(`word-break: keep-all`), 등급 배지 세로 쪼개짐 방지, 휴대폰 너비 머리글 2줄 정리·미리보기 세로 배치·판정 기록 줄 배치. `HomePage.jsx` 미리보기 등급에 클래스 하나 추가 | `npm run build` 통과. 1440·390 너비로 메인·검색·판정 결과·가입·내 목록·판정 기록·마이페이지 확인(가로 넘침 없음, 임시 계정은 확인 후 삭제). **팀원이 '색은 나중에 바꿈'이라 적어 둔 부분이라 합의 필요.** 확인 못 함: 관리자 화면, Windows. 이 브랜치는 `feature/health-data-manage`와 `fix/search-detail-hint` 위에 만들었음 |
| SH0315 | `feature/ui-polish` | 애니메이션 정리: 움직임 규칙을 `theme.css` '움직임' 칸으로 모음(길이·곡선 변수 `--dur-*`, `--ease-out/in`). 대표 장면은 판정이 나오면 신호등 칸이 '켜짐'(회색 → 등급 색 + 은은한 빛, 0.42초). 화면 전환은 흐린 상태(0.4)에서 시작해 빈 화면 깜빡임 없앰, 자동완성 목록 펼침, 새로 담은 칩 등장, 토스트·확인 모달은 나타남과 사라짐(사라질 때 더 빠르게, `Toast.jsx`·`ConfirmDialog.jsx`), 지운 판정 기록은 옆으로 빠진 뒤 자리가 접힘(`HistoryPage.jsx`). 버튼은 마우스 올림 때 색만, 누를 때 살짝 눌림(표시용 칩 제외). 움직임 줄이기 설정이면 이동·크기 변화는 빼고 흐려짐·색만. 문제 카드 왼쪽 굵은 띠를 전체 테두리 + 옅은 등급색 바탕으로 변경 | `npm run build` 통과. 움직임 캡처(일반·줄이기)를 별도 검토로 2회 확인: 화면 전환·판정 신호등·칩·토스트 등장 통과, 토스트 사라짐은 브라우저에서 직접 재서 확인(150ms). 확인 못 함: 확인 모달·기록 삭제 움직임은 로그인이 필요해 코드로만 검토. 음식 탭을 누르면 빠른 선택 줄이 생기며 아래가 한 번에 내려가는 건 탭 내용 교체라 그대로 둠 |

## 아이디어 · 할 일

- 비슷한 이름 추천은 지금 "검색해서 본 이름"만 후보로 씁니다. 처음 검색하는 품목까지 추천하려면 백엔드에 이름 목록/자동완성 API가 필요합니다.

## 확인 못 한 것

- (DUR 병용금기 실제 응답 확인은 `fix/dur-taboo-ingredient`에서 완료)
