import { plainToInstance } from "class-transformer";
import { validateSync } from "class-validator";
import { describe, expect, it } from "vitest";
import { SkillProficiencyDTO } from "./skill-proficiency.dto";
import { SkillUsersAddSingleDTO } from "./skill-user.relationship.dto";

describe("Skill proficiency DTOs", () => {
  describe("SkillProficiencyDTO", () => {
    it("should accept a value from the SkillLevel vocabulary", () => {
      const dto = plainToInstance(SkillProficiencyDTO, { data: { attributes: { proficiency: "expert" } } });

      expect(validateSync(dto)).toHaveLength(0);
    });

    it("should reject a proficiency outside the vocabulary", () => {
      const dto = plainToInstance(SkillProficiencyDTO, { data: { attributes: { proficiency: "guru" } } });

      expect(validateSync(dto).length).toBeGreaterThan(0);
    });

    it("should reject a missing proficiency", () => {
      const dto = plainToInstance(SkillProficiencyDTO, { data: { attributes: {} } });

      expect(validateSync(dto).length).toBeGreaterThan(0);
    });
  });

  describe("SkillUsersAddSingleDTO", () => {
    it("should accept meta.proficiency from the SkillLevel vocabulary", () => {
      const dto = plainToInstance(SkillUsersAddSingleDTO, { data: { meta: { proficiency: "master" } } });

      expect(validateSync(dto)).toHaveLength(0);
    });

    it("should reject a proficiency outside the vocabulary", () => {
      const dto = plainToInstance(SkillUsersAddSingleDTO, { data: { meta: { proficiency: "wizard" } } });

      expect(validateSync(dto).length).toBeGreaterThan(0);
    });

    it("should accept an absent body (the service then rejects the claim)", () => {
      const dto = plainToInstance(SkillUsersAddSingleDTO, {});

      expect(validateSync(dto)).toHaveLength(0);
    });
  });
});
