// Runs under Bun (`bun test packages/core/test-bun`) against the BUILT package, i.e. what npm users
// get. Kept apart from test/ because Vitest and bun:test are different runners.
import { describe, expect, it } from "bun:test";
import { normalizeQuery, QUERY_CHARS } from "../dist/index.js";

describe("core on Bun", () => {
  it("exports the public API from the built ESM bundle", () => {
    expect(typeof normalizeQuery).toBe("function");
    expect(QUERY_CHARS).toBeInstanceOf(RegExp);
  });

  it("normalises queries the same as on Node", () => {
    expect(normalizeQuery("React Native")).toBe("reactnative");
    expect(normalizeQuery("C++")).toBe("c++");
    expect(normalizeQuery(".NET")).toBe(".net");
    expect(normalizeQuery("$%^")).toBe("");
  });

  it("runs without a DOM", () => {
    expect(typeof (globalThis as { document?: unknown }).document).toBe("undefined");
  });
});
