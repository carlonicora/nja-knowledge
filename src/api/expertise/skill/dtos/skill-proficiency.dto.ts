import { SkillLevel } from "../../../../shared";
import { Type } from "class-transformer";
import { IsDefined, IsIn, ValidateNested } from "class-validator";

/**
 * Body of `PATCH skills/:skillId/users/:userId/proficiency`.
 * Same attributes shape as the community member role DTO.
 */
export class SkillProficiencyAttributesDTO {
  @IsDefined()
  @IsIn(Object.values(SkillLevel))
  proficiency: string;
}

export class SkillProficiencyDataDTO {
  @ValidateNested()
  @IsDefined()
  @Type(() => SkillProficiencyAttributesDTO)
  attributes: SkillProficiencyAttributesDTO;
}

export class SkillProficiencyDTO {
  @ValidateNested()
  @IsDefined()
  @Type(() => SkillProficiencyDataDTO)
  data: SkillProficiencyDataDTO;
}
