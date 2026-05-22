import { NextRequest, NextResponse } from 'next/server';
import { API_MAX_DURATION } from '@/lib/api-route-config';
import { getChemDetail, debugGetRawSections } from '@/lib/ai/kosha-api';

export const maxDuration = API_MAX_DURATION;
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const chemId = searchParams.get('chemId')?.trim() ?? '';

    if (!chemId) {
      return NextResponse.json(
        { error: 'chemId가 필요합니다.' },
        { status: 400 }
      );
    }

    const debug = searchParams.get('debug') === '1';
    if (debug) {
      const raw = await debugGetRawSections(chemId);
      console.log('=== KOSHA RAW d01 ===', JSON.stringify(raw.d01, null, 2));
      console.log('=== KOSHA RAW d02 ===', JSON.stringify(raw.d02, null, 2));
      console.log('=== KOSHA RAW d09 ===', JSON.stringify(raw.d09, null, 2));
      console.log('=== KOSHA RAW d16 ===', JSON.stringify(raw.d16, null, 2));
    }

    const analysis = await getChemDetail(chemId);
    return NextResponse.json({ analysis });
  } catch (error) {
    console.error('KOSHA detail error:', error);
    const message =
      error instanceof Error ? error.message : '공단 DB 상세 조회에 실패했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
