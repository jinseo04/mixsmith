# 믹스미스

약·영양제·음식을 담으면 함께 먹어도 되는지 판정해 주는 웹 서비스입니다. 백엔드(Spring Boot, 8080)와 프론트엔드(React + Vite, 5173)로 나뉘어 있고, ERD · REST API 명세의 결정 사항(테이블 7개, API 18개, JWT, CORS, 공공 API 6종)을 구현했습니다.

> 판정 로직(`CheckEngine`, 정규화, 성분 사전, 키워드 매칭 등)은 단위 테스트 51개로 확인하고, PR마다 GitHub Actions가 자동으로 돌립니다. Mac에서는 서버 전체 실행과 공공 API 연동, 화면까지 확인했습니다(2026-11-30). Windows는 아직 확인하지 못했습니다. 에러가 나면 메시지를 그대로 공유해 주세요.

```
mixsmith/
├─ backend/     Spring Boot 3 · JPA · MySQL · JWT   (포트 8080)
├─ frontend/    React 18 · Vite                      (포트 5173)
└─ artifact/    화면 미리보기용 목업 (mixsmith.html, 서버 없이 브라우저에서 열림)
```

## 빠른 시작 (클론부터 실행까지)

### 0. 준비물

| 필요한 것 | 버전 | 확인 명령 |
| --- | --- | --- |
| JDK | 17 이상 | `java -version` |
| MySQL | 8.x (실행 중이어야 함) | `mysql --version` |
| Node.js | 18 이상 | `node -v` |
| Git | 아무 버전 | `git --version` |

공공데이터포털 인증키와 식품안전나라 인증키가 필요합니다. 키는 깃에 올리지 않으므로 레포 주인에게 따로 받으세요.

### 1. 클론

비공개 레포라서 초대를 수락한 GitHub 계정으로 로그인되어 있어야 합니다.

```powershell
git clone https://github.com/jinseo04/mixsmith.git
cd mixsmith
```

> Mac/Linux도 명령은 같습니다. 아래 PowerShell 명령은 Mac에서는 `copy` → `cp`, `notepad` → `open -e`, `.\gradlew.bat` → `./gradlew`로 바꿔서 실행하세요.

### 2. DB 만들기

MySQL에 접속해서 빈 DB를 하나 만듭니다. 테이블은 서버가 시작할 때 자동으로 만들어집니다(`ddl-auto: update`).

```sql
CREATE DATABASE mixsmith DEFAULT CHARACTER SET utf8mb4;
```

### 3. 백엔드 설정과 실행 (8080)

`.env.example`을 복사해 `.env`를 만들고 값을 채웁니다. `.env`는 `.gitignore`에 들어 있어서 커밋되지 않습니다.

```powershell
cd backend
copy .env.example .env
notepad .env
```

| 항목 | 설명 |
| --- | --- |
| `DATA_GO_KR_KEY` | 공공데이터포털 인증키. **디코딩 키**를 넣습니다. 서버가 한 번만 인코딩합니다(이중 인코딩 방지). 이 키로 **"DUR 품목정보"와 "DUR 성분정보"를 둘 다** 활용신청해야 합니다(병용금기는 성분정보를 씀) |
| `FOODSAFETY_KEY` | 식품안전나라 인증키 |
| `FOODSAFETY_SERVICE_ID` | 기본값 `I0030` 그대로 두면 됩니다 |
| `DB_USERNAME` | MySQL 사용자 (기본 `root`) |
| `DB_PASSWORD` | 본인 MySQL 비밀번호 |
| `JWT_SECRET` | 선택. 비워 두면 개발용 기본값을 씁니다 |
| `CORS_ENABLED` | 선택. `false`로 하면 CORS 에러를 재현할 수 있습니다 |

```powershell
.\gradlew.bat bootRun
```

