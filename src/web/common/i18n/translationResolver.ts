export type TranslationMap = Record<string, Record<string, unknown>>; // { lang: { field: value } }
export type ScalarTranslationMap = Record<string, string>; // { lang: value }
export type BlockNoteTranslationMap = Record<string, any>; // { lang: blocks[] } — parsed by the model

export function resolveField<T>(params: {
  original: T;
  translation: TranslationMap | undefined;
  field: string;
  language: string | undefined;
}): T {
  const v = params.language ? params.translation?.[params.language]?.[params.field] : undefined;
  return v === undefined || v === null || v === "" ? params.original : (v as T);
}

export function resolveScalar(params: {
  original: string | undefined;
  translation: ScalarTranslationMap | undefined;
  language: string | undefined;
}): string | undefined {
  const v = params.language ? params.translation?.[params.language] : undefined;
  return v ? v : params.original;
}
