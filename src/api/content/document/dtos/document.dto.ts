import { Type } from "class-transformer";
import { Equals, IsNotEmpty, IsUUID, ValidateNested } from "class-validator";
import { documentMeta } from "../entities/document.meta";

export class DocumentDTO {
  @Equals(documentMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;
}

export class DocumentDataDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => DocumentDTO)
  data: DocumentDTO;
}

export class DocumentDataListDTO {
  @ValidateNested({ each: true })
  @IsNotEmpty()
  @Type(() => DocumentDTO)
  data: DocumentDTO[];
}
