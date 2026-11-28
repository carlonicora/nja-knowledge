import { Type } from "class-transformer";
import { IsArray, IsDefined, IsString, IsUUID, ValidateNested } from "class-validator";

/**
 * Single item for batch add to taxonomies relationship
 */
export class DiscussionTaxonomiesAddItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch add items to taxonomies relationship
 * POST /discussion/:id/taxonomy
 */
export class DiscussionTaxonomiesAddDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => DiscussionTaxonomiesAddItemDTO)
  data: DiscussionTaxonomiesAddItemDTO[];
}

/**
 * Single add to taxonomies relationship (no edge properties)
 * POST /discussion/:id/taxonomy/:taxonomyId
 */
export class DiscussionTaxonomiesAddSingleDTO {
  // No body required - id comes from URL
}

/**
 * Single item for batch remove from taxonomies relationship
 */
export class DiscussionTaxonomiesRemoveItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch remove items from taxonomies relationship
 * DELETE /discussion/:id/taxonomy
 */
export class DiscussionTaxonomiesRemoveDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => DiscussionTaxonomiesRemoveItemDTO)
  data: DiscussionTaxonomiesRemoveItemDTO[];
}
