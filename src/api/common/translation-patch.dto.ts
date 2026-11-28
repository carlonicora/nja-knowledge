import { ContentLanguage } from "../../shared";
import { Type } from "class-transformer";
import { IsDefined, IsIn, IsObject, ValidateNested } from "class-validator";

/**
 * Attributes of a single-language translation patch.
 *
 * `fields` carries only the fields the caller is translating, e.g.
 * `{ name?: string; description?: string (BlockNote JSON); content?: string; abstract?: string; tldr?: string }`.
 */
export class TranslationPatchAttributesDTO {
  @IsDefined()
  @IsIn(Object.values(ContentLanguage))
  language: string;

  @IsDefined()
  @IsObject()
  fields: Record<string, unknown>;
}

export class TranslationPatchDataDTO {
  @ValidateNested()
  @IsDefined()
  @Type(() => TranslationPatchAttributesDTO)
  attributes: TranslationPatchAttributesDTO;
}

export class TranslationPatchDTO {
  @ValidateNested()
  @IsDefined()
  @Type(() => TranslationPatchDataDTO)
  data: TranslationPatchDataDTO;
}
