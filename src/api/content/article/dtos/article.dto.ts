import { Type } from "class-transformer";
import { Equals, IsNotEmpty, IsUUID, ValidateNested } from "class-validator";
import { articleMeta } from "../entities/article.meta";

export class ArticleDTO {
  @Equals(articleMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;
}

export class ArticleDataDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => ArticleDTO)
  data: ArticleDTO;
}

export class ArticleDataListDTO {
  @ValidateNested({ each: true })
  @IsNotEmpty()
  @Type(() => ArticleDTO)
  data: ArticleDTO[];
}
