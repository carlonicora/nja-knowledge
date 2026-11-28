import { Type } from "class-transformer";
import { Equals, IsNotEmpty, IsUUID, ValidateNested } from "class-validator";
import { communityOfExpertiseMeta } from "../entities/community-of-expertise.meta";

export class CommunityOfExpertiseDTO {
  @Equals(communityOfExpertiseMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;
}

export class CommunityOfExpertiseDataDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => CommunityOfExpertiseDTO)
  data: CommunityOfExpertiseDTO;
}

export class CommunityOfExpertiseDataListDTO {
  @ValidateNested({ each: true })
  @IsNotEmpty()
  @Type(() => CommunityOfExpertiseDTO)
  data: CommunityOfExpertiseDTO[];
}
