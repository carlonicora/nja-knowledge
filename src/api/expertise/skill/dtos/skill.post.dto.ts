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

export class SkillPostAttributesDTO {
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

export class SkillPostRelationshipsDTO {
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

export class SkillPostDataDTO {
  @Equals(skillMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => SkillPostAttributesDTO)
  attributes: SkillPostAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => SkillPostRelationshipsDTO)
  relationships: SkillPostRelationshipsDTO;
}

export class SkillPostDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => SkillPostDataDTO)
  data: SkillPostDataDTO;
}
