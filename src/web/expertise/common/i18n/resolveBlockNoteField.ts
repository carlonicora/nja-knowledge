import { resolveField, TranslationMap } from "../../../common/i18n/translationResolver";

/**
 * Resolves a rich-text field through the stored translations. The model has
 * already parsed translated BlockNote values to blocks, so this is a plain
 * lookup: a translated blocks array wins, anything else falls back to the
 * original blocks.
 */
export function resolveBlockNoteField(params: {
  original: any;
  translation: TranslationMap | undefined;
  field: string;
  language: string | undefined;
}): any {
  const value = resolveField(params);
  return Array.isArray(value) && value.length > 0 ? value : params.original;
}
