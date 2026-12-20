import { describe, expect, it } from "vitest";

import { buildOpenApiDocument, CAMFLEA_API_ENDPOINTS } from "@/features/admin-api-docs";

describe("features/admin-api-docs public interface", () => {
  it("exports OpenAPI document builder and endpoint metadata", () => {
    const doc = buildOpenApiDocument();
    expect(doc.openapi).toBe("3.1.0");
    expect(CAMFLEA_API_ENDPOINTS.length).toBeGreaterThan(0);
  });
});
