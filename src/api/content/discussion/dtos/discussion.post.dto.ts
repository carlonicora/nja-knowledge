import { ContentLanguage, ContentStatus } from "../../../../shared";
import { Type } from "class-transformer";
import { Equals, IsDefined, IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
import { CommunityOfExpertiseDataDTO } from "../../../expertise/community-of-expertise/dtos/community-of-expertise.dto";
import { TaxonomyDataListDTO } from "../../../expertise/taxonomy/dtos/taxonomy.dto";
import { ArticleDataDTO } from "../../article/dtos/article.dto";

import { discussionMeta } from "../entities/discussion.meta";

export class DiscussionPostAttributesDTO {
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

export class DiscussionPostRelationshipsDTO {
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

export class DiscussionPostDataDTO {
  @Equals(discussionMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => DiscussionPostAttributesDTO)
  attributes: DiscussionPostAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => DiscussionPostRelationshipsDTO)
  relationships: DiscussionPostRelationshipsDTO;
}

export class DiscussionPostDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => DiscussionPostDataDTO)
  data: DiscussionPostDataDTO;
}