- 처음 실행하면 관리자 계정 `admin@mixsmith.local / admin1234!`과 음식 키워드 4개(술·자몽·우유·카페인)가 자동으로 들어갑니다. 키워드 등급은 팀 합의 전 임시값입니다.
- 서버가 뜨면 `Started MixsmithApplication` 로그가 보이고 8080 포트를 씁니다.
- 판정 로직 단위 테스트는 DB 없이 실행됩니다: `.\gradlew.bat test` (Mac: `./gradlew test`)
- IntelliJ에서는 `backend` 폴더를 열면 Gradle 프로젝트로 인식됩니다.

### 4. 프론트엔드 실행 (5173)

새 터미널을 열어서 실행합니다.

```powershell
cd frontend
npm install
npm run dev
```

브라우저에서 http://localhost:5173 을 엽니다. 백엔드 주소를 바꿔야 하면 `frontend/.env.example`을 `.env`로 복사하고 `VITE_API_BASE`를 수정하세요. Vite 프록시는 쓰지 않습니다. 브라우저가 8080을 직접 호출하므로 CORS가 실제로 적용됩니다.

### 자주 막히는 곳

| 증상 | 확인할 것 |
| --- | --- |
| `Communications link failure` 등 DB 연결 오류 | MySQL이 켜져 있는지, `mixsmith` DB를 만들었는지, `.env`의 `DB_PASSWORD` |
| 화면에서 "서버 응답을 받지 못했어요" | 백엔드(8080)가 켜져 있는지, F12 콘솔의 CORS 에러 |
| 약 검색 결과가 항상 비어 있음 | `.env`의 공공 API 키가 비었거나 틀렸는지 (디코딩 키인지) |
| `gradlew.bat`이 JDK를 못 찾음 | `java -version`이 17 이상인지, `JAVA_HOME` 설정 |
| Mac에서 `./gradlew: Permission denied` | 저장소에는 실행 권한을 넣어 두었습니다. 예전에 받은 코드라면 `chmod +x gradlew` |
| 병용금기가 늘 '일부 확인 불가' | 공공데이터포털에서 **DUR 성분정보** 활용신청을 했는지 (품목정보와 별개) |
| 8080 또는 5173 포트 충돌 | 같은 포트를 쓰는 다른 프로그램 종료 |

## 같이 작업하는 방법 (Git)

```powershell
git pull                          # 작업 전에 항상 최신 코드 받기
git switch -c feature/기능이름     # 기능별 브랜치 만들기
# ... 코드 수정 ...
git add .
git commit -m "무엇을 바꿨는지"
git push -u origin feature/기능이름
```

GitHub에서 Pull Request를 만들면 **GitHub Actions(`.github/workflows/ci.yml`)가 백엔드 테스트와 프론트 빌드를 돌리고, 둘 다 통과하고 충돌이 없으면 자동으로 `main`에 합칩니다.** 실패하면 PR에 남으니 Checks를 보고 고쳐서 다시 푸시합니다. 자동 머지를 막으려면 Draft로 올리거나 `no-automerge` 라벨을 붙입니다. 규칙은 두 가지입니다.

- `.env`와 인증키·비밀번호는 절대 커밋하지 않습니다. `.env.example`에는 안내 문구만 둡니다.
- 같은 파일을 동시에 고치지 않도록 작업할 화면·패키지를 미리 나눕니다.

### Claude Code로 작업할 때

- 이 레포 폴더에서 `claude`를 실행하면 `CLAUDE.md`(작업 규칙)를 자동으로 읽습니다. 따로 설명하지 않아도 같은 규칙으로 작업합니다.
- 작업을 시작하기 전에 `git pull`을 하고, `docs/WORKLOG.md`에 누가 어느 파일을 작업 중인지 적어 서로 겹치지 않게 합니다.
- 작업이 끝나면 PR을 올리고 `docs/WORKLOG.md`에 다음 사람이 알아야 할 점을 남깁니다.

## 시연 · 테스트 순서

