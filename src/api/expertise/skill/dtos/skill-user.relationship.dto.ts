import { SkillLevel } from "../../../../shared";
import { Type } from "class-transformer";
import { IsDefined, IsIn, IsOptional, ValidateNested } from "class-validator";

/**
 * Edge properties of the HAS_SKILL relationship.
 *
 * This replaces the generated `SkillUsersMetaDTO` in `skill.relationship.dto.ts`
 * for the single-add route: `proficiency` is a closed vocabulary (`SkillLevel`),
 * not a free string.
 */
export class SkillUsersMetaDTO {
  @IsDefined()
  @IsIn(Object.values(SkillLevel))
  proficiency: string;
}

/** Data for single add to the users relationship (the id comes from the URL). */
export class SkillUsersAddSingleDataDTO {
  @ValidateNested()
  @IsOptional()
  @Type(() => SkillUsersMetaDTO)
  meta?: SkillUsersMetaDTO;
}

/**
 * Single add to the users relationship with its edge properties.
 * POST skills/:skillId/users/:userId
 */
export class SkillUsersAddSingleDTO {
  @ValidateNested()
  @IsOptional()
  @Type(() => SkillUsersAddSingleDataDTO)
  data?: SkillUsersAddSingleDataDTO;
}
