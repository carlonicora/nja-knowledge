import { Type } from "class-transformer";
import { Equals, IsNotEmpty, IsUUID, ValidateNested } from "class-validator";
import { discussionMeta } from "../entities/discussion.meta";

export class DiscussionDTO {
  @Equals(discussionMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;
}

export class DiscussionDataDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => DiscussionDTO)
  data: DiscussionDTO;
}

export class DiscussionDataListDTO {
  @ValidateNested({ each: true })
  @IsNotEmpty()
  @Type(() => DiscussionDTO)
  data: DiscussionDTO[];
}
