import { NextRequest, NextResponse } from 'next/server';
import { searchChemicals } from '@/lib/ai/kosha-api';

export const maxDuration = 30;
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q')?.trim() ?? '';
    const type = (searchParams.get('type') as 'name' | 'cas' | 'en') || 'name';

    if (!q) {
      return NextResponse.json(
        { error: '검색어(q)가 필요합니다.' },
        { status: 400 }
      );
    }

    const validTypes = ['name', 'cas', 'en'] as const;
    const searchType = validTypes.includes(type) ? type : 'name';

    const results = await searchChemicals(q, searchType);
    return NextResponse.json({ results });
  } catch (error) {
    console.error('KOSHA search error:', error);
    const message =
      error instanceof Error ? error.message : '공단 DB 검색에 실패했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
