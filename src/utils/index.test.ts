import { CMSQueries } from "@/types";
import {
  buildQueryString,
  normalizeQueries,
  pickDetailQueries,
  pickListLookupQueries,
  toFormData,
} from "./index";

describe("buildQueryString", () => {
  it("should return an empty string for undefined queries", () => {
    expect(buildQueryString(undefined)).toBe("");
  });

  it("should build a v2 query string and comma-join arrays", () => {
    const queries: CMSQueries = {
      type: "article",
      limit: 10,
      search: "hello world",
      fields: ["title", "content"],
    };

    expect(buildQueryString(queries, 2)).toBe(
      "type=article&limit=10&search=hello%20world&fields=title,content"
    );
  });

  it("should omit undefined and empty string values", () => {
    const queries: CMSQueries = {
      type: "article",
      limit: undefined,
      search: "example",
      test: "",
    };

    expect(buildQueryString(queries, 2)).toBe("type=article&search=example");
  });

  it("should repeat type and order on v3 and strip fields", () => {
    const queries: CMSQueries = {
      type: ["weblog.WeblogPage", "cms.FlexPage"],
      order: ["-first_published_at", "title"],
      fields: ["headline"],
      search: "a&b",
    };

    expect(buildQueryString(queries, 3)).toBe(
      "type=weblog.WeblogPage&type=cms.FlexPage&order=-first_published_at&order=title&search=a%26b"
    );
  });

  it("should map the decendant_of alias to descendant_of", () => {
    expect(buildQueryString({ decendant_of: 4 }, 3)).toBe("descendant_of=4");
    expect(normalizeQueries({ decendant_of: 4 }, 2)).toEqual({
      descendant_of: 4,
    });
  });
});

describe("query helpers", () => {
  it("picks detail-only queries", () => {
    expect(
      pickDetailQueries({
        slug: "home",
        version: "draft",
        rich_text_format: "html",
        fields: ["*"],
      })
    ).toEqual({
      version: "draft",
      rich_text_format: "html",
      fields: ["*"],
    });
  });

  it("picks slug lookup queries", () => {
    expect(
      pickListLookupQueries("home", {
        type: "cms.HomePage",
        locale: "en",
        fields: ["*"],
        order: "title",
      })
    ).toEqual({
      slug: "home",
      type: "cms.HomePage",
      locale: "en",
      fields: ["*"],
    });
  });

  it("builds FormData from upload payloads", () => {
    const file = new Blob(["hello"], { type: "text/plain" });
    const formData = toFormData({ file, title: "Hero", skip: undefined });
    expect(formData.get("title")).toBe("Hero");
    expect(formData.get("file")).toBeTruthy();
    expect(formData.has("skip")).toBe(false);
  });
});
