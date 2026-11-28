/**
 * Defensive readers for the attributes Neo4j stores as JSON STRINGS.
 *
 * Neo4j cannot hold a nested map in a property, so every BlockNote body
 * (`description`, `content`, `abstract`) and every translation map travels the
 * wire as a string and is parsed in `rehydrate` (plan Global Constraints, C9).
 * The generated models did that with a bare `JSON.parse`, which turns any value
 * that is NOT JSON into a thrown `SyntaxError` inside `rehydrate` — i.e. inside
 * `translateResponse`, on the server, where it takes the whole page down with a
 * 500 and no way for the page to recover.
 *
 * That is not hypothetical: the AI pipeline writes a MARKDOWN summary into
 * `abstract` (`{Document,Article,Discussion}Repository.updateAbstract`, fed by
 * `SummariserService.summarise`), so as soon as a document had been processed
 * its detail page — and every list that included it — crashed with
 * `Unexpected token '#', "## E2E Clu"... is not valid JSON`.
 *
 * A model must never make a stored value fatal. These helpers keep the parsed
 * value when the string really is JSON, and degrade gracefully when it is not.
 */

/** A BlockNote body: parsed when it is JSON, wrapped as one paragraph when it is plain text. */
export function parseBlockNoteAttribute(raw: unknown): any {
  if (raw === undefined || raw === null || raw === "") return undefined;
  if (typeof raw !== "string") return raw;

  try {
    return JSON.parse(raw);
  } catch {
    // Plain text (a Markdown summary, most often). Rendering it as a single
    // paragraph keeps it visible instead of discarding it.
    return [{ type: "paragraph", content: [{ type: "text", text: raw, styles: {} }] }];
  }
}

/** A JSON object attribute (the translation maps). `undefined` when the string is not an object. */
export function parseObjectAttribute<T>(raw: unknown): T | undefined {
  if (raw === undefined || raw === null || raw === "") return undefined;
  if (typeof raw === "object") return raw as T;
  if (typeof raw !== "string") return undefined;

  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as T) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Translation maps.
 *
 * Wire shape (what the API stores and returns):
 *   translation         = JSON string of { lang: { name?: string, description?: <BlockNote JSON string>, content?: <BlockNote JSON string>, ... } }
 *   abstractTranslation = JSON string of { lang: <BlockNote JSON string> }
 *   tldrTranslation     = JSON string of { lang: string }
 *
 * In-memory shape (what components see): the same maps with every BlockNote
 * value already parsed to a blocks array. The model is the only place that
 * converts (`references/frontend/06-blocknote.md` § "Model"); components,
 * the Translations tab and the display resolvers pass blocks through untouched.
 */
export const BLOCK_NOTE_TRANSLATION_FIELDS = ["description", "content", "abstract"] as const;

function isBlockNoteField(field: string): boolean {
  return (BLOCK_NOTE_TRANSLATION_FIELDS as readonly string[]).includes(field);
}

/** `translation` attribute → { lang: { field: value } } with BlockNote fields parsed to blocks. */
export function parseTranslationAttribute(raw: unknown): Record<string, Record<string, unknown>> | undefined {
  const map = parseObjectAttribute<Record<string, Record<string, unknown>>>(raw);
  if (!map) return undefined;

  const parsed: Record<string, Record<string, unknown>> = {};
  for (const [language, fields] of Object.entries(map)) {
    if (!fields || typeof fields !== "object") continue;
    parsed[language] = { ...fields };
    for (const field of Object.keys(fields)) {
      if (isBlockNoteField(field)) parsed[language][field] = parseBlockNoteAttribute(fields[field]);
    }
  }
  return parsed;
}

/** `abstractTranslation` attribute → { lang: blocks }. */
export function parseBlockNoteTranslationAttribute(raw: unknown): Record<string, any> | undefined {
  const map = parseObjectAttribute<Record<string, unknown>>(raw);
  if (!map) return undefined;

  const parsed: Record<string, any> = {};
  for (const [language, value] of Object.entries(map)) parsed[language] = parseBlockNoteAttribute(value);
  return parsed;
}

/** One language's edited fields → the wire bag for `PATCH …/translations` (blocks stringified). */
export function serialiseTranslationFields(fields: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [field, value] of Object.entries(fields)) {
    out[field] =
      isBlockNoteField(field) && value !== undefined && typeof value !== "string" ? JSON.stringify(value) : value;
  }
  return out;
}

/** In-memory `translation` map → wire string (inner blocks stringified, then the map). */
export function stringifyTranslationAttribute(map: unknown): string | undefined {
  if (map === undefined || map === null) return undefined;
  if (typeof map === "string") return map;

  const out: Record<string, Record<string, unknown>> = {};
  for (const [language, fields] of Object.entries(map as Record<string, Record<string, unknown>>)) {
    out[language] = fields && typeof fields === "object" ? serialiseTranslationFields(fields) : fields;
  }
  return JSON.stringify(out);
}

/** In-memory `abstractTranslation` map → wire string. */
export function stringifyBlockNoteTranslationAttribute(map: unknown): string | undefined {
  if (map === undefined || map === null) return undefined;
  if (typeof map === "string") return map;

  const out: Record<string, unknown> = {};
  for (const [language, value] of Object.entries(map as Record<string, unknown>)) {
    out[language] = value !== undefined && typeof value !== "string" ? JSON.stringify(value) : value;
  }
  return JSON.stringify(out);
}
