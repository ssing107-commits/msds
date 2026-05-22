# 프로젝트 구조

```
msds-manager/
├── app/
│   ├── (dashboard)/              # 관리 화면
│   ├── msds/view/[uuid]/         # QR 공개 조회
│   └── api/                      # REST API (Supabase 서버 호출)
├── components/
│   ├── forms/ ghs/ layout/ msds/ qr/
├── lib/
│   ├── types.ts
│   ├── server.ts                 # 서버 전용 export
│   ├── supabase.ts               # Browser + Server 클라이언트
│   ├── database/chemicals.ts     # Supabase PostgreSQL
│   ├── storage/supabase-storage.ts
│   └── ai/
├── scripts/init-supabase.sql
└── vercel.json
```

## 데이터 저장

| 항목 | 저장소 |
|------|--------|
| 화학물질 | Supabase `chemicals` 테이블 |
| 원본 MSDS | Supabase Storage `msds-files` 버킷 (Public) |
| `original_file_path` | Storage 공개 URL (types 호환) |
| `original_file_url` | DB 컬럼 (동일 URL 저장) |

## import 규칙

```ts
// 클라이언트
import { chemicalToDisplay } from '@/lib/types';

// API Route (서버)
import { listChemicals, uploadFile } from '@/lib/server';
```
