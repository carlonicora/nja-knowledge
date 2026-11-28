import { Type } from "class-transformer";
import { IsArray, IsDefined, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";

/**
 * Single item for batch add to taxonomies relationship
 */
export class SkillTaxonomiesAddItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch add items to taxonomies relationship
 * POST /skill/:id/taxonomy
 */
export class SkillTaxonomiesAddDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => SkillTaxonomiesAddItemDTO)
  data: SkillTaxonomiesAddItemDTO[];
}

/**
 * Single add to taxonomies relationship (no edge properties)
 * POST /skill/:id/taxonomy/:taxonomyId
 */
export class SkillTaxonomiesAddSingleDTO {
  // No body required - id comes from URL
}

/**
 * Single item for batch remove from taxonomies relationship
 */
export class SkillTaxonomiesRemoveItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch remove items from taxonomies relationship
 * DELETE /skill/:id/taxonomy
 */
export class SkillTaxonomiesRemoveDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => SkillTaxonomiesRemoveItemDTO)
  data: SkillTaxonomiesRemoveItemDTO[];
}

/**
 * Edge property metadata for users relationship.
 *
 * NOTE: the single-add route (`POST skills/:skillId/users/:userId`) uses the
 * dedicated `skill-user.relationship.dto.ts` instead, which constrains
 * `proficiency` to the `SkillLevel` vocabulary. This generated free-string
 * version is kept for the batch routes.
 */
export class SkillUsersMetaDTO {
  @IsDefined()
  @IsNotEmpty()
  @IsString()
  proficiency: string;
}

/**
 * Single item for batch add to users relationship
 */
export class SkillUsersAddItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;

  @ValidateNested()
  @IsOptional()
  @Type(() => SkillUsersMetaDTO)
  meta?: SkillUsersMetaDTO;
}

/**
 * Batch add items to users relationship
 * POST /skill/:id/user
 */
export class SkillUsersAddDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => SkillUsersAddItemDTO)
  data: SkillUsersAddItemDTO[];
}

/**
 * Data for single add to users relationship (id from URL)
 */
export class SkillUsersAddSingleDataDTO {
  @ValidateNested()
  @IsOptional()
  @Type(() => SkillUsersMetaDTO)
  meta?: SkillUsersMetaDTO;
}

/**
 * Single add to users relationship with optional edge properties
 * POST /skill/:id/user/:userId
 */
export class SkillUsersAddSingleDTO {
  @ValidateNested()
  @IsOptional()
  @Type(() => SkillUsersAddSingleDataDTO)
  data?: SkillUsersAddSingleDataDTO;
}

/**
 * Single item for batch remove from users relationship
 */
export class SkillUsersRemoveItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch remove items from users relationship
 * DELETE /skill/:id/user
 */
export class SkillUsersRemoveDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => SkillUsersRemoveItemDTO)
  data: SkillUsersRemoveItemDTO[];
}
