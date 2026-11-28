import { Type } from "class-transformer";
import { Equals, IsNotEmpty, IsUUID, ValidateNested } from "class-validator";
import { taxonomyMeta } from "../entities/taxonomy.meta";

export class TaxonomyDTO {
  @Equals(taxonomyMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;
}

export class TaxonomyDataDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => TaxonomyDTO)
  data: TaxonomyDTO;
}

export class TaxonomyDataListDTO {
  @ValidateNested({ each: true })
  @IsNotEmpty()
  @Type(() => TaxonomyDTO)
  data: TaxonomyDTO[];
}
