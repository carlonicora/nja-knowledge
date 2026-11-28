import { RoleInCommunity } from "../../../../shared";
import { Type } from "class-transformer";
import { IsDefined, IsIn, IsNotEmpty, ValidateNested } from "class-validator";

/**
 * Body of PATCH communities-of-expertise/:communityOfExpertiseId/members/:userId/role
 *
 * The role lives on the HAS_EXPERTISE edge, so it cannot travel through the
 * standard entity DTOs — it gets its own JSON:API-shaped payload.
 */
export class CommunityMemberRoleAttributesDTO {
  @IsDefined()
  @IsNotEmpty()
  @IsIn(Object.values(RoleInCommunity))
  role: string;
}

export class CommunityMemberRoleDataDTO {
  @ValidateNested()
  @IsDefined()
  @Type(() => CommunityMemberRoleAttributesDTO)
  attributes: CommunityMemberRoleAttributesDTO;
}

export class CommunityMemberRoleDTO {
  @ValidateNested()
  @IsDefined()
  @Type(() => CommunityMemberRoleDataDTO)
  data: CommunityMemberRoleDataDTO;
}
