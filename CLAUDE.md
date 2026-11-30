# 믹스미스 (Claude Code 작업 지침)

이 파일은 Claude Code가 세션을 시작할 때 자동으로 읽습니다. 사람과 Claude 모두 같은 규칙으로 작업하기 위한 문서입니다. 규칙이 바뀌면 이 파일을 고쳐서 커밋하세요.

## 프로젝트 개요

약·영양제·음식을 담으면 함께 먹어도 되는지 판정해 주는 웹 서비스입니다. 대학 백엔드 과제이고 팀원 2명이 각자 Claude Code로 작업합니다. 처음 실행하는 방법은 `README.md`를 보세요.

| 폴더 | 내용 |
| --- | --- |
| `backend/` | Spring Boot 3.5 · Java 17 · JPA · MySQL · JWT (8080) |
| `frontend/` | React 18 · Vite · react-router-dom · axios (5173) |
| `artifact/mixsmith.html` | 화면 미리보기용 목업. 실제 코드와 자동으로 연동되지 않음 |

## 자주 쓰는 명령 (Windows PowerShell)

```powershell
cd backend;  .\gradlew.bat bootRun      # 서버 실행 (MySQL 필요)
cd backend;  .\gradlew.bat test         # 판정 로직 단위 테스트 (DB 없이 실행)
cd frontend; npm install; npm run dev   # 화면 실행
cd frontend; npm run build              # 프론트 빌드 확인
```

코드를 고친 뒤에는 백엔드는 `gradlew.bat test`, 프론트는 `npm run build`가 통과하는지 확인하고 커밋합니다.

## 구조 메모

- 백엔드 패키지: `security`(권한·CORS·JWT), `auth`·`member`, `publicapi`(공공 API 6종 호출), `product`, `check`(`CheckEngine`은 판정 규칙만 있는 순수 자바), `useritem`, `keyword`.
- 프론트: `src/pages`(화면), `src/components`(검색·결과), `src/api.js`(axios, 토큰 자동 첨부), `src/auth.jsx`.
- 인가는 두 단계입니다. 역할 확인은 `SecurityConfig`, 본인 확인은 서비스 계층에서 합니다. 화면 쪽 로그인 체크는 사용성용일 뿐입니다.
- 판정 규칙을 바꿀 때는 `CheckEngine`과 그 테스트(`src/test/.../check`)를 같이 고칩니다.

## 절대 하지 말 것

- `.env`, API 키, DB 비밀번호, 토큰을 커밋하거나 코드·문서·채팅에 그대로 적지 않습니다. 키 자리에는 `.env.example`처럼 안내 문구만 둡니다.
- `main`에 직접 푸시하지 않습니다. 브랜치를 만들어 PR로 합칩니다.
- `git push --force`, `git reset --hard`처럼 다른 사람의 작업을 지울 수 있는 명령은 사용자가 명시적으로 시키기 전에는 쓰지 않습니다.
- 요청받지 않은 대규모 리팩터링, 폴더 이동, 의존성 교체를 하지 않습니다.

## 협업 규칙 (Claude Code 둘이 같이 작업할 때)

1. **작업 시작 전에 `git pull`.** 그리고 `docs/WORKLOG.md`를 읽어서 상대가 무엇을 하고 있는지 확인합니다.
2. **기능마다 브랜치.** 이름은 `feature/기능이름` 또는 `fix/내용`. 한 브랜치에서는 한 가지 일만 합니다.
3. **파일 겹침 피하기.** 작업을 시작할 때 `docs/WORKLOG.md`의 "진행 중"에 어떤 화면·패키지를 건드릴지 적고 푸시합니다. 상대가 같은 파일을 쓰고 있으면 사용자에게 알리고 순서를 정합니다.
4. **작게 자주 커밋.** 커밋 메시지는 한국어로 "무엇을 왜 바꿨는지"를 한 줄로 씁니다.
5. **PR은 자동으로 합쳐집니다.** PR을 올리면 GitHub Actions(`.github/workflows/ci.yml`)가 백엔드 테스트와 프론트 빌드를 돌리고, 둘 다 통과하고 충돌이 없으면 알아서 `main`에 머지하고 브랜치를 지웁니다. 실패하거나 충돌이 나면 머지되지 않으니, PR의 Checks를 보고 고쳐서 다시 푸시합니다. 자동 머지를 막으려면 Draft로 올리거나 `no-automerge` 라벨을 붙입니다. 머지된 뒤에는 `git switch main && git pull`로 받습니다.
6. **작업을 끝내면** PR을 만들고, `docs/WORKLOG.md`의 "진행 중"을 "완료"로 옮깁니다. 다음에 이어받을 사람이 알아야 할 점(미완성 부분, 실행해 보지 못한 것)도 적습니다.
7. **합치기 전에 충돌 확인.** `git pull origin main`을 브랜치에 받아서 충돌을 해결한 뒤 PR을 올립니다.
8. 모르는 것을 추측으로 채우지 않습니다. 실행해 보지 못한 것은 "확인 못 함"이라고 PR과 WORKLOG에 적습니다.

## 코드 스타일

- 주석과 커밋 메시지는 한국어, 식별자는 영어.
- 기존 코드의 이름 규칙과 구조를 따릅니다. 새 라이브러리는 사용자에게 먼저 묻습니다.
- 판정 결과는 `complete=false`이고 문제가 없으면 "안전"이 아니라 "일부 확인 불가"로 보여줍니다. 이 규칙을 깨지 않습니다.
