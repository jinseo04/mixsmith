# 믹스미스 테스트 서버 · 화면

ERD · REST API 명세 문서의 결정 사항(테이블 7개, API 17개, JWT, CORS, 공공 API 6종)을 그대로 구현한 첫 버전입니다.

> 이 코드는 패키지를 내려받을 수 없는 환경에서 작성했습니다. 판정 로직(`CheckEngine`, 정규화, 성분 사전, 키워드 매칭)은 단위 테스트 10개를 실제로 돌려 통과를 확인했습니다. Spring 전체 빌드와 React 실행은 **처음 돌리는 곳이 여러분 컴퓨터**입니다. 에러가 나면 메시지를 그대로 붙여 주세요.

## 1. 준비

| 필요한 것 | 버전 |
| --- | --- |
| JDK | 17 이상 |
| MySQL | 8.x (실행 중이어야 함) |
| Node.js | 18 이상 |

MySQL에 DB를 만듭니다. 테이블은 서버가 시작할 때 자동으로 만들어집니다(`ddl-auto: update`).

```sql
CREATE DATABASE mixsmith DEFAULT CHARACTER SET utf8mb4;
```

## 2. 백엔드 (8080)

```bash
cd backend
cp .env.example .env      # 인증키와 DB 비밀번호 입력 (검증 스크립트의 .env를 복사해도 됨)
./gradlew bootRun         # Windows: gradlew.bat bootRun
./gradlew test            # 판정 로직 단위 테스트 (DB 없이 실행됨)
```

- 공공데이터포털 키는 **디코딩 키**를 넣습니다. 서버가 한 번만 인코딩합니다(이중 인코딩 방지).
- 처음 실행하면 관리자 계정 `admin@mixsmith.local / admin1234!`과 음식 키워드 4개(술·자몽·우유·카페인)가 자동으로 들어갑니다. 키워드 등급은 팀 합의 전 임시값입니다.
- IntelliJ에서는 `backend` 폴더를 열면 Gradle 프로젝트로 인식됩니다.

## 3. 프론트엔드 (5173)

```bash
cd frontend
npm install
npm run dev               # http://localhost:5173
```

Vite 프록시는 쓰지 않습니다. 브라우저가 8080을 직접 호출하므로 CORS가 실제로 적용됩니다.

## 4. 시연 · 테스트 순서

1. **비회원 판정**: 약 탭에서 `타이레놀콜드` 검색 → 담기, `타이레놀정500` 검색 → 담기, 음식 탭 빠른 선택에서 `술` 담기 → 조합 판정하기
   - 기대 결과: 같은 성분 중복(아세트아미노펜, 주의) + 음식 상호작용(술, 위험)
   - 음식 경고는 e약은요 문장에 '술'이 있어야 나옵니다. 문장이 없는 약이면 나오지 않는 게 정상입니다.
2. **회원가입 → 로그인 → 같은 판정**: 결과에 '기록 #N에 저장됨'이 뜨고 판정 기록 화면에 나타납니다.
3. **인가(본인 확인)**: 회원 A로 판정해서 기록 번호를 확인 → 회원 B로 로그인 → 주소창에 `/history/그번호` → 403 메시지
4. **인가(역할 확인)**: 일반 회원으로 `/admin` 접속 → 403. 관리자로 로그인하면 키워드 추가·수정·삭제 가능
5. **영양제**: `종합비타민`과 `비타민D` 제품을 담아 판정 → 영양제끼리 같은 성분 중복
6. **CORS 재현**: `.env`에 `CORS_ENABLED=false` 추가 → 서버 재시작 → 화면에서 검색 → F12 콘솔에 CORS 에러, Network 탭에서 OPTIONS 요청 401. 스크린샷을 찍고 원래대로 돌립니다.

## 5. 코드 구조 (백엔드)

| 패키지 | 내용 |
| --- | --- |
| `security` | `SecurityConfig`(권한 규칙·CORS), `JwtProvider`(발급·검증), `JwtAuthenticationFilter` |
| `auth`, `member` | 가입·로그인, 내 정보 |
| `publicapi` | 공공 API 호출(타임아웃 3초/5초, 인증키 인코딩·가리기), DUR은 `@Cacheable` |
| `product` | 품목·성분 엔티티, 검색 결과를 DB에 저장해 재사용 |
| `check` | `CheckEngine`(판정 규칙만, 순수 자바), `CheckService`(데이터 모으기·기록 저장) |
| `useritem`, `keyword` | 내 복용 목록, 음식 키워드 사전 |

## 6. 발표 질문 대비로 코드에 주석을 달아 둔 곳

- 왜 `@ManyToMany`가 아니라 중간 엔티티인가 → `ProductIngredient`
- N+1 문제와 fetch join → `ProductRepository.findWithIngredients`, `UserItemRepository`
- 인가 2단계(역할 + 본인 확인) → `SecurityConfig`, `CheckHistoryService.detail`, `UserItemService.delete`
- JWT 구조와 한계(로그아웃 = 프론트에서 토큰 삭제) → `JwtProvider`, `frontend/src/auth.jsx`
- 공공 API 일부 실패 시 200 + warnings → `CheckService`
- `noRollbackFor`를 단 이유(UnexpectedRollbackException) → `ProductService.ensure`
- `@Cacheable`이 같은 클래스 안에서 안 먹는 이유 → `DurClient`
- '수술'에서 '술'을 찾는 오탐 방지 → `KeywordMatcher`

## 7. 아직 검증하지 않은 것 (실행해 보고 확인)

- 허가정보에서 `item_seq`로 조회가 되는지 (안 돼도 검색으로 담은 약은 DB에서 꺼내므로 동작함)
- DUR을 제품명으로 검색했을 때 우리 약(ITEM_SEQ)이 결과에 들어오는지 — 안 들어오면 병용금기를 놓칩니다
- 식품영양성분 DB(`FoodNtrCpntDbInfo03`) 주소와 검색 정확도 — 주소가 다르면 `application.yml`의 `public-api.urls`만 고치면 됩니다
- 식품안전나라 `PRDLST_REPORT_NO` 조건 검색
