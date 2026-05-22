import { NextRequest, NextResponse } from 'next/server';
import { API_MAX_DURATION } from '@/lib/api-route-config';
import { getChemDetail } from '@/lib/ai/kosha-api';
import { getChemicalById, updateChemical } from '@/lib/server';
import { chemicalToDisplay } from '@/lib/types';

export const maxDuration = API_MAX_DURATION;
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const existing = await getChemicalById(id);
    if (!existing) {
      return NextResponse.json(
        { error: '화학물질을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      chemId?: string;
    };
    const chemId = (body.chemId || existing.kosha_chem_id || '').trim();
    if (!chemId) {
      return NextResponse.json(
        { error: '공단 chemId가 없습니다. 업로드 시 공단 DB에서 다시 등록하거나 chemId를 지정하세요.' },
        { status: 400 }
      );
    }

    const analysis = await getChemDetail(chemId);
    const updated = await updateChemical(id, {
      ...analysis,
      name_ko: analysis.name_ko || existing.name_ko,
      kosha_chem_id: chemId,
    });

    if (!updated) {
      return NextResponse.json(
        { error: '동기화에 실패했습니다.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ chemical: chemicalToDisplay(updated) });
  } catch (error) {
    console.error('KOSHA sync error:', error);
    const message =
      error instanceof Error ? error.message : '공단 DB 동기화에 실패했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
