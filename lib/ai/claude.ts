import Anthropic from '@anthropic-ai/sdk';
import {
  MSDS_SYSTEM_PROMPT,
  buildUserMessage,
  normalizeAnalysisResult,
} from './msds-parser';
import type { MsdsAnalysisResult } from '../types';

const MODEL = 'claude-sonnet-4-20250514';
/** Route maxDuration(60s) 안에서 Claude 응답 대기 */
const CLAUDE_TIMEOUT_MS = 55_000;

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY 환경변수가 설정되지 않았습니다.');
    }
    client = new Anthropic({ apiKey, timeout: CLAUDE_TIMEOUT_MS });
  }
  return client;
}

export async function analyzeMsdsWithClaude(
  textContent: string,
  mediaBlocks: Anthropic.Messages.ContentBlockParam[] = []
): Promise<MsdsAnalysisResult> {
  const anthropic = getClient();

  const content: Anthropic.Messages.ContentBlockParam[] = [
    ...mediaBlocks,
    {
      type: 'text',
      text: buildUserMessage(textContent),
    },
  ];

  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: MSDS_SYSTEM_PROMPT,
    messages: [{ role: 'user', content }],
  });

  const textBlock = response.content.find((b) => b.type === 'text');
  if (!textBlock || textBlock.type !== 'text') {
    throw new Error('Claude 응답에서 텍스트를 찾을 수 없습니다.');
  }

  return parseAnalysisJson(textBlock.text);
}

function parseAnalysisJson(raw: string): MsdsAnalysisResult {
  let jsonStr = raw.trim();
  const fenceMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenceMatch) {
    jsonStr = fenceMatch[1].trim();
  }

  const parsed = JSON.parse(jsonStr) as Partial<MsdsAnalysisResult>;
  return normalizeAnalysisResult(parsed);
}
