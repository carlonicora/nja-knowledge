import { Type } from "class-transformer";
import { IsArray, IsDefined, IsString, IsUUID, ValidateNested } from "class-validator";

/**
 * Single item for batch add to members relationship
 */
export class ClusterMembersAddItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch add items to members relationship
 * POST /cluster/:id/user
 */
export class ClusterMembersAddDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => ClusterMembersAddItemDTO)
  data: ClusterMembersAddItemDTO[];
}

/**
 * Single add to members relationship (no edge properties)
 * POST /cluster/:id/user/:memberId
 */
export class ClusterMembersAddSingleDTO {
  // No body required - id comes from URL
}

/**
 * Single item for batch remove from members relationship
 */
export class ClusterMembersRemoveItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch remove items from members relationship
 * DELETE /cluster/:id/user
 */
export class ClusterMembersRemoveDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => ClusterMembersRemoveItemDTO)
  data: ClusterMembersRemoveItemDTO[];
}

/**
 * Single item for batch add to managers relationship
 */
export class ClusterManagersAddItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch add items to managers relationship
 * POST /cluster/:id/user
 */
export class ClusterManagersAddDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => ClusterManagersAddItemDTO)
  data: ClusterManagersAddItemDTO[];
}

/**
 * Single add to managers relationship (no edge properties)
 * POST /cluster/:id/user/:managerId
 */
export class ClusterManagersAddSingleDTO {
  // No body required - id comes from URL
}

/**
 * Single item for batch remove from managers relationship
 */
export class ClusterManagersRemoveItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch remove items from managers relationship
 * DELETE /cluster/:id/user
 */
export class ClusterManagersRemoveDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => ClusterManagersRemoveItemDTO)
  data: ClusterManagersRemoveItemDTO[];
}

/**
 * Single item for batch add to requesters relationship
 */
export class ClusterRequestersAddItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch add items to requesters relationship
 * POST /cluster/:id/user
 */
export class ClusterRequestersAddDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => ClusterRequestersAddItemDTO)
  data: ClusterRequestersAddItemDTO[];
}

/**
 * Single add to requesters relationship (no edge properties)
 * POST /cluster/:id/user/:requesterId
 */
export class ClusterRequestersAddSingleDTO {
  // No body required - id comes from URL
}

/**
 * Single item for batch remove from requesters relationship
 */
export class ClusterRequestersRemoveItemDTO {
  @IsUUID()
  id: string;

  @IsString()
  type: string;
}

/**
 * Batch remove items from requesters relationship
 * DELETE /cluster/:id/user
 */
export class ClusterRequestersRemoveDTO {
  @ValidateNested({ each: true })
  @IsArray()
  @IsDefined()
  @Type(() => ClusterRequestersRemoveItemDTO)
  data: ClusterRequestersRemoveItemDTO[];
}
