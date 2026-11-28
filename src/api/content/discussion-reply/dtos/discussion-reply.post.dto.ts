import { Type } from "class-transformer";
import {
  Equals,
  IsBoolean,
  IsDefined,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from "class-validator";
import { DiscussionDTO } from "../../discussion/dtos/discussion.dto";

import { discussionReplyMeta } from "../entities/discussion-reply.meta";

export class DiscussionReplyDiscussionMetaDTO {
  @IsOptional()
  @IsBoolean()
  approvedReply?: boolean;
}

export class DiscussionReplyDiscussionRelationshipDTO {
  // `DiscussionDTO`, NOT `DiscussionDataDTO`: a JSON:API relationship object is
  // `{ data: { type, id }, meta }`, and `DiscussionDataDTO` is itself the
  // `{ data: … }` wrapper — nesting the two demanded
  // `relationships.discussion.data.data`, which no client sends. The generator
  // emitted the wrapper because this relationship carries edge fields (`meta`).
  // `DiscussionReplyService.createFromDTO` reads
  // `relationships.discussion.data.id`, i.e. exactly the shape below.
  @ValidateNested()
  @IsDefined()
  @Type(() => DiscussionDTO)
  data: DiscussionDTO;

  @ValidateNested()
  @IsOptional()
  @Type(() => DiscussionReplyDiscussionMetaDTO)
  meta?: DiscussionReplyDiscussionMetaDTO;
}

export class DiscussionReplyPostAttributesDTO {
  @IsDefined()
  @IsNotEmpty()
  @IsString()
  content: string;

  @IsOptional()
  @IsString()
  translation?: string;
}

export class DiscussionReplyPostRelationshipsDTO {
  @ValidateNested()
  @IsDefined()
  @Type(() => DiscussionReplyDiscussionRelationshipDTO)
  discussion: DiscussionReplyDiscussionRelationshipDTO;
}

export class DiscussionReplyPostDataDTO {
  @Equals(discussionReplyMeta.endpoint)
  type: string;

  @IsUUID()
  id: string;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => DiscussionReplyPostAttributesDTO)
  attributes: DiscussionReplyPostAttributesDTO;

  @ValidateNested()
  @IsNotEmpty()
  @Type(() => DiscussionReplyPostRelationshipsDTO)
  relationships: DiscussionReplyPostRelationshipsDTO;
}

export class DiscussionReplyPostDTO {
  @ValidateNested()
  @IsNotEmpty()
  @Type(() => DiscussionReplyPostDataDTO)
  data: DiscussionReplyPostDataDTO;
}
