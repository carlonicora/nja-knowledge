import { ContentLanguage, ContentStatus } from "../../../../shared";
import { Type } from "class-transformer";
import { Equals, IsDefined, IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
import { CommunityOfExpertiseDataDTO } from "../../../expertise/community-of-expertise/dtos/community-of-expertise.dto";
import { TaxonomyDataListDTO } from "../../../expertise/taxonomy/dtos/taxonomy.dto";
import { UserDataListDTO } from "@carlonicora/nestjs-neo4jsonapi";

import { documentMeta } from "../entities/document.meta";

export class DocumentPostAttributesDTO {
  @IsDefined()
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsDefined()
  @IsNotEmpty()
  @IsString()
  url: string;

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

export class DocumentPostRelationshipsDTO {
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

export class DocumentPostDataDTO {
  @Equals(documentMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => DocumentPostAttributesDTO)
  attributes: DocumentPostAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => DocumentPostRelationshipsDTO)
  relationships: DocumentPostRelationshipsDTO;
}

export class DocumentPostDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => DocumentPostDataDTO)
  data: DocumentPostDataDTO;
}
