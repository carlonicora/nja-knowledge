import { Type } from "class-transformer";
import { IsArray, IsDefined, IsNotEmpty, IsOptional, IsString, IsUUID, ValidateNested } from "class-validator";

/**
 * Edge property metadata for members relationship
 */
export class CommunityOfExpertiseMembersMetaDTO {
  @IsDefined()
  @IsNotEmpty()
  @IsString()
  role: string;
}

/**
 * Single item for batch add to members relationship
 */
export class CommunityOfExpertiseMembersAddItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;

  @ValidateNested()
  @IsOptional()
  @Type(() => CommunityOfExpertiseMembersMetaDTO)
  meta?: CommunityOfExpertiseMembersMetaDTO;
}

/**
 * Batch add items to members relationship
 * POST /community-of-expertise/:id/user
 */
export class CommunityOfExpertiseMembersAddDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => CommunityOfExpertiseMembersAddItemDTO)
  data: CommunityOfExpertiseMembersAddItemDTO[];
}

/**
 * Data for single add to members relationship (id from URL)
 */
export class CommunityOfExpertiseMembersAddSingleDataDTO {
  @ValidateNested()
  @IsOptional()
  @Type(() => CommunityOfExpertiseMembersMetaDTO)
  meta?: CommunityOfExpertiseMembersMetaDTO;
}

/**
 * Single add to members relationship with optional edge properties
 * POST /community-of-expertise/:id/user/:memberId
 */
export class CommunityOfExpertiseMembersAddSingleDTO {
  @ValidateNested()
  @IsOptional()
  @Type(() => CommunityOfExpertiseMembersAddSingleDataDTO)
  data?: CommunityOfExpertiseMembersAddSingleDataDTO;
}

/**
 * Single item for batch remove from members relationship
 */
export class CommunityOfExpertiseMembersRemoveItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch remove items from members relationship
 * DELETE /community-of-expertise/:id/user
 */
export class CommunityOfExpertiseMembersRemoveDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => CommunityOfExpertiseMembersRemoveItemDTO)
  data: CommunityOfExpertiseMembersRemoveItemDTO[];
}

/**
 * Single item for batch add to managers relationship
 */
export class CommunityOfExpertiseManagersAddItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch add items to managers relationship
 * POST /community-of-expertise/:id/user
 */
export class CommunityOfExpertiseManagersAddDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => CommunityOfExpertiseManagersAddItemDTO)
  data: CommunityOfExpertiseManagersAddItemDTO[];
}

/**
 * Single add to managers relationship (no edge properties)
 * POST /community-of-expertise/:id/user/:managerId
 */
export class CommunityOfExpertiseManagersAddSingleDTO {
  // No body required - id comes from URL
}

/**
 * Single item for batch remove from managers relationship
 */
export class CommunityOfExpertiseManagersRemoveItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch remove items from managers relationship
 * DELETE /community-of-expertise/:id/user
 */
export class CommunityOfExpertiseManagersRemoveDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => CommunityOfExpertiseManagersRemoveItemDTO)
  data: CommunityOfExpertiseManagersRemoveItemDTO[];
}

/**
 * Single item for batch add to requesters relationship
 */
export class CommunityOfExpertiseRequestersAddItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch add items to requesters relationship
 * POST /community-of-expertise/:id/user
 */
export class CommunityOfExpertiseRequestersAddDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => CommunityOfExpertiseRequestersAddItemDTO)
  data: CommunityOfExpertiseRequestersAddItemDTO[];
}

/**
 * Single add to requesters relationship (no edge properties)
 * POST /community-of-expertise/:id/user/:requesterId
 */
export class CommunityOfExpertiseRequestersAddSingleDTO {
  // No body required - id comes from URL
}

/**
 * Single item for batch remove from requesters relationship
 */
export class CommunityOfExpertiseRequestersRemoveItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch remove items from requesters relationship
 * DELETE /community-of-expertise/:id/user
 */
export class CommunityOfExpertiseRequestersRemoveDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => CommunityOfExpertiseRequestersRemoveItemDTO)
  data: CommunityOfExpertiseRequestersRemoveItemDTO[];
}
