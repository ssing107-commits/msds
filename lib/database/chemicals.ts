import { v4 as uuidv4 } from 'uuid';
import { createServerSupabaseClient } from '../supabase';
import type { Chemical, ChemicalInput, EmergencyResponse } from '../types';

const TABLE = 'chemicals';

function throwOnError(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

function jsonToString(value: unknown, fallback: string): string {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

function rowToChemical(row: Record<string, unknown>): Chemical {
  const created = row.created_at
    ? new Date(row.created_at as string).toISOString()
    : new Date().toISOString();
  const updated = row.updated_at
    ? new Date(row.updated_at as string).toISOString()
    : created;

  const fileUrl =
    (row.original_file_url as string | null) ||
    (row.original_file_path as string | null) ||
    null;

  return {
    id: String(row.id),
    name_ko: String(row.name_ko ?? ''),
    name_en: (row.name_en as string | null) ?? null,
    cas_number: (row.cas_number as string | null) ?? null,
    manufacturer: (row.manufacturer as string | null) ?? null,
    factory: (row.factory as string | null) ?? null,
    usage_process: (row.usage_process as string | null) ?? null,
    usage_purpose: (row.usage_purpose as string | null) ?? null,
    supplier: (row.supplier as string | null) ?? null,
    signal_word: (row.signal_word as string | null) ?? null,
    kosha_chem_id: (row.kosha_chem_id as string | null) ?? null,
    h_codes: jsonToString(row.h_codes, '[]'),
    p_codes: jsonToString(row.p_codes, '[]'),
    ghs_pictograms: jsonToString(row.ghs_pictograms, '[]'),
    physical_properties: jsonToString(row.physical_properties, '{}'),
    emergency_response: jsonToString(row.emergency_response, '{}'),
    domestic_regulations: jsonToString(row.domestic_regulations, '{}'),
    composition: jsonToString(row.composition, '[]'),
    msds_date: (row.msds_date as string | null) ?? null,
    msds_revision: (row.msds_revision as string | null) ?? null,
    original_file_path: fileUrl,
    created_at: created,
    updated_at: updated,
  };
}

function inputToDbRow(
  input: ChemicalInput | Partial<ChemicalInput>,
  existing?: Chemical
) {
  const fileRef =
    input.original_file_path !== undefined
      ? input.original_file_path
      : existing?.original_file_path ?? null;

  const pickArray = (
    key: 'h_codes' | 'p_codes' | 'ghs_pictograms',
    fallback: string
  ) => {
    if (key in input && input[key] !== undefined) {
      return input[key];
    }
    if (existing) {
      return JSON.parse(existing[key] || fallback);
    }
    return JSON.parse(fallback);
  };

  const pickObject = (key: 'physical_properties', fallback: string) => {
    if (key in input && input[key] !== undefined) {
      return input[key];
    }
    if (existing) {
      return JSON.parse(existing[key] || fallback);
    }
    return JSON.parse(fallback);
  };

  let emergency_response: EmergencyResponse | Record<string, unknown> = {};
  if (input.emergency_response !== undefined) {
    if (
      typeof input.emergency_response === 'object' &&
      input.emergency_response !== null
    ) {
      emergency_response = input.emergency_response;
    } else if (
      typeof input.emergency_response === 'string' &&
      input.emergency_response.startsWith('{')
    ) {
      emergency_response = JSON.parse(input.emergency_response);
    } else {
      emergency_response = { general: input.emergency_response };
    }
  } else if (existing?.emergency_response) {
    try {
      emergency_response = JSON.parse(existing.emergency_response);
    } catch {
      emergency_response = { general: existing.emergency_response };
    }
  }

  return {
    name_ko: input.name_ko ?? existing?.name_ko ?? '',
    name_en:
      input.name_en !== undefined ? input.name_en : existing?.name_en ?? null,
    cas_number:
      input.cas_number !== undefined
        ? input.cas_number
        : existing?.cas_number ?? null,
    manufacturer:
      input.manufacturer !== undefined
        ? input.manufacturer
        : existing?.manufacturer ?? null,
    factory:
      input.factory !== undefined ? input.factory : existing?.factory ?? null,
    usage_process:
      input.usage_process !== undefined
        ? input.usage_process
        : existing?.usage_process ?? null,
    usage_purpose:
      input.usage_purpose !== undefined
        ? input.usage_purpose
        : existing?.usage_purpose ?? null,
    supplier:
      input.supplier !== undefined ? input.supplier : existing?.supplier ?? null,
    signal_word:
      input.signal_word !== undefined
        ? input.signal_word
        : existing?.signal_word ?? null,
    kosha_chem_id:
      input.kosha_chem_id !== undefined
        ? input.kosha_chem_id
        : existing?.kosha_chem_id ?? null,
    h_codes: pickArray('h_codes', '[]'),
    p_codes: pickArray('p_codes', '[]'),
    ghs_pictograms: pickArray('ghs_pictograms', '[]'),
    physical_properties: pickObject('physical_properties', '{}'),
    emergency_response,
    domestic_regulations:
      input.domestic_regulations !== undefined
        ? input.domestic_regulations
        : existing
          ? JSON.parse(existing.domestic_regulations || '{}')
          : {},
    composition:
      input.composition !== undefined
        ? input.composition
        : existing
          ? JSON.parse(existing.composition || '[]')
          : [],
    msds_date:
      input.msds_date !== undefined ? input.msds_date : existing?.msds_date ?? null,
    msds_revision:
      input.msds_revision !== undefined
        ? input.msds_revision
        : existing?.msds_revision ?? null,
    original_file_path: fileRef,
    original_file_url: fileRef,
  };
}

export async function getAllChemicals(): Promise<Chemical[]> {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .order('created_at', { ascending: false });

  throwOnError(error);
  return (data ?? []).map((row) => rowToChemical(row));
}

export async function searchChemicals(query: string): Promise<Chemical[]> {
  const q = query.trim();
  if (!q) return getAllChemicals();

  const supabase = createServerSupabaseClient();
  const pattern = `%${q}%`;
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .or(
      `name_ko.ilike.${pattern},name_en.ilike.${pattern},manufacturer.ilike.${pattern},factory.ilike.${pattern},usage_process.ilike.${pattern},usage_purpose.ilike.${pattern}`
    )
    .order('created_at', { ascending: false });

  throwOnError(error);
  return (data ?? []).map((row) => rowToChemical(row));
}

export async function listChemicals(params?: {
  search?: string;
  signal_word?: string;
  sort?: 'name_ko' | 'created_at' | 'msds_revision' | 'factory';
  order?: 'asc' | 'desc';
}): Promise<Chemical[]> {
  let chemicals = params?.search
    ? await searchChemicals(params.search)
    : await getAllChemicals();

  if (params?.signal_word) {
    chemicals = chemicals.filter((c) => c.signal_word === params.signal_word);
  }

  const sortCol = params?.sort || 'created_at';
  const order = params?.order === 'asc' ? 1 : -1;

  chemicals.sort((a, b) => {
    const aVal = (a[sortCol as keyof Chemical] as string) || '';
    const bVal = (b[sortCol as keyof Chemical] as string) || '';
    if (aVal < bVal) return -1 * order;
    if (aVal > bVal) return 1 * order;
    return 0;
  });

  return chemicals;
}

export async function getChemicalById(id: string): Promise<Chemical | null> {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from(TABLE)
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null;
    throw new Error(error.message);
  }

  return data ? rowToChemical(data) : null;
}

export async function createChemical(input: ChemicalInput): Promise<Chemical> {
  const supabase = createServerSupabaseClient();
  const id = uuidv4();
  const row = {
    id,
    ...inputToDbRow(input),
  };

  const { data, error } = await supabase
    .from(TABLE)
    .insert(row)
    .select()
    .single();

  throwOnError(error);
  return rowToChemical(data!);
}

export async function updateChemical(
  id: string,
  input: Partial<ChemicalInput>
): Promise<Chemical | null> {
  const existing = await getChemicalById(id);
  if (!existing) return null;

  const supabase = createServerSupabaseClient();
  const row = {
    ...inputToDbRow(input, existing),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from(TABLE)
    .update(row)
    .eq('id', id)
    .select()
    .single();

  throwOnError(error);
  return data ? rowToChemical(data) : null;
}

export async function deleteChemical(id: string): Promise<boolean> {
  const existing = await getChemicalById(id);
  if (!existing) return false;

  const supabase = createServerSupabaseClient();
  const { error } = await supabase.from(TABLE).delete().eq('id', id);

  throwOnError(error);
  return true;
}
