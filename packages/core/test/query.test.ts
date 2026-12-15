import { describe, expect, it } from "vitest";
import { normalizeQuery, QUERY_CHARS } from "../src/index.js";

describe("normalizeQuery", () => {
  it("lower-cases and strips spaces and unsupported characters", () => {
    expect(normalizeQuery("React Native")).toBe("reactnative");
    expect(normalizeQuery("$%^")).toBe("");
  });

  it("keeps + # . so c++, c# and .net stay searchable", () => {
    expect(normalizeQuery("C++")).toBe("c++");
    expect(normalizeQuery("c#")).toBe("c#");
    expect(normalizeQuery(".NET")).toBe(".net");
    expect(normalizeQuery("Node.js")).toBe("node.js");
  });
});

describe("QUERY_CHARS", () => {
  it("accepts the typeable characters and rejects the rest", () => {
    for (const ch of ["a", "Z", "7", "+", "#", ".", " "]) expect(QUERY_CHARS.test(ch)).toBe(true);
    for (const ch of ["$", "/", "-", "Tab", "ab"]) expect(QUERY_CHARS.test(ch)).toBe(false);
  });
});
