import { mergeMessages } from "@carlonicora/nextjs-jsonapi/core";
import libraryEn from "@carlonicora/nextjs-jsonapi/messages/en.json";
import knowledgeEn from "@carlonicora/nja-knowledge/messages/en.json";
import knowledgeFr from "@carlonicora/nja-knowledge/messages/fr.json";
import en from "../../messages/en.json";
import fr from "../../messages/fr.json";

// Library first, then nja-knowledge, then the app: the app overrides any package text.
export const MESSAGES = {
  en: mergeMessages(mergeMessages(libraryEn, knowledgeEn), en),
  fr: mergeMessages(mergeMessages(libraryEn, knowledgeFr), fr),
};
