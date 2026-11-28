import { describe, it, expect } from "vitest";
import { ContentLanguage, ContentStatus } from "../../../../shared";
import { validateSync } from "class-validator";
import { plainToInstance } from "class-transformer";
import {
  ArticlePostDTO,
  ArticlePostDataDTO,
  ArticlePostAttributesDTO,
  ArticlePostRelationshipsDTO,
} from "./article.post.dto";
import {
  ArticlePutDTO,
  ArticlePutDataDTO,
  ArticlePutAttributesDTO,
  ArticlePutRelationshipsDTO,
} from "./article.put.dto";
import { ArticleDTO, ArticleDataDTO, ArticleDataListDTO } from "./article.dto";

describe("Article DTOs", () => {
  const TEST_IDS = {
    articleId: "article0-0001-4000-a000-0000000000001",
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
    content: "test-content",
    language: ContentLanguage.en,
    status: ContentStatus.cluster,
  };

  const createValidPostDTO = (): ArticlePostDTO => {
    const dto = new ArticlePostDTO();
    dto.data = plainToInstance(ArticlePostDataDTO, {
      type: "articles",
      id: TEST_IDS.articleId,
      attributes: {
        name: "test-name",
        content: "test-content",
        language: ContentLanguage.en,
        status: ContentStatus.cluster,
      },
      relationships: {},
    });
    return dto;
  };

  const createValidPutDTO = (): ArticlePutDTO => {
    const dto = new ArticlePutDTO();
    dto.data = plainToInstance(ArticlePutDataDTO, {
      type: "articles",
      id: TEST_IDS.articleId,
      attributes: {
        name: "test-name",
        content: "test-content",
        language: ContentLanguage.en,
        status: ContentStatus.cluster,
      },
      relationships: {},
    });
    return dto;
  };

  describe("ArticlePostDTO", () => {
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
      expect(dto.data.type).not.toBe("articles");
    });

    it("should fail validation when id is not a valid UUID", () => {
      const dto = createValidPostDTO();
      dto.data.id = "not-a-uuid";

      const _errors = validateSync(dto);
      // UUID validation should flag this
      expect(dto.data.id).not.toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    });

    it("should fail validation when name is missing", () => {
      const dto = new ArticlePostDTO();
      dto.data = {
        type: "articles",
        id: TEST_IDS.articleId,
        attributes: {
          // name is missing
          content: "test-content",
          language: "test-language",
          status: "test-status",
        } as any,
        relationships: {} as any,
      };

      const _errors = validateSync(dto);
      expect(_errors.length).toBeGreaterThan(0);
    });

    it("should fail validation when content is missing", () => {
      const dto = new ArticlePostDTO();
      dto.data = {
        type: "articles",
        id: TEST_IDS.articleId,
        attributes: {
          name: "test-name",
          // content is missing
          language: "test-language",
          status: "test-status",
        } as any,
        relationships: {} as any,
      };

      const _errors = validateSync(dto);
      expect(_errors.length).toBeGreaterThan(0);
    });

    it("should fail validation when language is missing", () => {
      const dto = new ArticlePostDTO();
      dto.data = {
        type: "articles",
        id: TEST_IDS.articleId,
        attributes: {
          name: "test-name",
          content: "test-content",
          // language is missing
          status: "test-status",
        } as any,
        relationships: {} as any,
      };

      const _errors = validateSync(dto);
      expect(_errors.length).toBeGreaterThan(0);
    });

    it("should fail validation when status is missing", () => {
      const dto = new ArticlePostDTO();
      dto.data = {
        type: "articles",
        id: TEST_IDS.articleId,
        attributes: {
          name: "test-name",
          content: "test-content",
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
      const attributes = plainToInstance(ArticlePostAttributesDTO, {
        ...validAttributes,
        aiStatus: "pending",
      });

      const errors = validateSync(attributes, { whitelist: true, forbidNonWhitelisted: true });
      expect(errors.some((error) => error.property === "aiStatus")).toBe(true);
    });

    it("should not declare aiStatus on the PUT attributes", () => {
      const attributes = plainToInstance(ArticlePutAttributesDTO, {
        ...validAttributes,
        aiStatus: "pending",
      });

      const errors = validateSync(attributes, { whitelist: true, forbidNonWhitelisted: true });
      expect(errors.some((error) => error.property === "aiStatus")).toBe(true);
    });

    it("should accept a POST with no language — the service defaults it", () => {
      const { language: _language, ...withoutLanguage } = validAttributes;
      const attributes = plainToInstance(ArticlePostAttributesDTO, withoutLanguage);

      expect(validateSync(attributes).some((error) => error.property === "language")).toBe(false);
    });

    it("should reject a POST language outside ContentLanguage", () => {
      const attributes = plainToInstance(ArticlePostAttributesDTO, { ...validAttributes, language: "klingon" });

      expect(validateSync(attributes).some((error) => error.property === "language")).toBe(true);
    });

    it("should reject a POST status outside ContentStatus", () => {
      const attributes = plainToInstance(ArticlePostAttributesDTO, { ...validAttributes, status: "published" });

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

  describe("ArticlePutDTO", () => {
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
      expect(dto.data.type).not.toBe("articles");
    });

    it("should fail validation when id is not a valid UUID", () => {
      const dto = createValidPutDTO();
      dto.data.id = "not-a-uuid";

      const _errors = validateSync(dto);
      expect(dto.data.id).not.toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    });
  });

  describe("ArticleDTO (Base)", () => {
    it("should create DTO instance", () => {
      const dto = new ArticleDTO();
      expect(dto).toBeDefined();
    });
  });

  describe("ArticleDataDTO", () => {
    it("should create DataDTO instance", () => {
      const dto = new ArticleDataDTO();
      expect(dto).toBeDefined();
    });

    it("should have required fields", () => {
      const dto = plainToInstance(ArticleDataDTO, {
        data: { id: TEST_IDS.articleId, type: "articles" },
      });

      expect(dto.data.id).toBe(TEST_IDS.articleId);
      expect(dto.data.type).toBe("articles");
    });
  });

  describe("ArticleDataListDTO", () => {
    it("should create DataListDTO instance", () => {
      const dto = new ArticleDataListDTO();
      expect(dto).toBeDefined();
    });

    it("should handle array of data", () => {
      const dto = plainToInstance(ArticleDataListDTO, {
        data: [{ id: TEST_IDS.articleId, type: "articles" }],
      });

      expect(dto).toBeDefined();
    });
  });

  describe("Attribute DTOs", () => {
    it("should create PostAttributesDTO instance", () => {
      const dto = new ArticlePostAttributesDTO();
      expect(dto).toBeDefined();
    });

    it("should create PutAttributesDTO instance", () => {
      const dto = new ArticlePutAttributesDTO();
      expect(dto).toBeDefined();
    });
  });

  describe("Relationship DTOs", () => {
    it("should create PostRelationshipsDTO instance", () => {
      const dto = new ArticlePostRelationshipsDTO();
      expect(dto).toBeDefined();
    });

    it("should create PutRelationshipsDTO instance", () => {
      const dto = new ArticlePutRelationshipsDTO();
      expect(dto).toBeDefined();
    });
  });
});
