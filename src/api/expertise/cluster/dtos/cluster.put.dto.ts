import { Type } from "class-transformer";
import { Equals, IsDefined, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
import { ClusterDataDTO } from "../../cluster/dtos/cluster.dto";
import { UserDataListDTO } from "@carlonicora/nestjs-neo4jsonapi";

import { clusterMeta } from "../entities/cluster.meta";

export class ClusterPutAttributesDTO {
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

export class ClusterPutRelationshipsDTO {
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

export class ClusterPutDataDTO {
  @Equals(clusterMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ClusterPutAttributesDTO)
  attributes: ClusterPutAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ClusterPutRelationshipsDTO)
  relationships: ClusterPutRelationshipsDTO;
}

export class ClusterPutDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ClusterPutDataDTO)
  data: ClusterPutDataDTO;
}
