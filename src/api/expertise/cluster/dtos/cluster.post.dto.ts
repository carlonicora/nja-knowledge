import { Type } from "class-transformer";
import { Equals, IsDefined, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
import { ClusterDataDTO } from "../../cluster/dtos/cluster.dto";
import { UserDataListDTO } from "@carlonicora/nestjs-neo4jsonapi";

import { clusterMeta } from "../entities/cluster.meta";

export class ClusterPostAttributesDTO {
  @IsDefined()
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  translation?: string;
}

export class ClusterPostRelationshipsDTO {
  @ValidateNested()
  @IsOptional()
  @Type(() => ClusterDataDTO)
  parent?: ClusterDataDTO;

  @ValidateNested({ each: true })
  @IsOptional()
  @Type(() => UserDataListDTO)
  members?: UserDataListDTO;

  @ValidateNested({ each: true })
  @IsOptional()
  @Type(() => UserDataListDTO)
  managers?: UserDataListDTO;

  @ValidateNested({ each: true })
  @IsOptional()
  @Type(() => UserDataListDTO)
  requesters?: UserDataListDTO;
}

export class ClusterPostDataDTO {
  @Equals(clusterMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ClusterPostAttributesDTO)
  attributes: ClusterPostAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ClusterPostRelationshipsDTO)
  relationships: ClusterPostRelationshipsDTO;
}

export class ClusterPostDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ClusterPostDataDTO)
  data: ClusterPostDataDTO;
}
