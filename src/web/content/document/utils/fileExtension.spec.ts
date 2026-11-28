import { describe, it, expect } from "vitest";
import { getFileExtension } from "./fileExtension";

describe("getFileExtension", () => {
  describe("Scenario: Map common document MIME types", () => {
    it("should return docx for Word documents", () => {
      expect(getFileExtension("application/vnd.openxmlformats-officedocument.wordprocessingml.document")).toBe("docx");
    });

    it("should return pdf for PDF files", () => {
      expect(getFileExtension("application/pdf")).toBe("pdf");
    });

    it("should return xlsx for Excel files", () => {
      expect(getFileExtension("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")).toBe("xlsx");
    });

    it("should return pptx for PowerPoint files", () => {
      expect(getFileExtension("application/vnd.openxmlformats-officedocument.presentationml.presentation")).toBe(
        "pptx",
      );
    });
  });

  describe("Scenario: Map image MIME types", () => {
    it("should return jpg for JPEG images", () => {
      expect(getFileExtension("image/jpeg")).toBe("jpg");
    });

    it("should return png for PNG images", () => {
      expect(getFileExtension("image/png")).toBe("png");
    });
  });

  describe("Scenario: Handle unknown MIME types", () => {
    it("should return empty string for unknown MIME type", () => {
      expect(getFileExtension("application/custom-type")).toBe("");
    });

    it("should return empty string for unsupported video type", () => {
      expect(getFileExtension("video/mp4")).toBe("");
    });
  });
});
