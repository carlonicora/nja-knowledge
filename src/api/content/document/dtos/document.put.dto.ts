import { Type } from "class-transformer";
import { Equals, IsDefined, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";
import { CommunityOfExpertiseDataDTO } from "../../../expertise/community-of-expertise/dtos/community-of-expertise.dto";
import { TaxonomyDataListDTO } from "../../../expertise/taxonomy/dtos/taxonomy.dto";
import { UserDataListDTO } from "@carlonicora/nestjs-neo4jsonapi";

import { documentMeta } from "../entities/document.meta";

export class DocumentPutAttributesDTO {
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

export class DocumentPutRelationshipsDTO {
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

export class DocumentPutDataDTO {
  @Equals(documentMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => DocumentPutAttributesDTO)
  attributes: DocumentPutAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => DocumentPutRelationshipsDTO)
  relationships: DocumentPutRelationshipsDTO;
}

export class DocumentPutDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => DocumentPutDataDTO)
  data: DocumentPutDataDTO;
}
