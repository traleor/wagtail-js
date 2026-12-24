import { fetchRequest, FetchError } from "./fetch";

function jsonResponse(
  data: unknown,
  status = 200,
  contentType = "application/json"
) {
  return new Response(status === 204 ? null : JSON.stringify(data), {
    status,
    headers: { "Content-Type": contentType },
  });
}

describe("fetchRequest", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("should make a successful GET request", async () => {
    global.fetch = jest.fn().mockResolvedValue(jsonResponse({ message: "Success" }));

    const response = await fetchRequest("GET", "https://example.com/api", null);

    expect(response).toEqual({ message: "Success" });
  });

  it("should parse problem+json errors", async () => {
    global.fetch = jest.fn().mockResolvedValue(
      jsonResponse(
        {
          type: "about:blank",
          title: "Unauthorized",
          status: 401,
          detail: "Missing API key",
        },
        401,
        "application/problem+json"
      )
    );

    await expect(
      fetchRequest("GET", "https://example.com/api", null)
    ).rejects.toMatchObject({
      code: "REQUEST_FAILED",
      status: 401,
      message: "Missing API key",
    });
  });

  it("should return undefined for 204 responses", async () => {
    global.fetch = jest.fn().mockResolvedValue(jsonResponse(null, 204));

    await expect(
      fetchRequest("DELETE", "https://example.com/api/pages/1/", null)
    ).resolves.toBeUndefined();
  });

  it("should send JSON bodies with Content-Type", async () => {
    global.fetch = jest.fn().mockResolvedValue(jsonResponse({ id: 1 }));

    await fetchRequest("POST", "https://example.com/api/pages/", {
      title: "Example",
    });

    const [, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ title: "Example" }));
    expect(new Headers(init.headers).get("Content-Type")).toBe(
      "application/json"
    );
  });

  it("should send FormData without forcing Content-Type", async () => {
    global.fetch = jest.fn().mockResolvedValue(jsonResponse({ id: 2 }));
    const formData = new FormData();
    formData.append("title", "Hero");

    await fetchRequest("POST", "https://example.com/api/images/", formData);

    const [, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(init.body).toBe(formData);
    expect(new Headers(init.headers).get("Content-Type")).toBeNull();
  });

  it("should handle an unexpected error", async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error("Unexpected error"));

    await expect(
      fetchRequest("GET", "https://example.com/api", null)
    ).rejects.toMatchObject({
      code: "UNEXPECTED_ERROR",
    });
    await expect(
      fetchRequest("GET", "https://example.com/api", null)
    ).rejects.toBeInstanceOf(FetchError);
  });
});
