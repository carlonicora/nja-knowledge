import { ContentLanguage, ContentStatus } from "../../../../shared";
import { Type } from "class-transformer";
import { Equals, IsDefined, IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
import { CommunityOfExpertiseDataDTO } from "../../../expertise/community-of-expertise/dtos/community-of-expertise.dto";
import { TaxonomyDataListDTO } from "../../../expertise/taxonomy/dtos/taxonomy.dto";
import { UserDataListDTO } from "@carlonicora/nestjs-neo4jsonapi";

import { articleMeta } from "../entities/article.meta";

export class ArticlePostAttributesDTO {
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

  @IsOptional()
  @IsIn(Object.values(ContentLanguage))
  language?: string;

  @IsDefined()
  @IsNotEmpty()
  @IsIn(Object.values(ContentStatus))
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

export class ArticlePostRelationshipsDTO {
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

export class ArticlePostDataDTO {
  @Equals(articleMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ArticlePostAttributesDTO)
  attributes: ArticlePostAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ArticlePostRelationshipsDTO)
  relationships: ArticlePostRelationshipsDTO;
}

export class ArticlePostDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ArticlePostDataDTO)
  data: ArticlePostDataDTO;
}
