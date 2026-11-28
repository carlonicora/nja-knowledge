import { Type } from "class-transformer";
import { Equals, IsNotEmpty, IsUUID, ValidateNested } from "class-validator";
import { clusterMeta } from "../entities/cluster.meta";

export class ClusterDTO {
  @Equals(clusterMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;
}

export class ClusterDataDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ClusterDTO)
  data: ClusterDTO;
}

export class ClusterDataListDTO {
  @ValidateNested({ each: true })
  @IsNotEmpty()
  @Type(() => ClusterDTO)
  data: ClusterDTO[];
}
