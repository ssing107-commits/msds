import { NextRequest, NextResponse } from 'next/server';
import {
  getChemicalById,
  updateChemical,
  deleteChemical,
} from '@/lib/server';
import { chemicalToDisplay, type ChemicalInput } from '@/lib/types';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const chemical = await getChemicalById(id);

    if (!chemical) {
      return NextResponse.json(
        { error: '화학물질을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ chemical: chemicalToDisplay(chemical) });
  } catch (error) {
    console.error('Get chemical error:', error);
    return NextResponse.json(
      { error: '조회에 실패했습니다.' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as Partial<ChemicalInput>;
    const chemical = await updateChemical(id, body);

    if (!chemical) {
      return NextResponse.json(
        { error: '화학물질을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ chemical: chemicalToDisplay(chemical) });
  } catch (error) {
    console.error('Update chemical error:', error);
    return NextResponse.json(
      { error: '수정에 실패했습니다.' },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const deleted = await deleteChemical(id);

    if (!deleted) {
      return NextResponse.json(
        { error: '화학물질을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete chemical error:', error);
    return NextResponse.json(
      { error: '삭제에 실패했습니다.' },
      { status: 500 }
    );
  }
}
