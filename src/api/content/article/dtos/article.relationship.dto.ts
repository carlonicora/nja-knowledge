import { Type } from "class-transformer";
import { IsArray, IsDefined, IsString, IsUUID, ValidateNested } from "class-validator";

/**
 * Single item for batch add to taxonomies relationship
 */
export class ArticleTaxonomiesAddItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch add items to taxonomies relationship
 * POST /article/:id/taxonomy
 */
export class ArticleTaxonomiesAddDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => ArticleTaxonomiesAddItemDTO)
  data: ArticleTaxonomiesAddItemDTO[];
}

/**
 * Single add to taxonomies relationship (no edge properties)
 * POST /article/:id/taxonomy/:taxonomyId
 */
export class ArticleTaxonomiesAddSingleDTO {
  // No body required - id comes from URL
}

/**
 * Single item for batch remove from taxonomies relationship
 */
export class ArticleTaxonomiesRemoveItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch remove items from taxonomies relationship
 * DELETE /article/:id/taxonomy
 */
export class ArticleTaxonomiesRemoveDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => ArticleTaxonomiesRemoveItemDTO)
  data: ArticleTaxonomiesRemoveItemDTO[];
}

/**
 * Single item for batch add to editors relationship
 */
export class ArticleEditorsAddItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch add items to editors relationship
 * POST /article/:id/user
 */
export class ArticleEditorsAddDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => ArticleEditorsAddItemDTO)
  data: ArticleEditorsAddItemDTO[];
}

/**
 * Single add to editors relationship (no edge properties)
 * POST /article/:id/user/:editorId
 */
export class ArticleEditorsAddSingleDTO {
  // No body required - id comes from URL
}

/**
 * Single item for batch remove from editors relationship
 */
export class ArticleEditorsRemoveItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch remove items from editors relationship
 * DELETE /article/:id/user
 */
export class ArticleEditorsRemoveDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => ArticleEditorsRemoveItemDTO)
  data: ArticleEditorsRemoveItemDTO[];
}
