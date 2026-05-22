# Vercel 404 NOT_FOUND 해결

빌드는 **Ready**인데 사이트가 404이면, **배포는 됐지만 Production 도메인이 그 배포를 가리키지 않는 경우**가 많습니다.

## 실제 확인 예시 (2026-05)

| URL | 결과 |
|-----|------|
| `msds-pi.vercel.app` | 전 경로 `NOT_FOUND` (배포 없음) |
| `msds.vercel.app/` | Express 샘플 코드 텍스트 (MSDS 앱 아님) |
| `msds.vercel.app/api/health` | `NOT_FOUND` |

→ 대시보드에 Ready가 있어도 **접속 중인 도메인 ≠ 최신 Next.js 배포**일 수 있습니다.

## 1. 프로젝트 설정 (가장 중요)

Vercel → 프로젝트 → **Settings** → **General** / **Build & Development Settings**

| 항목 | 값 |
|------|-----|
| Framework Preset | **Next.js** (Other 아님) |
| Root Directory | **비움** |
| Build Command | `npm run build` (기본값) |
| Output Directory | **비움** (`.next` 넣지 말 것) |
| Install Command | `npm install` |
| Node.js Version | **20.x** |

**Output Directory**에 `.next` 또는 `out`이 있으면 반드시 **삭제** 후 재배포하세요.

## 2. 올바른 URL로 접속

- Deployments → 최신 배포 → 상태 **Ready** → **Visit** 클릭
- 예전 프리뷰 URL·북마크는 404가 날 수 있습니다.
- Production: `https://<프로젝트명>.vercel.app`

## 3. 동작 확인

배포 후 브라우저에서:

1. `https://<도메인>/api/health` → `{"ok":true,...}` 이면 서버는 동작 중
2. `https://<도메인>/` → 대시보드

- `/api/health`도 404 → 설정(Framework / Output Directory) 문제
- `/api/health`만 되고 `/`가 404 → 알려주세요 (라우팅 이슈)

## 4. 환경 변수

Settings → Environment Variables (Production):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ANTHROPIC_API_KEY`
- `KOSHA_API_KEY`
- `NEXT_PUBLIC_BASE_URL` = `https://<프로젝트명>.vercel.app`

## 5. 그래도 안 되면

1. Vercel 프로젝트 **삭제** 후 GitHub `ssing107-commits/msds` 다시 Import
2. Import 시 Framework **Next.js** 자동 감지 확인
3. Root Directory **비움** 확인 후 Deploy
