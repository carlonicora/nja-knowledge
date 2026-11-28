/**
 * Stored translations are JSON strings on the node (Neo4j cannot store nested
 * maps as properties): `translation` holds `{ lang: { field: value } }`, while
 * `abstractTranslation` and `tldrTranslation` hold `{ lang: value }`.
 */
export interface StoredTranslations {
  translation?: string;
  abstractTranslation?: string;
  tldrTranslation?: string;
}

/** Merge one language's fields into the stored JSON maps. `abstract`/`tldr` go to their own maps; everything else to `translation`. */
export function mergeTranslations(
  current: StoredTranslations,
  language: string,
  fields: Record<string, unknown>,
): { translation: string; abstractTranslation: string; tldrTranslation: string } {
  const parse = (s?: string) => (s ? (JSON.parse(s) as Record<string, any>) : {});
  const translation = parse(current.translation);
  const abstractT = parse(current.abstractTranslation);
  const tldrT = parse(current.tldrTranslation);
  const { abstract, tldr, ...rest } = fields;
  translation[language] = { ...(translation[language] ?? {}), ...rest };
  if (abstract !== undefined) abstractT[language] = abstract;
  if (tldr !== undefined) tldrT[language] = tldr;
  return {
    translation: JSON.stringify(translation),
    abstractTranslation: JSON.stringify(abstractT),
    tldrTranslation: JSON.stringify(tldrT),
  };
}

/**
 * A JSON:API PUT replaces every attribute, and the framework nulls any
 * descriptor field the body omits. The editors never send the translation
 * maps (they are edited only through `PATCH .../translations`), so carry the
 * stored maps over whenever the body leaves them undefined.
 */
export function preserveTranslations<T extends Record<string, unknown>>(
  attributes: T | undefined,
  current: StoredTranslations | undefined | null,
): T {
  const next: Record<string, unknown> = { ...(attributes ?? {}) };
  for (const key of ["translation", "abstractTranslation", "tldrTranslation"] as const) {
    if (next[key] === undefined && current?.[key] !== undefined && current?.[key] !== null) next[key] = current[key];
  }
  return next as T;
}
