import { Type } from "class-transformer";
import { Equals, IsDefined, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
import { CommunityOfExpertiseDataDTO } from "../../../expertise/community-of-expertise/dtos/community-of-expertise.dto";
import { TaxonomyDataListDTO } from "../../../expertise/taxonomy/dtos/taxonomy.dto";
import { UserDataListDTO } from "@carlonicora/nestjs-neo4jsonapi";

import { articleMeta } from "../entities/article.meta";

export class ArticlePutAttributesDTO {
  @IsDefined()
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsDefined()
  @IsNotEmpty()
  @IsString()
  content: string;

  @IsOptional()
  @IsString()
  abstract?: string;

  @IsOptional()
  @IsString()
  tldr?: string;

  @IsDefined()
  @IsNotEmpty()
  @IsString()
  language: string;

  @IsDefined()
  @IsNotEmpty()
  @IsString()
  status: string;

  @IsOptional()
  @IsString()
  translation?: string;

  @IsOptional()
  @IsString()
  abstractTranslation?: string;

  @IsOptional()
  @IsString()
  tldrTranslation?: string;
}

export class ArticlePutRelationshipsDTO {
  @ValidateNested()
  @IsDefined()
  @Type(() => CommunityOfExpertiseDataDTO)
  communityofexpertise: CommunityOfExpertiseDataDTO;

  @ValidateNested({ each: true })
  @IsOptional()
  @Type(() => TaxonomyDataListDTO)
  taxonomies?: TaxonomyDataListDTO;

  @ValidateNested({ each: true })
  @IsOptional()
  @Type(() => UserDataListDTO)
  editors?: UserDataListDTO;
}

export class ArticlePutDataDTO {
  @Equals(articleMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ArticlePutAttributesDTO)
  attributes: ArticlePutAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ArticlePutRelationshipsDTO)
  relationships: ArticlePutRelationshipsDTO;
}

export class ArticlePutDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ArticlePutDataDTO)
  data: ArticlePutDataDTO;
}
