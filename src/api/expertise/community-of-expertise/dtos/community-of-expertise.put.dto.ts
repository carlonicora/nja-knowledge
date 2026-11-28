import { Type } from "class-transformer";
import { Equals, IsDefined, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested, IsArray } from "class-validator";
import { ClusterDataDTO } from "../../cluster/dtos/cluster.dto";
import { CommunityOfExpertiseDataDTO } from "../../community-of-expertise/dtos/community-of-expertise.dto";
import { UserDataListDTO } from "@carlonicora/nestjs-neo4jsonapi";

import { communityOfExpertiseMeta } from "../entities/community-of-expertise.meta";

export class CommunityOfExpertiseMembersMetaDTO {
  @IsDefined()
  @IsNotEmpty()
  @IsString()
  role: string;
}

export class CommunityOfExpertiseMembersItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;

  @ValidateNested()
  @IsOptional()
  @Type(() => CommunityOfExpertiseMembersMetaDTO)
  meta?: CommunityOfExpertiseMembersMetaDTO;
}

export class CommunityOfExpertisePutAttributesDTO {
  @IsDefined()
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  image?: string;

  @IsOptional()
  @IsString()
  translation?: string;
}

export class CommunityOfExpertisePutRelationshipsDTO {
  @ValidateNested()
  @IsDefined()
  @Type(() => ClusterDataDTO)
  cluster: ClusterDataDTO;

  @ValidateNested()
  @IsOptional()
  @Type(() => CommunityOfExpertiseDataDTO)
  parent?: CommunityOfExpertiseDataDTO;

  @ValidateNested({ each: true })
  @IsArray()
  @IsOptional()
  @Type(() => CommunityOfExpertiseMembersItemDTO)
  members?: CommunityOfExpertiseMembersItemDTO[];

  @ValidateNested({ each: true })
  @IsOptional()
  @Type(() => UserDataListDTO)
  managers?: UserDataListDTO;

  @ValidateNested({ each: true })
  @IsOptional()
  @Type(() => UserDataListDTO)
  requesters?: UserDataListDTO;
}

export class CommunityOfExpertisePutDataDTO {
  @Equals(communityOfExpertiseMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => CommunityOfExpertisePutAttributesDTO)
  attributes: CommunityOfExpertisePutAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => CommunityOfExpertisePutRelationshipsDTO)
  relationships: CommunityOfExpertisePutRelationshipsDTO;
}

export class CommunityOfExpertisePutDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => CommunityOfExpertisePutDataDTO)
  data: CommunityOfExpertisePutDataDTO;
}
