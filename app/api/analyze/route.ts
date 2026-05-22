import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { API_MAX_DURATION } from '@/lib/api-route-config';
import {
  analyzeMsdsWithClaude,
  extractTextFromPdf,
  getMediaType,
  downloadFile,
} from '@/lib/server';

export const maxDuration = API_MAX_DURATION;
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { filePath, fileUrl } = body as {
      filePath?: string;
      fileUrl?: string;
    };

    const storageUrl = fileUrl || filePath;

    if (!storageUrl) {
      return NextResponse.json(
        { error: 'filePath 또는 fileUrl이 필요합니다.' },
        { status: 400 }
      );
    }

    const buffer = await downloadFile(storageUrl);
    const urlPath = new URL(storageUrl).pathname;
    const filename = decodeURIComponent(urlPath.split('/').pop() || 'file.pdf');
    const mediaType = getMediaType(filename);

    const mediaBlocks: Anthropic.Messages.ContentBlockParam[] = [];
    let textContent = '';

    if (mediaType === 'application/pdf') {
      textContent = await extractTextFromPdf(buffer);
      const base64 = buffer.toString('base64');
      mediaBlocks.push({
        type: 'document',
        source: {
          type: 'base64',
          media_type: 'application/pdf',
          data: base64,
        },
      } as Anthropic.Messages.ContentBlockParam);
      if (!textContent.trim()) {
        textContent =
          'PDF에서 텍스트 추출이 거의 되지 않았습니다. 첨부 PDF 전체를 읽고 GHS 그림문자·H코드·P코드를 반드시 추출하세요.';
      }
    } else if (mediaType === 'image/jpeg' || mediaType === 'image/png') {
      const base64 = buffer.toString('base64');
      mediaBlocks.push({
        type: 'image',
        source: {
          type: 'base64',
          media_type: mediaType,
          data: base64,
        },
      });
      textContent = '이미지 MSDS 문서를 분석해주세요.';
    } else {
      return NextResponse.json(
        { error: '지원하지 않는 파일 형식입니다.' },
        { status: 400 }
      );
    }

    const result = await analyzeMsdsWithClaude(textContent, mediaBlocks);

    return NextResponse.json({
      success: true,
      analysis: result,
      filePath: storageUrl,
      fileUrl: storageUrl,
    });
  } catch (error) {
    console.error('Analyze error:', error);
    const message =
      error instanceof Error ? error.message : 'AI 분석에 실패했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
