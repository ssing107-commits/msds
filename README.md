# MSDS Manager

물질안전보건자료(MSDS) 통합 관리 — Supabase + Vercel 배포.

## 시작하기

### 1. 의존성 설치

```bash
npm install
```

### 2. Supabase 설정

1. [Supabase](https://supabase.com) 프로젝트 생성
2. SQL Editor에서 `scripts/init-supabase.sql` 실행
3. Storage에서 **`msds-files`** 버킷 생성 (Public)
4. Settings → API에서 URL, anon key, service_role key 확인

### 3. 환경변수

`.env.local.example` → `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ANTHROPIC_API_KEY=
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

### 4. 실행

```bash
npm run dev
```

## Vercel 배포

GitHub 저장소 루트에 `package.json`이 있으므로 **Root Directory는 비워 두세요** (`.`).  
`msds-manager`로 설정하면 **404 NOT_FOUND**가 납니다.

| 설정 | 값 |
|------|-----|
| Framework Preset | Next.js |
| Root Directory | *(비움)* |
| Build Command | `npm run build` |
| Output Directory | *(비움)* |
| Install Command | `npm install` |

환경변수 (Vercel 프로젝트 설정):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (NEXT_PUBLIC 금지)
- `ANTHROPIC_API_KEY`
- `KOSHA_API_KEY`
- `NEXT_PUBLIC_BASE_URL` (배포 도메인, QR용)

**타임아웃:** AI 분석·공단 API 동기화는 함수 실행 시간 **최대 60초**가 필요합니다.  
Vercel **Hobby** 플랜은 Serverless Function이 **10초**로 제한되어 `/api/analyze`, `/api/kosha/detail` 등이 끊길 수 있습니다. 운영 배포 시 **Pro** 이상을 권장합니다.

로컬에서 공단 API가 병렬 호출 시 끊기면 `.env.local`에 `KOSHA_SEQUENTIAL=1`을 넣으세요 (Vercel에는 설정하지 않음).

## 기술 스택

- Next.js 14, Supabase (PostgreSQL + Storage)
- Anthropic Claude API

상세 구조: [docs/STRUCTURE.md](docs/STRUCTURE.md)
