import { describe, expect, it } from "vitest";
import path from "node:path";

import { checkFsdGraph } from "../../../scripts/check-architecture.mjs";

const srcRoot = path.resolve(process.cwd(), "src");

describe("check-architecture static checker", () => {
  it("reports zero unexpected violations on the current codebase", () => {
    const result = checkFsdGraph(srcRoot);
    expect(result.unexpectedUpward).toEqual([]);
    expect(result.unexpectedCrossSlice).toEqual([]);
    expect(result.unexpectedCycles).toEqual([]);
  });

  it("detects upward imports, cross-slice imports, and cycles in synthetic graphs", () => {
    const synthetic = {
      "shared/api/transport.ts": ["entities/listing/index.ts"],
      "entities/listing/index.ts": ["features/create-listing/index.ts"],
      "features/create-listing/index.ts": ["features/watch-listing/index.ts"],
      "features/watch-listing/index.ts": ["features/create-listing/index.ts"],
    };

    const result = checkFsdGraph(srcRoot, synthetic);

    expect(result.unexpectedUpward).toContain(
      "shared/api/transport.ts -> entities/listing/index.ts",
    );
    expect(result.unexpectedUpward).toContain(
      "entities/listing/index.ts -> features/create-listing/index.ts",
    );
    expect(result.unexpectedCrossSlice).toContain(
      "features/create-listing/index.ts -> features/watch-listing/index.ts",
    );
    expect(result.unexpectedCycles.length).toBeGreaterThan(0);
  });
});
