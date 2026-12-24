import { CMSClient } from "./index";
import { CMSMediaMeta, CMSQueries } from "@/types";

function jsonResponse(data: unknown, status = 200) {
  return new Response(status === 204 ? null : JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function lastUrl(): string {
  const calls = (global.fetch as jest.Mock).mock.calls;
  return calls[calls.length - 1][0] as string;
}

describe("CMSClient", () => {
  const baseURL = "https://demo.traleor.com";
  const mediaBaseURL = "https://cdn.traleor.com";
  const apiPath = "/api/cms/v2";
  const headers = { Authorization: "Bearer token" };
  const cache = "no-store" as RequestCache;
  const queries: CMSQueries = {
    category: "news",
    limit: 10,
  };

  const v2Client = new CMSClient({
    baseURL,
    mediaBaseURL,
    apiPath,
    headers,
    cache,
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("should construct a CMSClient instance with valid options", () => {
    const client = new CMSClient({
      baseURL,
      mediaBaseURL,
      apiPath,
      headers,
      cache,
    });

    expect(client).toBeInstanceOf(CMSClient);
    expect(client["baseURL"]).toBe(baseURL);
    expect(client["mediaBaseURL"]).toBe(mediaBaseURL);
    expect(client["apiPath"]).toBe(apiPath);
    expect(client["apiVersion"]).toBe(2);
    expect(client["cache"]).toBe(cache);
  });

  it("defaults to API v3 when apiPath is omitted", () => {
    const client = new CMSClient({ baseURL });
    expect(client["apiVersion"]).toBe(3);
    expect(client["apiPath"]).toBe("/api/v3");
  });

  it("should throw an error when baseURL, mediaBaseURL or apiPath ends with '/'", () => {
    expect(() => {
      new CMSClient({
        baseURL: "https://example.com/",
        mediaBaseURL: "https://cdn.example.com/",
        apiPath: "/api/v2/",
        headers,
        cache,
      });
    }).toThrowError('baseURL, mediaBaseURL or apiPath must not end with "/"');
  });

  it("should fetch CMS content", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue(jsonResponse({ data: "Mock Response" }));

    const response = await v2Client.fetchContent("pages", queries);
    expect(response).toEqual({ data: "Mock Response" });
    expect(lastUrl()).toBe(
      "https://demo.traleor.com/api/cms/v2/pages/?category=news&limit=10"
    );
  });

  it("should handle unsuccessful request for fetchContent", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue(jsonResponse({ detail: "Request failed" }, 500));

    await expect(v2Client.fetchContent("pages", queries)).rejects.toMatchObject({
      code: "REQUEST_FAILED",
      message: "Request failed",
    });
  });

  it("should fetch a single v2 page by slug from the list payload", async () => {
    const resp = {
      meta: { total_count: 1 },
      items: [{ id: 1, title: "Example" }],
    };
    global.fetch = jest.fn().mockResolvedValue(jsonResponse(resp));

    const response = await v2Client.fetchPage("example-slug", queries);
    expect(response).toEqual(resp.items[0]);
    expect(lastUrl()).toContain("/api/cms/v2/pages/?");
    expect(lastUrl()).toContain("slug=example-slug");
  });

  it("should hydrate a v3 slug lookup with the page detail", async () => {
    const client = new CMSClient({
      baseURL,
      apiPath: "/api/cms/v3",
      headers,
      cache,
    });
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          count: 1,
          items: [{ id: 9, title: "Home", meta: { slug: "home" } }],
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          id: 9,
          title: "Home",
          body: "full",
          meta: { slug: "home" },
        })
      );

    const response = await client.fetchPage("home", {
      type: "cms.HomePage",
      locale: "en",
      fields: ["*"],
      version: "live",
    });

    expect(response).toEqual({
      id: 9,
      title: "Home",
      body: "full",
      meta: { slug: "home" },
    });
    expect((global.fetch as jest.Mock).mock.calls[0][0]).toBe(
      "https://demo.traleor.com/api/cms/v3/pages/?slug=home&type=cms.HomePage&locale=en"
    );
    expect((global.fetch as jest.Mock).mock.calls[1][0]).toBe(
      "https://demo.traleor.com/api/cms/v3/pages/9/?version=live"
    );
  });

  it("should return Page not found", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue(jsonResponse({ items: [] }));

    const response: any = await v2Client.fetchPage("non-existent-page", queries);
    expect(response.message).toBe("Page not found");
    expect(response.data).toEqual({ items: [] });
  });

  it("should handle FetchError and return not found for page, image and document lookups", async () => {
    global.fetch = jest
      .fn()
      .mockImplementation(() =>
        Promise.resolve(jsonResponse({ detail: "missing" }, 404))
      );

    await expect(v2Client.fetchPage(120, queries)).resolves.toMatchObject({
      message: "Page not found",
    });
    await expect(v2Client.fetchImage(1, queries)).resolves.toMatchObject({
      message: "Image not found",
    });
    await expect(v2Client.fetchDocument(1, queries)).resolves.toMatchObject({
      message: "Document not found",
    });
    await expect(v2Client.fetchPage("missing", queries)).resolves.toMatchObject({
      message: "Page not found",
    });
  });

  it("should return unknown error objects instead of throwing", async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error("boom"));

    await expect(v2Client.fetchPage(1, queries)).resolves.toMatchObject({
      message: "An unknown error occurred:",
    });
    await expect(v2Client.fetchImage(1, queries)).resolves.toMatchObject({
      message: "An unknown error occurred:",
    });
    await expect(v2Client.fetchDocument(1, queries)).resolves.toMatchObject({
      message: "An unknown error occurred:",
    });
  });

  it("should fetch a single image and document by id", async () => {
    global.fetch = jest
      .fn()
      .mockImplementation(() =>
        Promise.resolve(jsonResponse({ id: 1, title: "Asset" }))
      );

    await expect(v2Client.fetchImage(1, queries)).resolves.toEqual({
      id: 1,
      title: "Asset",
    });
    expect(lastUrl()).toContain("/images/1/");

    await expect(v2Client.fetchDocument(1, queries)).resolves.toEqual({
      id: 1,
      title: "Asset",
    });
    expect(lastUrl()).toContain("/documents/1/");
  });

  it("should fetch lists of pages, images and documents", async () => {
    const resp = {
      meta: { total_count: 1 },
      items: [{ id: 1 }],
    };
    global.fetch = jest
      .fn()
      .mockImplementation(() => Promise.resolve(jsonResponse(resp)));

    await expect(v2Client.fetchPages(queries)).resolves.toEqual(resp);
    expect(lastUrl()).toContain("/pages/?");
    await expect(v2Client.fetchImages(queries)).resolves.toEqual(resp);
    expect(lastUrl()).toContain("/images/?");
    await expect(v2Client.fetchDocuments(queries)).resolves.toEqual(resp);
    expect(lastUrl()).toContain("/documents/?");
  });

  it("should use medias on v2 and media on v3", async () => {
    global.fetch = jest
      .fn()
      .mockImplementation(() =>
        Promise.resolve(jsonResponse({ items: [], count: 0 }))
      );

    await v2Client.fetchMedias({ limit: 2 });
    expect(lastUrl()).toContain("/api/cms/v2/medias/?limit=2");

    const v3Client = new CMSClient({ baseURL, apiPath: "/api/cms/v3" });
    await v3Client.fetchMedias({ limit: 2 });
    expect(lastUrl()).toContain("/api/cms/v3/media/?limit=2");
  });

  it("should construct the URL for a media item based on its type", () => {
    const imageMedia: CMSMediaMeta = {
      type: "wagtailimages.Image",
      detail_url: "https://demo.traleor.com/api/cms/v2/images/2/",
      download_url: "/images/1/image.jpg",
    };
    const documentMedia = {
      type: "wagtaildocs.Document",
      detail_url: "https://demo.traleor.com/api/cms/v2/documents/2/",
      download_url: "https://demo.traleor.com/docs/2/document.pdf",
    };

    expect(v2Client.getMediaSrc(imageMedia)).toBe(
      "https://cdn.traleor.com/images/1/image.jpg"
    );
    expect(v2Client.getMediaSrc(documentMedia)).toBe(
      "https://cdn.traleor.com/docs/2/document.pdf"
    );
    expect(
      v2Client.getMediaSrc({
        type: "wagtailimages.Image",
        detail_url: "",
        download_url: "",
      })
    ).toBe("https://cdn.traleor.com");
  });

  it("returns Media not found for missing media", async () => {
    global.fetch = jest
      .fn()
      .mockImplementation(() =>
        Promise.resolve(jsonResponse({ detail: "missing" }, 404))
      );

    await expect(v2Client.fetchMedia(9)).resolves.toMatchObject({
      message: "Media not found",
    });
  });
});

