import { NextRequest, NextResponse } from 'next/server';
import { API_MAX_DURATION } from '@/lib/api-route-config';
import { uploadFile, getMediaType } from '@/lib/server';

export const maxDuration = API_MAX_DURATION;
export const dynamic = 'force-dynamic';

const MAX_SIZE = 20 * 1024 * 1024; // 20MB

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        { error: '파일이 필요합니다.' },
        { status: 400 }
      );
    }

    const originalName =
      file instanceof File ? file.name : 'upload.bin';
    const mediaType = getMediaType(originalName);

    if (!mediaType) {
      return NextResponse.json(
        { error: 'PDF, JPG, PNG 파일만 업로드 가능합니다.' },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    if (buffer.length > MAX_SIZE) {
      return NextResponse.json(
        { error: '파일 크기는 20MB 이하여야 합니다.' },
        { status: 400 }
      );
    }

    const fileUrl = await uploadFile(buffer, originalName, mediaType);

    return NextResponse.json({
      success: true,
      filePath: fileUrl,
      fileUrl,
      originalName,
      mediaType,
      size: buffer.length,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: '파일 업로드에 실패했습니다.' },
      { status: 500 }
    );
  }
}
