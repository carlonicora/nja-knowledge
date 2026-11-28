import { AccessRequestInterface } from "./AccessRequestInterface";
import { AbstractApiData, JsonApiHydratedDataInterface } from "@carlonicora/nextjs-jsonapi/core";

/**
 * A pending `REQUESTED_ACCESS_TO` edge, as projected by the manager inbox
 * (`GET access-requests`). Read-only: approving or rejecting goes through the
 * cluster or community service.
 */
export class AccessRequest extends AbstractApiData implements AccessRequestInterface {
  private _targetType?: string;
  private _targetId?: string;
  private _targetName?: string;
  private _userId?: string;
  private _userName?: string;
  private _requestedAt?: Date;

  get targetType(): string {
    return this._targetType ?? "";
  }

  get targetId(): string {
    return this._targetId ?? "";
  }

  get targetName(): string {
    return this._targetName ?? "";
  }

  get userId(): string {
    return this._userId ?? "";
  }

  get userName(): string {
    return this._userName ?? "";
  }

  get requestedAt(): Date | undefined {
    return this._requestedAt;
  }

  rehydrate(data: JsonApiHydratedDataInterface): this {
    super.rehydrate(data);

    this._targetType = data.jsonApi.attributes.targetType;
    this._targetId = data.jsonApi.attributes.targetId;
    this._targetName = data.jsonApi.attributes.targetName;
    this._userId = data.jsonApi.attributes.userId;
    this._userName = data.jsonApi.attributes.userName;
    this._requestedAt = data.jsonApi.attributes.requestedAt ? new Date(data.jsonApi.attributes.requestedAt) : undefined;

    return this;
  }

  createJsonApi(): never {
    throw new Error("AccessRequest is read-only");
  }
}
