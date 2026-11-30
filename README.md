# 믹스미스

약·영양제·음식을 담으면 함께 먹어도 되는지 판정해 주는 웹 서비스입니다. 백엔드(Spring Boot, 8080)와 프론트엔드(React + Vite, 5173)로 나뉘어 있고, ERD · REST API 명세의 결정 사항(테이블 7개, API 17개, JWT, CORS, 공공 API 6종)을 구현했습니다.

> 판정 로직(`CheckEngine`, 정규화, 성분 사전, 키워드 매칭)은 단위 테스트로 확인했지만, Spring 전체 실행과 공공 API 연동은 실행 환경마다 확인이 필요합니다. 에러가 나면 메시지를 그대로 공유해 주세요.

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
- 판정 로직 단위 테스트는 DB 없이 실행됩니다: `.\gradlew.bat test`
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

GitHub에서 Pull Request를 만들어 확인한 뒤 `main`에 합칩니다. 규칙은 두 가지입니다.

- `.env`와 인증키·비밀번호는 절대 커밋하지 않습니다. `.env.example`에는 안내 문구만 둡니다.
- 같은 파일을 동시에 고치지 않도록 작업할 화면·패키지를 미리 나눕니다.

### Claude Code로 작업할 때

- 이 레포 폴더에서 `claude`를 실행하면 `CLAUDE.md`(작업 규칙)를 자동으로 읽습니다. 따로 설명하지 않아도 같은 규칙으로 작업합니다.
- 작업을 시작하기 전에 `git pull`을 하고, `docs/WORKLOG.md`에 누가 어느 파일을 작업 중인지 적어 서로 겹치지 않게 합니다.
- 작업이 끝나면 PR을 올리고 `docs/WORKLOG.md`에 다음 사람이 알아야 할 점을 남깁니다.

## 시연 · 테스트 순서

1. **비회원 판정**: 약 탭에서 `타이레놀콜드` 검색 → 담기, `타이레놀정500` 검색 → 담기, 음식 탭 빠른 선택에서 `술` 담기 → 조합 판정하기
   - 기대 결과: 같은 성분 중복(아세트아미노펜, 주의) + 음식 상호작용(술, 위험)
   - 음식 경고는 e약은요 문장에 '술'이 있어야 나옵니다. 문장이 없는 약이면 나오지 않는 게 정상입니다.
2. **회원가입 → 로그인 → 같은 판정**: 결과에 '기록 #N에 저장됨'이 뜨고 판정 기록 화면에 나타납니다.
3. **인가(본인 확인)**: 회원 A로 판정 → 판정 기록에서 그 기록을 열어 **주소창의 번호**(`/history/12`의 12) 확인 → 회원 B로 로그인 → 주소창에 `/history/그번호` → 403 메시지
   - 화면 제목의 'N번째 판정 기록'은 내 기록 안 순번이고, 주소의 번호는 모든 회원이 같이 쓰는 DB 번호예요.
4. **인가(역할 확인)**: 일반 회원으로 `/admin` 접속 → 403. 관리자로 로그인하면 키워드 추가·수정·삭제 가능
5. **영양제**: `종합비타민`과 `비타민D` 제품을 담아 판정 → 영양제끼리 같은 성분 중복
6. **CORS 재현**: `.env`에 `CORS_ENABLED=false` 추가 → 서버 재시작 → 화면에서 검색 → F12 콘솔에 CORS 에러, Network 탭에서 OPTIONS 요청 401. 스크린샷을 찍고 원래대로 돌립니다.

## 코드 구조 (백엔드)

| 패키지 | 내용 |
| --- | --- |
| `security` | `SecurityConfig`(권한 규칙·CORS), `JwtProvider`(발급·검증), `JwtAuthenticationFilter` |
| `auth`, `member` | 가입·로그인, 내 정보 |
| `publicapi` | 공공 API 호출(타임아웃 3초/5초, 인증키 인코딩·가리기), DUR은 `@Cacheable` |
| `product` | 품목·성분 엔티티, 검색 결과를 DB에 저장해 재사용 |
| `check` | `CheckEngine`(판정 규칙만, 순수 자바), `CheckService`(데이터 모으기·기록 저장) |
| `useritem`, `keyword` | 내 복용 목록, 음식 키워드 사전 |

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

## 아직 검증하지 않은 것 (실행해 보고 확인)

- 허가정보에서 `item_seq`로 조회가 되는지 (안 돼도 검색으로 담은 약은 DB에서 꺼내므로 동작함)
- 식품영양성분 DB(`FoodNtrCpntDbInfo03`) 주소와 검색 정확도 — 주소가 다르면 `application.yml`의 `public-api.urls`만 고치면 됩니다
- 식품안전나라 `PRDLST_REPORT_NO` 조건 검색
