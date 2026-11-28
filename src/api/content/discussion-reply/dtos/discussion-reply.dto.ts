import { Type } from "class-transformer";
import { Equals, IsNotEmpty, IsUUID, ValidateNested } from "class-validator";
import { discussionReplyMeta } from "../entities/discussion-reply.meta";

export class DiscussionReplyDTO {
  @Equals(discussionReplyMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;
}

export class DiscussionReplyDataDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => DiscussionReplyDTO)
  data: DiscussionReplyDTO;
}

export class DiscussionReplyDataListDTO {
  @ValidateNested({ each: true })
  @IsNotEmpty()
  @Type(() => DiscussionReplyDTO)
  data: DiscussionReplyDTO[];
}
