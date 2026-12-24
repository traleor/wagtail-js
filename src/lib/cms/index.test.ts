import { FetchError } from "../fetch";
import { fetchContent } from "./index";
import { CMSQueries } from "@/types";

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("fetchContent", () => {
  const baseURL = "https://api.example.com";
  const content = "pages";
  const queries = { category: "news", limit: 10 };
  const headers = { Authorization: "Bearer token" };
  const cache = "no-store" as RequestCache;

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("should make a successful v2 GET request", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue(jsonResponse({ data: "Mock Response" }));

    const resp = await fetchContent(
      baseURL,
      "/api/cms/v2",
      content,
      queries,
      headers,
      cache
    );

    expect(resp).toEqual({ data: "Mock Response" });
    expect(global.fetch).toHaveBeenCalledWith(
      "https://api.example.com/api/cms/v2/pages/?category=news&limit=10",
      expect.objectContaining({ method: "GET", cache })
    );
  });

  it("should default to v3 query encoding", async () => {
    global.fetch = jest.fn().mockResolvedValue(jsonResponse({ count: 0, items: [] }));

    await fetchContent(baseURL, "/api/cms/v3", content, {
      type: ["cms.HomePage", "cms.FlexPage"],
      fields: ["*"],
    });

    expect(global.fetch).toHaveBeenCalledWith(
      "https://api.example.com/api/cms/v3/pages/?type=cms.HomePage&type=cms.FlexPage",
      expect.any(Object)
    );
  });

  it("should handle an unsuccessful GET request", async () => {
    global.fetch = jest.fn().mockResolvedValue(
      jsonResponse({ title: "Not Found", status: 404, detail: "missing" }, 404)
    );

    await expect(
      fetchContent(baseURL, "/api/cms/v2", content, queries, headers, cache)
    ).rejects.toBeInstanceOf(FetchError);
  });

  it("should reject random ordering with offset", async () => {
    global.fetch = jest.fn();
    const invalid: CMSQueries = {
      order: "random",
      offset: 5,
    };

    await expect(
      fetchContent(baseURL, "/api/cms/v2", content, invalid, headers, cache)
    ).rejects.toThrow(
      "Random ordering with offset is not supported. Please remove either the 'order' or 'offset' query."
    );
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("should reject tree filters for non-pages content", async () => {
    global.fetch = jest.fn();

    await expect(
      fetchContent(baseURL, "/api/cms/v2", "images", { child_of: 1 })
    ).rejects.toThrow(
      "Filtering by tree position is supported only for pages."
    );
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("should reject limit 0 on v3", async () => {
    global.fetch = jest.fn();

    await expect(
      fetchContent(baseURL, "/api/v3", "pages", { limit: 0 })
    ).rejects.toThrow("limit must be greater than or equal to 1.");
  });
});
