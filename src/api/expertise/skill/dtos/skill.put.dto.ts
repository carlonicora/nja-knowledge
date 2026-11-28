import { Type } from "class-transformer";
import { Equals, IsDefined, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested, IsArray } from "class-validator";
import { TaxonomyDataListDTO } from "../../taxonomy/dtos/taxonomy.dto";

import { skillMeta } from "../entities/skill.meta";

export class SkillUsersMetaDTO {
  @IsDefined()
  @IsNotEmpty()
  @IsString()
  proficiency: string;
}

export class SkillUsersItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;

  @ValidateNested()
  @IsOptional()
  @Type(() => SkillUsersMetaDTO)
  meta?: SkillUsersMetaDTO;
}

export class SkillPutAttributesDTO {
  @IsDefined()
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  image?: string;

  @IsOptional()
  @IsString()
  translation?: string;
}

export class SkillPutRelationshipsDTO {
  @ValidateNested({ each: true })
  @IsDefined()
  @Type(() => TaxonomyDataListDTO)
  taxonomies: TaxonomyDataListDTO;

  @ValidateNested({ each: true })
  @IsArray()
  @IsOptional()
  @Type(() => SkillUsersItemDTO)
  users?: SkillUsersItemDTO[];
}

export class SkillPutDataDTO {
  @Equals(skillMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => SkillPutAttributesDTO)
  attributes: SkillPutAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => SkillPutRelationshipsDTO)
  relationships: SkillPutRelationshipsDTO;
}

export class SkillPutDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => SkillPutDataDTO)
  data: SkillPutDataDTO;
}
