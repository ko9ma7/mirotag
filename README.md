# 미로태그

친구에게 방 코드를 보내고 PC와 모바일 브라우저에서 함께 즐기는 2분 미로 술래잡기입니다. 별도 빌드 도구 없이 GitHub Pages에 배포되며, Supabase를 연결하면 인증·프로필 이미지·개인 기록·랭킹·실시간 친구방이 활성화됩니다.

## 지금 바로 실행

```bash
python -m http.server 4173
```

브라우저에서 `http://localhost:4173`을 여세요. 클라우드 설정이 없어도 연습 게임, 프로필, 기기 기록, 같은 브라우저의 여러 탭을 이용한 친구방을 사용할 수 있습니다.

```bash
node scripts/check.mjs
```

이 검사는 배포 파일, JavaScript 문법, HTML과 스크립트의 DOM 연결, PWA manifest를 확인합니다.

## 제공 기능

- 모바일 조이스틱, 질주, 전체 지도와 키보드 조작
- 방향·보행·질주·피격 상태가 드러나는 벡터 캐릭터와 세로·가로 화면 비율 보정
- 소형 2명부터 초대형 12명까지 선택 가능한 매 판 랜덤 미로
- 실제 참가자 수에 맞춘 AI 자동 보충과 사람 술래 우선 배정
- 시작 5초 보호 시간과 화면에 맞게 축소되는 출구 포함 전체 지도
- 도망자·추격자 역할과 프로필 이미지 표시
- 6자리 친구방 코드, 실시간 참가자와 위치 동기화
- 기기 우선 저장, 익명 인증, 선택적 이메일 연결
- 주간 최고 점수 랭킹과 플레이·탈출 기록
- 플레이 포인트 지갑, 도망자 20종·술래 20종 실전 스킬, 네온·그라데이션·무지개·반짝임 페인트 40종 상점
- PWA 설치와 오프라인 앱 셸
- GitHub Actions 자동 배포
- 안전영역, 가로모드, 키보드 포커스, 모션 감소 지원

## 클라우드 연결

1. [Supabase](https://supabase.com/)에서 새 프로젝트를 만듭니다.
2. Authentication 설정에서 Anonymous Sign-Ins를 활성화합니다.
3. SQL Editor에서 [`supabase/schema.sql`](supabase/schema.sql)을 실행합니다.
4. 로컬 확인은 [`config.js`](config.js)에 Project URL과 anon public key를 입력합니다.
5. GitHub 저장소 `Settings → Secrets and variables → Actions → Variables`에 아래 값을 추가합니다.

| 변수 | 값 |
|---|---|
| `SUPABASE_URL` | Supabase Project URL |
| `SUPABASE_ANON_KEY` | Supabase anon public key |

anon key는 브라우저에 공개되는 키이며, 데이터 보호는 [`supabase/schema.sql`](supabase/schema.sql)의 RLS 정책이 담당합니다. `service_role` 키는 절대 브라우저나 GitHub Pages에 넣지 마세요.

기존 Supabase 프로젝트를 사용 중이라면 이번 버전의 `schema.sql`을 다시 실행하세요. 포인트, 구매 품목, 역할별 장착 스킬을 여러 기기에서 이어가기 위한 컬럼이 안전하게 추가됩니다.

## GitHub Pages 배포

저장소의 `Settings → Pages → Build and deployment`에서 Source를 `GitHub Actions`로 선택합니다. 이후 `main` 브랜치에 푸시할 때 [`.github/workflows/pages.yml`](.github/workflows/pages.yml)이 정적 파일과 설정을 배포합니다.

## 구조

```text
index.html                 화면과 접근성 구조
styles.css                반응형 디자인 시스템
game.js                   프로필, 로컬 저장, 친구방, 게임 루프
game-rules.js             맵 규모와 정원·술래 배정 규칙
catalog.js                역할별 스킬 40종과 캐릭터 페인트 40종
cloud.js                  Supabase 인증·DB·Storage·Realtime 어댑터
config.js                 로컬 공개 설정
manifest.webmanifest      PWA 메타데이터
sw.js                     오프라인 앱 셸
supabase/schema.sql        테이블, RLS, 랭킹 뷰, Storage 정책
.github/workflows/pages.yml  GitHub Pages 자동 배포
docs/PRODUCT_DIRECTION.md  제품·UX·데이터 운영 원칙
```

## 기존 제작본

기존 HTML/CSS/JavaScript 프로토타입은 Git 커밋 `0ec14b9`에 그대로 보존되어 있습니다.

## 운영상 한계

GitHub Pages 자체는 DB나 안전한 쓰기 API가 없어 기록을 직접 저장할 수 없습니다. 이 프로젝트는 Supabase를 데이터 계층으로 사용해 개인 서버 관리를 없앴습니다. 현재 점수는 클라이언트에서 계산하므로 친선 게임에는 충분하지만, 상품·현금이 걸린 경쟁에는 서버 검증 로직이 추가로 필요합니다.
