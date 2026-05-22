import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { createServerSupabaseClient } from '../supabase';

const BUCKET = 'msds-files';

/** Storage 경로용 안전한 파일명 생성 (한글/특수문자 제거) */
function buildSafeStorageFilename(originalFilename: string): string {
  const base = path.basename(originalFilename);
  const parts = base.split('.');
  const rawExt =
    parts.length > 1 ? parts.pop()?.toLowerCase() ?? 'pdf' : 'pdf';
  const ext = rawExt.replace(/[^a-z0-9]/g, '') || 'pdf';
  return `${Date.now()}.${ext}`;
}

export function parseStoragePathFromUrl(fileUrl: string): string | null {
  try {
    const url = new URL(fileUrl);
    const markers = [
      `/object/public/${BUCKET}/`,
      `/object/sign/${BUCKET}/`,
    ];
    for (const marker of markers) {
      const idx = url.pathname.indexOf(marker);
      if (idx >= 0) {
        const raw = url.pathname.slice(idx + marker.length);
        return decodeURIComponent(raw.split('?')[0]);
      }
    }
  } catch {
    return null;
  }
  return null;
}

export async function uploadFile(
  buffer: Buffer,
  filename: string,
  mimeType: string
): Promise<string> {
  const folderId = uuidv4();
  const safeFilename = buildSafeStorageFilename(filename);
  const storagePath = `${folderId}/${safeFilename}`;

  const supabase = createServerSupabaseClient();
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, buffer, {
      contentType: mimeType,
      upsert: false,
    });

  if (uploadError) throw new Error(uploadError.message);

  return getFileUrl(storagePath);
}

export function getFileUrl(storagePath: string): string {
  const supabase = createServerSupabaseClient();
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(storagePath);
  return data.publicUrl;
}

export async function deleteFile(fileUrl: string): Promise<void> {
  const storagePath = parseStoragePathFromUrl(fileUrl);
  if (!storagePath) return;

  const supabase = createServerSupabaseClient();
  const { error } = await supabase.storage.from(BUCKET).remove([storagePath]);
  if (error) throw new Error(error.message);
}

export async function downloadFile(fileUrl: string): Promise<Buffer> {
  const response = await fetch(fileUrl);
  if (!response.ok) {
    throw new Error('파일 다운로드에 실패했습니다.');
  }
  return Buffer.from(await response.arrayBuffer());
}