1. **비회원 판정**: 메인(조합 확인)의 품목 이름 칸에 `타이레놀콜드` 입력(자동 검색, 목록에서 고르면 담김) → `타이레놀정500` 담기 → '음식' 칩을 누르고 빠른 선택에서 `술` 누르기 → 조합 확인하기 → 오른쪽 미리보기의 '판정 결과 자세히 보기'
   - 기대 결과: 음식 상호작용(술, 위험, 근거 문장 표시) + 같은 성분 중복(아세트아미노펜, 주의)
   - 음식 경고는 e약은요 문장에 '술'(또는 별칭 '알코올' 등)이 있어야 나옵니다. 문장이 없는 약이면 나오지 않는 게 정상입니다.
   - 담기 · 빼기마다 화면 아래에 토스트가 뜨고, 빼기는 '되돌리기'로 복구할 수 있습니다.
2. **병용금기**: `케토라신` + `필로젠`(피록시캄) → **위험**, '중증의 위장관계 이상반응'. 성분은 한글(케토롤락, 피록시캄)로 보입니다.
   - 첫 판정만 2~3초(병용금기 성분 쌍 전체를 처음 받음), 이후는 캐시라 바로 나옵니다.
3. **검색창**: `타이`를 치면 결과 아래 '혹시 이 이름을 찾으시나요?'에 판정에 많이 쓰인 이름이 추천됩니다(판정을 한 번 이상 한 품목만). 오타로 결과가 0건이면 예전에 본 비슷한 이름을 추천합니다.
4. **회원가입 → 로그인 → 같은 판정**: 빈 칸 · 형식 오류는 칸 아래에 바로 표시됩니다. 판정 결과에 '판정 기록에 저장됨' 링크가 뜨고, 판정 기록 화면에 제품명과 판정 날짜로 나타납니다.
5. **인가(본인 확인)**: 회원 A로 판정 → 판정 기록에서 그 기록을 열어 **주소창의 번호**(`/history/12`의 12) 확인 → 회원 B로 로그인 → 주소창에 `/history/그번호` → 403 메시지
   - 화면에는 번호 대신 제품 이름과 판정 날짜가 보이고, 주소의 번호는 모든 회원이 같이 쓰는 DB 번호예요.
   - 삭제도 같은 구조예요: 기록 목록·상세의 '삭제'(확인 창) → `DELETE /api/checks/{id}`. 남의 기록 번호로 지우려 하면 403, 로그인 안 하면 401 (`CheckHistoryService.delete`, 테스트 `CheckHistoryDeleteTest`)
   - 전체 삭제는 화면마다 따로 있어요: 판정 기록 화면 '기록 전체 삭제' → `DELETE /api/checks`, 내 복용 목록 화면 '목록 비우기' → `DELETE /api/me/items`. 주소에 번호가 없고 로그인 토큰의 회원 번호로만 지워서 남의 것은 지울 수 없어요 (테스트 `CheckHistoryDeleteTest`, `UserItemDeleteAllTest`)
6. **인가(역할 확인)**: 일반 회원으로 `/admin` 접속 → '관리자만 들어올 수 있는 화면이에요.' (서버 403). 관리자로 로그인하면 키워드 추가·수정·삭제 가능(삭제는 확인 창)
7. **영양제**: `종합비타민`과 `비타민D` 제품을 담아 판정 → 영양제끼리 같은 성분 중복 (아직 화면에서 확인 못 함)
8. **CORS 재현**: `.env`에 `CORS_ENABLED=false` 추가 → 서버 재시작 → 화면에서 검색 → F12 콘솔에 CORS 에러, Network 탭에서 OPTIONS 요청 401. 스크린샷을 찍고 원래대로 돌립니다.

## 코드 구조 (백엔드)

| 패키지 | 내용 |
| --- | --- |
| `security` | `SecurityConfig`(권한 규칙·CORS), `JwtProvider`(발급·검증), `JwtAuthenticationFilter` |
| `auth`, `member` | 가입(약관·출생연도·이메일 중복 확인)·로그인(정지 회원 차단), 마이페이지(정보 수정·비밀번호 변경·동의 철회·탈퇴), 관리자 회원 관리(`MemberService`) |
| `publicapi` | 공공 API 호출(타임아웃 3초/5초, 인증키 인코딩·가리기), DUR은 `@Cacheable`, 관리자 호출 현황 집계(`ApiMetrics`, 서버 메모리에 오늘 하루치) |
| `product` | 품목·성분 엔티티, 검색 결과를 DB에 저장해 재사용, 인기 이름 순위(`PopularNameRanker`) |
| `check` | `CheckEngine`(판정 규칙만, 순수 자바), `CheckService`(데이터 모으기·기록 저장), 성분명 정규화(`IngredientNormalizer`), 한글 성분 사전(`IngredientKoDictionary` + `resources/ingredient-ko.tsv`), 기록 이름(`HistoryNames`) |
| `useritem`, `keyword` | 내 복용 목록, 음식 키워드 사전 |

