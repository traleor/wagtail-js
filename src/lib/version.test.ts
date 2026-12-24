import {
  inferApiVersion,
  requireV3,
  resolveApiPath,
  resolveApiVersion,
} from "./version";

describe("API version resolution", () => {
  it("defaults to v3 when nothing is specified", () => {
    expect(resolveApiVersion({})).toBe(3);
    expect(resolveApiPath({})).toBe("/api/v3");
  });

  it("infers v2 and v3 from apiPath", () => {
    expect(inferApiVersion("/api/cms/v2")).toBe(2);
    expect(inferApiVersion("/api/v3")).toBe(3);
    expect(resolveApiVersion({ apiPath: "/api/cms/v2" })).toBe(2);
    expect(resolveApiVersion({ apiPath: "/api/cms/v3" })).toBe(3);
  });

  it("lets an explicit apiVersion override the path", () => {
    expect(
      resolveApiVersion({ apiPath: "/api/cms/v2", apiVersion: 3 })
    ).toBe(3);
    expect(resolveApiPath({ apiVersion: 2 })).toBe("/api/v2");
  });

  it("rejects v3-only features in v2 mode", () => {
    expect(() => requireV3(2, "pages.create")).toThrow(
      "pages.create requires API v3"
    );
  });
});
