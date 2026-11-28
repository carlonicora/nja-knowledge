import { Type } from "class-transformer";
import { Equals, IsDefined, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
import { CommunityOfExpertiseDataDTO } from "../../../expertise/community-of-expertise/dtos/community-of-expertise.dto";
import { TaxonomyDataListDTO } from "../../../expertise/taxonomy/dtos/taxonomy.dto";
import { ArticleDataDTO } from "../../article/dtos/article.dto";

import { discussionMeta } from "../entities/discussion.meta";

export class DiscussionPutAttributesDTO {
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

export class DiscussionPutRelationshipsDTO {
  @ValidateNested()
  @IsDefined()
  @Type(() => CommunityOfExpertiseDataDTO)
  communityofexpertise: CommunityOfExpertiseDataDTO;

  @ValidateNested({ each: true })
  @IsOptional()
  @Type(() => TaxonomyDataListDTO)
  taxonomies?: TaxonomyDataListDTO;

  @ValidateNested()
  @IsOptional()
  @Type(() => ArticleDataDTO)
  article?: ArticleDataDTO;
}

export class DiscussionPutDataDTO {
  @Equals(discussionMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => DiscussionPutAttributesDTO)
  attributes: DiscussionPutAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => DiscussionPutRelationshipsDTO)
  relationships: DiscussionPutRelationshipsDTO;
}

export class DiscussionPutDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => DiscussionPutDataDTO)
  data: DiscussionPutDataDTO;
}
