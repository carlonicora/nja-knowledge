import { Type } from "class-transformer";
import { Equals, IsDefined, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
import { TaxonomyDataDTO } from "../../taxonomy/dtos/taxonomy.dto";
import { CommunityOfExpertiseDataDTO } from "../../community-of-expertise/dtos/community-of-expertise.dto";

import { taxonomyMeta } from "../entities/taxonomy.meta";

export class TaxonomyPutAttributesDTO {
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

export class TaxonomyPutRelationshipsDTO {
  @ValidateNested()
  @IsOptional()
  @Type(() => TaxonomyDataDTO)
  parent?: TaxonomyDataDTO;

  @ValidateNested()
  @IsDefined()
  @Type(() => CommunityOfExpertiseDataDTO)
  communityofexpertise: CommunityOfExpertiseDataDTO;
}

export class TaxonomyPutDataDTO {
  @Equals(taxonomyMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => TaxonomyPutAttributesDTO)
  attributes: TaxonomyPutAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => TaxonomyPutRelationshipsDTO)
  relationships: TaxonomyPutRelationshipsDTO;
}

export class TaxonomyPutDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => TaxonomyPutDataDTO)
  data: TaxonomyPutDataDTO;
}
