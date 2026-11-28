import { Type } from "class-transformer";
import { IsArray, IsDefined, IsString, IsUUID, ValidateNested } from "class-validator";

/**
 * Single item for batch add to taxonomies relationship
 */
export class DocumentTaxonomiesAddItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch add items to taxonomies relationship
 * POST /document/:id/taxonomy
 */
export class DocumentTaxonomiesAddDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => DocumentTaxonomiesAddItemDTO)
  data: DocumentTaxonomiesAddItemDTO[];
}

/**
 * Single add to taxonomies relationship (no edge properties)
 * POST /document/:id/taxonomy/:taxonomyId
 */
export class DocumentTaxonomiesAddSingleDTO {
  // No body required - id comes from URL
}

/**
 * Single item for batch remove from taxonomies relationship
 */
export class DocumentTaxonomiesRemoveItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch remove items from taxonomies relationship
 * DELETE /document/:id/taxonomy
 */
export class DocumentTaxonomiesRemoveDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => DocumentTaxonomiesRemoveItemDTO)
  data: DocumentTaxonomiesRemoveItemDTO[];
}

/**
 * Single item for batch add to editors relationship
 */
export class DocumentEditorsAddItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch add items to editors relationship
 * POST /document/:id/user
 */
export class DocumentEditorsAddDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => DocumentEditorsAddItemDTO)
  data: DocumentEditorsAddItemDTO[];
}

/**
 * Single add to editors relationship (no edge properties)
 * POST /document/:id/user/:editorId
 */
export class DocumentEditorsAddSingleDTO {
  // No body required - id comes from URL
}

/**
 * Single item for batch remove from editors relationship
 */
export class DocumentEditorsRemoveItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch remove items from editors relationship
 * DELETE /document/:id/user
 */
export class DocumentEditorsRemoveDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => DocumentEditorsRemoveItemDTO)
  data: DocumentEditorsRemoveItemDTO[];
}
