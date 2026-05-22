import { NextRequest, NextResponse } from 'next/server';
import { listChemicals, createChemical } from '@/lib/server';
import { chemicalToDisplay, type ChemicalInput } from '@/lib/types';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || undefined;
    const signal_word = searchParams.get('signal_word') || undefined;
    const sort =
      (searchParams.get('sort') as
        | 'name_ko'
        | 'created_at'
        | 'msds_revision'
        | 'factory') || 'created_at';
    const order = (searchParams.get('order') as 'asc' | 'desc') || 'desc';

    const chemicals = await listChemicals({
      search,
      signal_word,
      sort,
      order,
    });
    return NextResponse.json({
      chemicals: chemicals.map(chemicalToDisplay),
    });
  } catch (error) {
    console.error('List chemicals error:', error);
    return NextResponse.json(
      { error: '목록 조회에 실패했습니다.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as ChemicalInput;

    if (!body.name_ko?.trim()) {
      return NextResponse.json(
        { error: '화학물질명(국문)은 필수입니다.' },
        { status: 400 }
      );
    }
    if (!body.factory?.trim()) {
      return NextResponse.json({ error: '공장은 필수입니다.' }, { status: 400 });
    }
    if (!body.usage_process?.trim()) {
      return NextResponse.json(
        { error: '사용공정은 필수입니다.' },
        { status: 400 }
      );
    }
    if (!body.usage_purpose?.trim()) {
      return NextResponse.json({ error: '용도는 필수입니다.' }, { status: 400 });
    }

    const chemical = await createChemical(body);
    return NextResponse.json({
      chemical: chemicalToDisplay(chemical),
    });
  } catch (error) {
    console.error('Create chemical error:', error);
    return NextResponse.json(
      { error: '등록에 실패했습니다.' },
      { status: 500 }
    );
  }
}
