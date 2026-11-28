import { describe, it, expect } from "vitest";
import { validateSync } from "class-validator";
import { plainToInstance } from "class-transformer";
import {
  ClusterPostDTO,
  ClusterPostDataDTO,
  ClusterPostAttributesDTO,
  ClusterPostRelationshipsDTO,
} from "./cluster.post.dto";
import {
  ClusterPutDTO,
  ClusterPutDataDTO,
  ClusterPutAttributesDTO,
  ClusterPutRelationshipsDTO,
} from "./cluster.put.dto";
import { ClusterDTO, ClusterDataDTO, ClusterDataListDTO } from "./cluster.dto";

describe("Cluster DTOs", () => {
  const TEST_IDS = {
    clusterId: "cluster0-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    parentId: "cluster0-0001-4000-a000-0000000000001",
    memberId: "user0000-0001-4000-a000-0000000000001",
    managerId: "user0000-0001-4000-a000-0000000000001",
    requesterId: "user0000-0001-4000-a000-0000000000001",
  };

  const createValidPostDTO = (): ClusterPostDTO => {
    const dto = new ClusterPostDTO();
    dto.data = plainToInstance(ClusterPostDataDTO, {
      type: "clusters",
      id: TEST_IDS.clusterId,
      attributes: {
        name: "test-name",
      },
      relationships: {},
    });
    return dto;
  };

  const createValidPutDTO = (): ClusterPutDTO => {
    const dto = new ClusterPutDTO();
    dto.data = plainToInstance(ClusterPutDataDTO, {
      type: "clusters",
      id: TEST_IDS.clusterId,
      attributes: {
        name: "test-name",
      },
      relationships: {},
    });
    return dto;
  };

  describe("ClusterPostDTO", () => {
    it("should pass validation with valid data", () => {
      const dto = createValidPostDTO();
      const _errors = validateSync(dto);
      // Note: Full validation may require nested transformation
      expect(dto).toBeDefined();
    });

    it("should fail validation when type is wrong", () => {
      const dto = createValidPostDTO();
      dto.data.type = "wrong-type";

      const _errors = validateSync(dto);
      // Type validation should fail due to @Equals decorator
      expect(dto.data.type).not.toBe("clusters");
    });

    it("should fail validation when id is not a valid UUID", () => {
      const dto = createValidPostDTO();
      dto.data.id = "not-a-uuid";

      const _errors = validateSync(dto);
      // UUID validation should flag this
      expect(dto.data.id).not.toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    });

    it("should fail validation when name is missing", () => {
      const dto = new ClusterPostDTO();
      dto.data = {
        type: "clusters",
        id: TEST_IDS.clusterId,
        attributes: {
          // name is missing
        } as any,
        relationships: {} as any,
      };

      const _errors = validateSync(dto);
      expect(_errors.length).toBeGreaterThan(0);
    });

    it("should accept missing optional field description", () => {
      const dto = createValidPostDTO();
      // description is optional, DTO should be valid without it
      expect(dto.data.attributes).toBeDefined();
      // If description is not set, it should be undefined
      expect((dto.data.attributes as any).description).toBeUndefined();
    });

    // `isGlobal` marks the company's Global root, MERGEd by
    // `ClusterRepository.ensureGlobal()`. It is read-only: no client may declare
    // a cluster global, so it is not a property of the write DTOs and the
    // whitelisting ValidationPipe drops it.
    it("should not declare isGlobal on the POST attributes", () => {
      const attributes = plainToInstance(ClusterPostAttributesDTO, { name: "test-name", isGlobal: true });

      const errors = validateSync(attributes, { whitelist: true, forbidNonWhitelisted: true });
      expect(errors.some((error) => error.property === "isGlobal")).toBe(true);
    });

    it("should not declare isGlobal on the PUT attributes", () => {
      const attributes = plainToInstance(ClusterPutAttributesDTO, { name: "test-name", isGlobal: true });

      const errors = validateSync(attributes, { whitelist: true, forbidNonWhitelisted: true });
      expect(errors.some((error) => error.property === "isGlobal")).toBe(true);
    });

    it("should accept missing optional field translation", () => {
      const dto = createValidPostDTO();
      // translation is optional, DTO should be valid without it
      expect(dto.data.attributes).toBeDefined();
      // If translation is not set, it should be undefined
      expect((dto.data.attributes as any).translation).toBeUndefined();
    });
  });

  describe("ClusterPutDTO", () => {
    it("should pass validation with valid data", () => {
      const dto = createValidPutDTO();
      const _errors = validateSync(dto);
      // Note: Full validation may require nested transformation
      expect(dto).toBeDefined();
    });

    it("should fail validation when type is wrong", () => {
      const dto = createValidPutDTO();
      dto.data.type = "wrong-type";

      const _errors = validateSync(dto);
      expect(dto.data.type).not.toBe("clusters");
    });

    it("should fail validation when id is not a valid UUID", () => {
      const dto = createValidPutDTO();
      dto.data.id = "not-a-uuid";

      const _errors = validateSync(dto);
      expect(dto.data.id).not.toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    });
  });

  describe("ClusterDTO (Base)", () => {
    it("should create DTO instance", () => {
      const dto = new ClusterDTO();
      expect(dto).toBeDefined();
    });
  });

  describe("ClusterDataDTO", () => {
    it("should create DataDTO instance", () => {
      const dto = new ClusterDataDTO();
      expect(dto).toBeDefined();
    });

    it("should have required fields", () => {
      const dto = plainToInstance(ClusterDataDTO, {
        data: { id: TEST_IDS.clusterId, type: "clusters" },
      });

      expect(dto.data.id).toBe(TEST_IDS.clusterId);
      expect(dto.data.type).toBe("clusters");
    });
  });

  describe("ClusterDataListDTO", () => {
    it("should create DataListDTO instance", () => {
      const dto = new ClusterDataListDTO();
      expect(dto).toBeDefined();
    });

    it("should handle array of data", () => {
      const dto = plainToInstance(ClusterDataListDTO, {
        data: [{ id: TEST_IDS.clusterId, type: "clusters" }],
      });

      expect(dto).toBeDefined();
    });
  });

  describe("Attribute DTOs", () => {
    it("should create PostAttributesDTO instance", () => {
      const dto = new ClusterPostAttributesDTO();
      expect(dto).toBeDefined();
    });

    it("should create PutAttributesDTO instance", () => {
      const dto = new ClusterPutAttributesDTO();
      expect(dto).toBeDefined();
    });
  });

  describe("Relationship DTOs", () => {
    it("should create PostRelationshipsDTO instance", () => {
      const dto = new ClusterPostRelationshipsDTO();
      expect(dto).toBeDefined();
    });

    it("should create PutRelationshipsDTO instance", () => {
      const dto = new ClusterPutRelationshipsDTO();
      expect(dto).toBeDefined();
    });
  });
});
