export const ContentLanguage = { ar: "ar", en: "en", es: "es", fr: "fr", pt: "pt", ru: "ru" } as const;
export type ContentLanguage = (typeof ContentLanguage)[keyof typeof ContentLanguage];
