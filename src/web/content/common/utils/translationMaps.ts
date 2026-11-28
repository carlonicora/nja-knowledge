import {
  BlockNoteTranslationMap,
  ScalarTranslationMap,
  TranslationMap,
} from "../../../common/i18n/translationResolver";
import {
  parseBlockNoteTranslationAttribute,
  parseObjectAttribute,
  parseTranslationAttribute,
  stringifyBlockNoteTranslationAttribute,
  stringifyTranslationAttribute,
} from "../../../common/data/jsonAttribute";

/**
 * The diagram declares `translation`, `abstractTranslation` and `tldrTranslation` as JSON, but
 * Neo4j cannot store nested maps as properties, so they travel the wire as JSON strings (plan
 * Global Constraints). The model parses on the way in and stringifies on the way out — the same
 * contract BlockNote fields use (`references/frontend/06-blocknote.md` § "Model"). BlockNote
 * values nested inside the maps are parsed here too, so nothing downstream converts.
 */
export function parseTranslationMap(raw: unknown): TranslationMap | undefined {
  return parseTranslationAttribute(raw);
}

export function parseBlockNoteTranslationMap(raw: unknown): BlockNoteTranslationMap | undefined {
  return parseBlockNoteTranslationAttribute(raw);
}

export function parseScalarTranslationMap(raw: unknown): ScalarTranslationMap | undefined {
  return parseObjectAttribute<ScalarTranslationMap>(raw);
}

export function stringifyTranslationMap(value: unknown): string | undefined {
  return stringifyTranslationAttribute(value);
}

export function stringifyBlockNoteTranslationMap(value: unknown): string | undefined {
  return stringifyBlockNoteTranslationAttribute(value);
}

export function stringifyScalarTranslationMap(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value === "string") return value;
  return JSON.stringify(value);
}

/**
 * Picks the reader's translated abstract (already a blocks array — the model parsed it) and
 * falls back to the original blocks when the language has no entry.
 */
export function resolveBlockNoteTranslation(params: {
  original: any;
  translation: BlockNoteTranslationMap | undefined;
  language: string | undefined;
}): any {
  const value = params.language ? params.translation?.[params.language] : undefined;
  return Array.isArray(value) && value.length > 0 ? value : params.original;
}