## 코드 구조 (프론트엔드)

| 위치 | 내용 |
| --- | --- |
| `src/pages` | 화면 10개 (아래 '화면 주소' 표) |
| `src/components` | `SearchAutocomplete`(메인 자동완성), `ProductSearch`(내 목록의 품목 추가 검색), `ResultView`(판정 결과), `SignalLight`(신호등), `Field`(입력 칸 상태·인라인 오류), `Toast`(알림) |
| `src/basket.jsx` | 조합에 담은 품목(비회원도 쓰므로 브라우저에 저장). 메인·품목 검색 화면이 같이 씀 |
| `src/labels.js` | 서버 영문 값 → 화면 한글(위험/주의/안전, 약/영양제/음식), 날짜 표시 |
| `src/api.js`, `src/auth.jsx` | axios(토큰 자동 첨부), 로그인 상태 |

## 화면 주소 (와이어프레임 기준)

| 주소 | 화면 | 권한 | 쓰는 API |
| --- | --- | --- | --- |
| `/` | 메인 · 조합 바로 확인 (자동완성, 즉시 결과 미리보기) | 누구나 | `GET /products/search`, `POST /check` |
| `/search` | 품목 검색 (이름·성분 검색, 페이지, 상세) | 누구나 | `GET /products/search`, `/products/{type}/{id}`, `/products/{type}/{id}/taboo` |
| `/result` | 판정 결과 (`?items=`로 링크 공유) | 누구나 | `POST /check` |
| `/login`, `/signup` | 로그인(로그인 유지), 회원 가입(약관 동의·중복 확인) | 누구나 | `POST /auth/login`, `/auth/signup`, `GET /auth/check-email` |
| `/my` | 내 복용 목록 (용량·복용 시간 수정, 자동 점검, 목록 비우기) | 회원 | `/me/items`(GET·POST·PATCH·DELETE, 전체 비우기 DELETE), `POST /me/items/check`, `GET /checks` |
| `/mypage` | 마이페이지 (정보 수정, 비밀번호 변경, 동의 철회, 탈퇴) | 회원 | `/members/me`(GET·PATCH), `PUT /members/me/password`, `GET /members/me/summary`, `DELETE /members/me/health-data`, `POST /members/me/withdraw` |
| `/history`, `/history/:id` | 판정 기록 (보기·개별 삭제·전체 삭제) | 회원 | `GET·DELETE /checks`, `GET·DELETE /checks/{id}` |
| `/admin` | API 호출 현황 · 음식 키워드 사전 · 회원 관리 | 관리자 | `GET /admin/stats`, `/admin/food-keywords`, `/admin/members` |

**범위에서 뺀 기능 (2026-12-01 팀 합의)**: 복용 알림(`@Scheduled`)·날짜별 복용 기록 화면(와이어프레임 07)과 영양제 1일 섭취 상한 합산 판정은 넣지 않아요. 영양제끼리는 같은 성분이 겹치는지만 알려 줘요. 함량(mg) 데이터가 없어서 '함량' 칸은 "정보 없음"으로 보이고, 카페인 합계 판정도 하지 않아요.

## 발표 질문 대비로 코드에 주석을 달아 둔 곳

