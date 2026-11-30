# 보이스 플래너 (Voice Planner)

말하면 AI가 할 일·마감·과목을 정리하고, 수업 시간표·구글 캘린더·Gmail·노션·학교 LMS 과제를 한 화면에 모아 주는 대학생 플래너예요.

- 배포 주소: https://voiceplanner26.duckdns.org (AWS EC2 Ubuntu + nginx + pm2, HTTPS)
- 스택: Node.js 20 · Express 5 · EJS 7 · mysql2 · MySQL 8 · 순수 CSS·바닐라 JS
- AI: Claude(할 일 정리·음성 비서·브리핑·메일 요약) · OpenAI(강의 녹음 받아쓰기·브리핑 음성) · 브라우저 Web Speech API(한국어 STT/TTS)
- DB: 테이블 11개 ([schema.sql](schema.sql), [ERD](docs/ERD.md))

## 시연 영상 (2분)
[![보이스 플래너 시연 영상 보기](docs/demo/demo-poster.jpg)](https://github.com/gimseungjin60/voice-planner/raw/main/docs/demo/demo.mp4)

그림을 누르면 영상이 열려요 ([demo.mp4](docs/demo/demo.mp4), 1분 59초, 소리 있음). 말로 메모 → AI가 할 일 정리 → 음성 비서 → 받은 편지함 순서로 보여 줘요.

## DB 구조 (ERD)
![보이스 플래너 ERD](docs/demo/erd.png)

MySQL 8, 테이블 11개. `users`가 중심이고 9개 테이블이 `user_id`로 회원을 참조해서 모든 쿼리가 본인 데이터만 읽어요. 컬럼까지 글로 보려면 [docs/ERD.md](docs/ERD.md), 원본은 [schema.sql](schema.sql).

## 주요 기능
| 기능 | 설명 |
|---|---|
| 음성 메모 → 할 일 | 말하면 실시간 자막, AI가 요약하고 할 일·마감·과목 후보를 뽑아 줘요. 이미 있는 할 일과 겹치면 새로 넣지 않고 마감 변경으로 처리해요 |
| 강의 녹음 요약 | 긴 녹음을 10분 단위로 받아써서 요약 노트로 만들어요 |
| 음성 비서 | "내일 3시에 조 회의 잡아줘"처럼 말하면 할 일·일정을 추가·조회·완료해요 (Claude tool use). 시간표와 겹치면 다른 시간을 제안해요 |
| 대시보드 | 입력창 하나로 비서·음성 메모, 숫자 4칸, AI 추천 "오늘 이것부터", 수업·일정·마감 통합 타임라인, 이번 주 시간표 |
| 할 일 · 시간표 | 보드(할 일·진행 중·완료)와 월간 달력, 주간 시간표, 인하공전 학사일정(공휴일·종강) 반영 |
| 받은 편지함 | Gmail 과제 메일을 AI가 읽고 할 일 후보로 만들어요. [할 일로] / [무시] |
| 외부 연동 | 구글 캘린더·Gmail(OAuth), 노션 양방향 동기화, 학교 LMS(Canvas) 과제 가져오기 |
| 브리핑 · 리포트 | 오늘 수업·일정·마감을 음성으로 읽어 주는 브리핑, 주간 리포트 |
| 일정 공유 | 로그인 없이 볼 수 있는 친구용 주간 보드 링크 (공개 범위 3단계) |
| 처음 안내 | 처음 들어온 사람에게 화면을 한 곳씩 밝혀 가며 설명하는 온보딩 투어 (나머지는 흐리게, [확인]으로 다음 설명) |
| 관리자 | 회원 목록·통계 (role = admin) |

## 개발 방식: AI 바이브 코딩 하네스
Claude Code가 규칙·명세·검사를 지키며 코드를 쓰도록 아래 하네스를 직접 설계해서 개발했어요.

### 하네스 구성
| 구분 | 파일 | 역할 |
|---|---|---|
| 규칙 | `CLAUDE.md` | 스택·폴더구조·코드규칙·금지사항 (교수님 todosapp 구조 기반) |
| 명세 | `@Dev.md` | 기능·API·화면·AI 기능 명세 |
| DB | `schema.sql`, `docs/ERD.md` | 11개 테이블 + 샘플 데이터, Mermaid ERD |
| MCP | `.mcp.json` | Context7(최신 문서), MySQL(읽기 전용 DB 조회), Playwright(화면 테스트·스크린샷) |
| Hooks | `.claude/hooks/` | guard(위험 명령·.env·DB 쓰기 차단), format(Prettier), verify(완료 전 npm run check), session-start(DB·환경 상태 보고) |
| Skills | `.claude/skills/` | crud-route, erd-export, ec2-deploy |
| 플러그인 | `.claude/settings.json` | Superpowers(기획→계획→TDD→리뷰), anthropics/skills(document·example skills: pdf, frontend-design, mcp-builder 등) |

## 로컬에서 실행
```bash
npm install
cp .env.example .env        # DB 비밀번호, ANTHROPIC_API_KEY 입력
npm run db:init             # 테이블 11개 + 샘플 계정 student@vp.com / test1234
claude                      # 폴더 신뢰 → MCP 서버·플러그인 설치 승인
```
MySQL MCP는 `.env`가 아니라 셸 환경변수(DB_USER, DB_PASSWORD)를 읽습니다. `claude` 실행 전에 export 하거나 Windows는 `set`으로 지정하세요.

### 명령어
- `npm run dev` 개발 서버 / `npm start` 운영
- `npm run check` 문법 검사 + 스모크 테스트 (Stop 훅이 자동 실행)
- `npm run erd` 실제 DB → docs/ERD.md 갱신
- `npm run seed:demo -- <이메일>` 시연용 예시 데이터를 그 계정에 넣기 (실제 학기처럼 만든 가짜 데이터. `--remove`를 붙이면 넣은 것만 지움)