describe("CMSClient v3 SDK", () => {
  const client = new CMSClient({
    baseURL: "https://demo.traleor.com",
    apiPath: "/api/cms/v3",
    token: "wagtail_test",
    headers: { "Traleor-Api-Key": "tenant-key" },
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("sends tenant and bearer headers", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue(jsonResponse({ count: 0, items: [] }));

    await client.pages.list({ limit: 1 });
    const init = (global.fetch as jest.Mock).mock.calls[0][1];
    const sent = new Headers(init.headers);
    expect(sent.get("Traleor-Api-Key")).toBe("tenant-key");
    expect(sent.get("Authorization")).toBe("Bearer wagtail_test");
  });

  it("creates, updates and deletes pages", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(jsonResponse({ id: 3, title: "Example" }, 201))
      .mockResolvedValueOnce(jsonResponse({ id: 3, title: "Updated" }))
      .mockResolvedValueOnce(jsonResponse(null, 204));

    await client.pages.create({
      meta: { type: "blog.BlogPage", parent_id: 1, action: "publish" },
      title: "Example",
    });
    expect((global.fetch as jest.Mock).mock.calls[0][0]).toBe(
      "https://demo.traleor.com/api/cms/v3/pages/"
    );
    expect((global.fetch as jest.Mock).mock.calls[0][1].method).toBe("POST");

    await client.pages.update(3, { title: "Updated" });
    expect((global.fetch as jest.Mock).mock.calls[1][1].method).toBe("PATCH");

    await expect(client.pages.delete(3)).resolves.toBeUndefined();
    expect((global.fetch as jest.Mock).mock.calls[2][1].method).toBe("DELETE");
  });

  it("uploads images as multipart form data", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue(jsonResponse({ id: 4, title: "Hero" }, 201));

    const file = new Blob(["img"], { type: "image/png" });
    await client.images.create({ file, title: "Hero" });

    const [, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(init.method).toBe("POST");
    expect(init.body).toBeInstanceOf(FormData);
    expect((init.body as FormData).get("title")).toBe("Hero");
  });

  it("creates media against the audio or video path", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue(jsonResponse({ id: 5, title: "Clip" }, 201));

    await client.media.create("video", {
      file: new Blob(["vid"], { type: "video/mp4" }),
      title: "Clip",
    });

    expect(lastUrl()).toBe("https://demo.traleor.com/api/cms/v3/media/video/");
  });

  it("covers snippets, redirects, sites, locales, schema and whoami", async () => {
    global.fetch = jest.fn().mockImplementation((url: string) => {
      if (String(url).includes("/whoami/")) {
        return Promise.resolve(
          jsonResponse({
            user: { id: "1", username: "editor" },
            profile: { avatar_url: null },
            groups: [],
          })
        );
      }
      return Promise.resolve(jsonResponse({ count: 0, items: [], types: [] }));
    });

    await client.snippets.list("cms.People", { locale: "en" });
    expect(lastUrl()).toContain("/snippets/cms.People/?locale=en");

    await client.redirects.find({ html_path: "/old/" });
    expect(lastUrl()).toContain("/redirects/find/?html_path=%2Fold%2F");

    await client.sites.list();
    expect(lastUrl()).toContain("/sites/");

    await client.locales.list();
    expect(lastUrl()).toContain("/locales/");

    await client.schema.list();
    expect(lastUrl()).toContain("/schema/");

    await expect(client.whoami()).resolves.toMatchObject({
      user: { username: "editor" },
    });
  });

  it("runs page actions, revisions and workflow endpoints", async () => {
    global.fetch = jest
      .fn()
      .mockImplementation(() =>
        Promise.resolve(jsonResponse({ id: 8, title: "Published" }))
      );

    await client.pages.find({ html_path: "/blog/example/" });
    expect(lastUrl()).toContain("/pages/find/?html_path=%2Fblog%2Fexample%2F");

    await client.pages.publish(8);
    expect(lastUrl()).toContain("/pages/8/actions/publish/");

    await client.pages.revisions.list(8);
    expect(lastUrl()).toContain("/pages/8/revisions/");

    await client.pages.workflow.submit(8);
    expect(lastUrl()).toContain("/pages/8/actions/workflow/submit/");
  });

  it("covers remaining page, snippet, media and admin resource methods", async () => {
    global.fetch = jest.fn().mockImplementation((_url: string, init?: RequestInit) => {
      if (init?.method === "DELETE") {
        return Promise.resolve(jsonResponse(null, 204));
      }
      return Promise.resolve(jsonResponse({ id: 1, title: "Item", items: [], count: 0 }));
    });

    await client.fetchMedia(5);
    expect(lastUrl()).toContain("/media/5/");

    await client.pages.unpublish(8, { recursive: true });
    await client.pages.copy(8, { destination_id: 2 });
    await client.pages.move(8, { destination_id: 2, position: "last-child" });
    await client.pages.revert(8, { revision_id: 4 });
    await client.pages.createAlias(8);
    await client.pages.convertAlias(8);
    await client.pages.copyForTranslation(8, { locale: "fr" });
    await client.pages.revisions.get(8, 4);
    await client.pages.workflow.get(8);
    await client.pages.workflow.history(8);
    await client.pages.workflow.approve(8, { comment: "ok" });
    await client.pages.workflow.reject(8);
    await client.pages.workflow.resume(8);
    await client.pages.workflow.cancel(8);

    await client.images.update(4, { title: "Renamed" });
    await client.images.delete(4);
    await client.documents.create({
      file: new Blob(["doc"], { type: "application/pdf" }),
      title: "Policy",
    });
    await client.documents.update(7, { title: "Policy v2" });
    await client.documents.delete(7);
    await client.media.update(5, { title: "Clip" });
    await client.media.delete(5);

    await client.snippets.get("cms.People", 12);
    await client.snippets.create("cms.People", { first_name: "Ada" });
    await client.snippets.update("cms.People", 12, { first_name: "Ada" });
    await client.snippets.publish("cms.People", 12);
    await client.snippets.unpublish("cms.People", 12);
    await client.snippets.revert("cms.People", 12, { revision_id: 3 });
    await client.snippets.copyForTranslation("cms.People", 12, { locale: "fr" });
    await client.snippets.revisions.list("cms.People", 12);
    await client.snippets.revisions.get("cms.People", 12, 3);
    await client.snippets.workflow.get("cms.People", 12);
    await client.snippets.workflow.history("cms.People", 12);
    await client.snippets.workflow.submit("cms.People", 12);
    await client.snippets.workflow.approve("cms.People", 12);
    await client.snippets.workflow.reject("cms.People", 12);
    await client.snippets.workflow.resume("cms.People", 12);
    await client.snippets.workflow.cancel("cms.People", 12);
    await client.snippets.delete("cms.People", 12);

    await client.redirects.list();
    await client.redirects.get(1);
    await client.redirects.create({
      old_path: "/old/",
      redirect_page_id: 9,
      site_id: 1,
    });
    await client.redirects.update(1, { old_path: "/older/" });
    await client.redirects.delete(1);

    await client.sites.get(1);
    await client.sites.create({ hostname: "example.com", root_page_id: 1 });
    await client.sites.update(1, { hostname: "www.example.com", root_page_id: 1 });
    await client.sites.delete(1);

    await client.locales.get(1);
    await client.locales.create({ language_code: "fr" });
    await client.locales.update(1, { language_code: "de" });
    await client.locales.delete(1);

    await client.schema.get("blog.BlogPage");
    expect(lastUrl()).toContain("/schema/blog.BlogPage/");
  });

  it("rejects writes and v3-only reads in v2 mode", async () => {
    const v2 = new CMSClient({
      baseURL: "https://demo.traleor.com",
      apiPath: "/api/cms/v2",
    });

    await expect(
      v2.pages.create({
        meta: { type: "blog.BlogPage", parent_id: 1 },
        title: "Nope",
      })
    ).rejects.toThrow("pages.create requires API v3");
    await expect(v2.snippets.list("cms.People")).rejects.toThrow(
      "snippets.list requires API v3"
    );
    await expect(v2.whoami()).rejects.toThrow("whoami requires API v3");
  });
});
