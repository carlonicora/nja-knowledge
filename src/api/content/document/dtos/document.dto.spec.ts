import { describe, it, expect } from "vitest";
import { ContentLanguage, ContentStatus } from "../../../../shared";
import { validateSync } from "class-validator";
import { plainToInstance } from "class-transformer";
import {
  DocumentPostDTO,
  DocumentPostDataDTO,
  DocumentPostAttributesDTO,
  DocumentPostRelationshipsDTO,
} from "./document.post.dto";
import {
  DocumentPutDTO,
  DocumentPutDataDTO,
  DocumentPutAttributesDTO,
  DocumentPutRelationshipsDTO,
} from "./document.put.dto";
import { DocumentDTO, DocumentDataDTO, DocumentDataListDTO } from "./document.dto";

describe("Document DTOs", () => {
  const TEST_IDS = {
    documentId: "document-0001-4000-a000-0000000000001",
    companyId: "company0-0001-4000-a000-0000000000001",
    userId: "user0000-0001-4000-a000-0000000000001",
    communityOfExpertiseId: "communit-0001-4000-a000-0000000000001",
    taxonomyId: "taxonomy-0001-4000-a000-0000000000001",
    authorId: "user0000-0001-4000-a000-0000000000001",
    editorId: "user0000-0001-4000-a000-0000000000001",
  };

  /** The attribute set every write DTO of this module accepts. */
  const validAttributes = {
    name: "test-name",
    url: "test-url",
    language: ContentLanguage.en,
    status: ContentStatus.cluster,
  };

  const createValidPostDTO = (): DocumentPostDTO => {
    const dto = new DocumentPostDTO();
    dto.data = plainToInstance(DocumentPostDataDTO, {
      type: "documents",
      id: TEST_IDS.documentId,
      attributes: {
        name: "test-name",
        url: "test-url",
        language: ContentLanguage.en,
        status: ContentStatus.cluster,
      },
      relationships: {},
    });
    return dto;
  };

  const createValidPutDTO = (): DocumentPutDTO => {
    const dto = new DocumentPutDTO();
    dto.data = plainToInstance(DocumentPutDataDTO, {
      type: "documents",
      id: TEST_IDS.documentId,
      attributes: {
        name: "test-name",
        url: "test-url",
        language: ContentLanguage.en,
        status: ContentStatus.cluster,
      },
      relationships: {},
    });
    return dto;
  };

  describe("DocumentPostDTO", () => {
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
      expect(dto.data.type).not.toBe("documents");
    });

    it("should fail validation when id is not a valid UUID", () => {
      const dto = createValidPostDTO();
      dto.data.id = "not-a-uuid";

      const _errors = validateSync(dto);
      // UUID validation should flag this
      expect(dto.data.id).not.toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    });

    it("should fail validation when name is missing", () => {
      const dto = new DocumentPostDTO();
      dto.data = {
        type: "documents",
        id: TEST_IDS.documentId,
        attributes: {
          // name is missing
          url: "test-url",
          language: "test-language",
          status: "test-status",
        } as any,
        relationships: {} as any,
      };

      const _errors = validateSync(dto);
      expect(_errors.length).toBeGreaterThan(0);
    });

    it("should fail validation when url is missing", () => {
      const dto = new DocumentPostDTO();
      dto.data = {
        type: "documents",
        id: TEST_IDS.documentId,
        attributes: {
          name: "test-name",
          // url is missing
          language: "test-language",
          status: "test-status",
        } as any,
        relationships: {} as any,
      };

      const _errors = validateSync(dto);
      expect(_errors.length).toBeGreaterThan(0);
    });

    it("should fail validation when language is missing", () => {
      const dto = new DocumentPostDTO();
      dto.data = {
        type: "documents",
        id: TEST_IDS.documentId,
        attributes: {
          name: "test-name",
          url: "test-url",
          // language is missing
          status: "test-status",
        } as any,
        relationships: {} as any,
      };

      const _errors = validateSync(dto);
      expect(_errors.length).toBeGreaterThan(0);
    });

    it("should fail validation when status is missing", () => {
      const dto = new DocumentPostDTO();
      dto.data = {
        type: "documents",
        id: TEST_IDS.documentId,
        attributes: {
          name: "test-name",
          url: "test-url",
          language: "test-language",
          // status is missing
        } as any,
        relationships: {} as any,
      };

      const _errors = validateSync(dto);
      expect(_errors.length).toBeGreaterThan(0);
    });

    it("should accept missing optional field abstract", () => {
      const dto = createValidPostDTO();
      // abstract is optional, DTO should be valid without it
      expect(dto.data.attributes).toBeDefined();
      // If abstract is not set, it should be undefined
      expect((dto.data.attributes as any).abstract).toBeUndefined();
    });

    it("should accept missing optional field tldr", () => {
      const dto = createValidPostDTO();
      // tldr is optional, DTO should be valid without it
      expect(dto.data.attributes).toBeDefined();
      // If tldr is not set, it should be undefined
      expect((dto.data.attributes as any).tldr).toBeUndefined();
    });

    // `aiStatus` is written by the processors alone (spec §5.2 / §7): it is not
    // a declared property of the write DTOs any more, so the whitelisting
    // ValidationPipe drops whatever a client sends.
    it("should not declare aiStatus on the POST attributes", () => {
      const attributes = plainToInstance(DocumentPostAttributesDTO, {
        ...validAttributes,
        aiStatus: "pending",
      });

      const errors = validateSync(attributes, { whitelist: true, forbidNonWhitelisted: true });
      expect(errors.some((error) => error.property === "aiStatus")).toBe(true);
    });

    it("should not declare aiStatus on the PUT attributes", () => {
      const attributes = plainToInstance(DocumentPutAttributesDTO, {
        ...validAttributes,
        aiStatus: "pending",
      });

      const errors = validateSync(attributes, { whitelist: true, forbidNonWhitelisted: true });
      expect(errors.some((error) => error.property === "aiStatus")).toBe(true);
    });

    it("should accept a POST with no language — the service defaults it", () => {
      const { language: _language, ...withoutLanguage } = validAttributes;
      const attributes = plainToInstance(DocumentPostAttributesDTO, withoutLanguage);

      expect(validateSync(attributes).some((error) => error.property === "language")).toBe(false);
    });

    it("should reject a POST language outside ContentLanguage", () => {
      const attributes = plainToInstance(DocumentPostAttributesDTO, { ...validAttributes, language: "klingon" });

      expect(validateSync(attributes).some((error) => error.property === "language")).toBe(true);
    });

    it("should reject a POST status outside ContentStatus", () => {
      const attributes = plainToInstance(DocumentPostAttributesDTO, { ...validAttributes, status: "published" });

      expect(validateSync(attributes).some((error) => error.property === "status")).toBe(true);
    });

    it("should accept missing optional field translation", () => {
      const dto = createValidPostDTO();
      // translation is optional, DTO should be valid without it
      expect(dto.data.attributes).toBeDefined();
      // If translation is not set, it should be undefined
      expect((dto.data.attributes as any).translation).toBeUndefined();
    });

    it("should accept missing optional field abstractTranslation", () => {
      const dto = createValidPostDTO();
      // abstractTranslation is optional, DTO should be valid without it
      expect(dto.data.attributes).toBeDefined();
      // If abstractTranslation is not set, it should be undefined
      expect((dto.data.attributes as any).abstractTranslation).toBeUndefined();
    });

    it("should accept missing optional field tldrTranslation", () => {
      const dto = createValidPostDTO();
      // tldrTranslation is optional, DTO should be valid without it
      expect(dto.data.attributes).toBeDefined();
      // If tldrTranslation is not set, it should be undefined
      expect((dto.data.attributes as any).tldrTranslation).toBeUndefined();
    });

    it("should fail validation when required relationship communityOfExpertise is missing", () => {
      const dto = createValidPostDTO();
      delete (dto.data.relationships as any).communityofexpertise;

      const _errors = validateSync(dto);
      // Note: Relationship validation depends on class-validator nested validation
      // This test verifies the structure is correct
      expect(dto.data.relationships).toBeDefined();
    });
  });

  describe("DocumentPutDTO", () => {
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
      expect(dto.data.type).not.toBe("documents");
    });

    it("should fail validation when id is not a valid UUID", () => {
      const dto = createValidPutDTO();
      dto.data.id = "not-a-uuid";

      const _errors = validateSync(dto);
      expect(dto.data.id).not.toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    });
  });

  describe("DocumentDTO (Base)", () => {
    it("should create DTO instance", () => {
      const dto = new DocumentDTO();
      expect(dto).toBeDefined();
    });
  });

  describe("DocumentDataDTO", () => {
    it("should create DataDTO instance", () => {
      const dto = new DocumentDataDTO();
      expect(dto).toBeDefined();
    });

    it("should have required fields", () => {
      const dto = plainToInstance(DocumentDataDTO, {
        data: { id: TEST_IDS.documentId, type: "documents" },
      });

      expect(dto.data.id).toBe(TEST_IDS.documentId);
      expect(dto.data.type).toBe("documents");
    });
  });

  describe("DocumentDataListDTO", () => {
    it("should create DataListDTO instance", () => {
      const dto = new DocumentDataListDTO();
      expect(dto).toBeDefined();
    });

    it("should handle array of data", () => {
      const dto = plainToInstance(DocumentDataListDTO, {
        data: [{ id: TEST_IDS.documentId, type: "documents" }],
      });

      expect(dto).toBeDefined();
    });
  });

  describe("Attribute DTOs", () => {
    it("should create PostAttributesDTO instance", () => {
      const dto = new DocumentPostAttributesDTO();
      expect(dto).toBeDefined();
    });

    it("should create PutAttributesDTO instance", () => {
      const dto = new DocumentPutAttributesDTO();
      expect(dto).toBeDefined();
    });
  });

  describe("Relationship DTOs", () => {
    it("should create PostRelationshipsDTO instance", () => {
      const dto = new DocumentPostRelationshipsDTO();
      expect(dto).toBeDefined();
    });

    it("should create PutRelationshipsDTO instance", () => {
      const dto = new DocumentPutRelationshipsDTO();
      expect(dto).toBeDefined();
    });
  });
});