- 왜 `@ManyToMany`가 아니라 중간 엔티티인가 → `ProductIngredient`
- N+1 문제와 fetch join → `ProductRepository.findWithIngredients`, `UserItemRepository`
- 인가 2단계(역할 + 본인 확인) → `SecurityConfig`, `CheckHistoryService.detail`, `UserItemService.delete`
- JWT 구조와 한계(로그아웃 = 프론트에서 토큰 삭제) → `JwtProvider`, `frontend/src/auth.jsx`
- 공공 API 일부 실패 시 200 + warnings → `CheckService`
- `noRollbackFor`를 단 이유(UnexpectedRollbackException) → `ProductService.ensure`
- `@Cacheable`이 같은 클래스 안에서 안 먹는 이유 → `DurClient`
- 병용금기를 제품 기준이 아니라 성분 기준 API로 받는 이유(제품 기준은 같은 성분이 제품 수만큼 반복돼 한 약에 1,000줄이 넘음, 성분 기준은 전체 약 1,800쌍) → `DurClient.tabooAll`, `CheckEngine.durTaboo`
- 약 성분을 한글로 보여 주는 방법(허가정보는 영문만 줌 → 식약처 주성분 상세 4만여 제품으로 영문→한글 사전을 미리 만듦, 비교는 계속 영문) → `IngredientKoDictionary`, `KoreanNamePairing`, 생성기 `src/test/.../tools/IngredientKoDictionaryBuilder`
- '수술'에서 '술'을 찾는 오탐 방지 → `KeywordMatcher`
- '일부 확인 불가'를 '안전'으로 보여 주지 않는 규칙(판정 기록 목록 포함) → `ResultView`, `CheckHistory.complete`, `frontend/src/labels.js`의 `levelOf`
- 판정하지 않는 조합(약 ↔ 영양제, 영양제 ↔ 음식, 음식 ↔ 음식)을 '안전'으로 오해하지 않게 하는 안내 → `CheckEngine.notCompared`, 응답의 `notCompared`, `labels.js`의 `answerOf`, `ResultView` (테스트 `NotComparedTest`)
- 로그인 실패 시 이메일·비밀번호 중 무엇이 틀렸는지 알려 주지 않는 이유(계정 존재 여부 노출 방지) → `AuthService.login`, `LoginPage`
- 검색창 디바운스(글자마다 공공 API를 부르지 않음)와 늦게 온 응답 무시 → `ProductSearch`의 `AUTO_SEARCH_DELAY`, `lastRequest`
- 인기 이름 추천: 판정 횟수 칸 + Spring Data 메서드 이름 쿼리, 괄호 속 성분명은 비교에서 제외 → `ProductRepository`, `PopularNameRanker`
- 판정 기록 번호(id)를 화면에 쓰지 않는 이유(모든 회원이 같이 쓰는 번호) → `HistoryDetailPage`, `CheckHistoryService`
- 토스트를 라이브러리 없이 Context로 만든 방법 → `frontend/src/components/Toast.jsx`
- 음식 키워드를 외래키로 연결하지 않은 이유(판정 때 음식 이름으로 대조) → `CheckEngine.foodInteraction`

## 실행해 보고 확인한 것 (2026-11-30, Mac)

- 허가정보 목록 기능은 `item_seq` 조건을 **무시**합니다. 그래도 검색으로 담은 약은 DB에서 꺼내므로 판정은 동작합니다(코드도 결과에서 같은 번호만 골라냄).
- 식품영양성분 DB(`FoodNtrCpntDbInfo03`) 이름 검색은 동작합니다. 다만 '술'을 검색하면 '요술반지'처럼 가공식품이 섞여 나와서, 음식 판정은 **빠른 선택 칩**이 주 경로입니다.
- DUR 병용금기(성분정보), 같은 성분 중복, 약 ↔ 음식(술) 판정, 회원 · 내 목록 · 판정 기록 · 관리자 화면

## 아직 검증하지 않은 것

- 식품안전나라 `PRDLST_REPORT_NO` 조건 검색과 영양제끼리 판정(시연 7번)
- Windows에서 실행
- 좁은 화면(노트북 반쪽, 휴대폰)에서 두 칸 배치
- 공공 API가 실제로 실패할 때 '일부 확인 불가' 표시 (DB 값을 바꿔 화면만 확인함)
