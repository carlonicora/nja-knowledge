import { Type } from "class-transformer";
import { Equals, IsDefined, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
import { TaxonomyDataDTO } from "../../taxonomy/dtos/taxonomy.dto";
import { CommunityOfExpertiseDataDTO } from "../../community-of-expertise/dtos/community-of-expertise.dto";

import { taxonomyMeta } from "../entities/taxonomy.meta";

export class TaxonomyPostAttributesDTO {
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

export class TaxonomyPostRelationshipsDTO {
  @ValidateNested()
  @IsOptional()
  @Type(() => TaxonomyDataDTO)
  parent?: TaxonomyDataDTO;

  @ValidateNested()
  @IsDefined()
  @Type(() => CommunityOfExpertiseDataDTO)
  communityofexpertise: CommunityOfExpertiseDataDTO;
}

export class TaxonomyPostDataDTO {
  @Equals(taxonomyMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => TaxonomyPostAttributesDTO)
  attributes: TaxonomyPostAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => TaxonomyPostRelationshipsDTO)
  relationships: TaxonomyPostRelationshipsDTO;
}

export class TaxonomyPostDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => TaxonomyPostDataDTO)
  data: TaxonomyPostDataDTO;
}
