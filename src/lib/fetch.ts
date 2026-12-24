import { ProblemDetail } from "@/types";

export class FetchError extends Error {
  constructor(
    message: string,
    public code: string,
    public status?: number,
    public body?: unknown
  ) {
    super(message);
    this.name = "FetchError";
  }
}

export type HttpMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "DELETE"
  | "PATCH"
  | "HEAD";

function isFormData(data: unknown): data is FormData {
  return typeof FormData !== "undefined" && data instanceof FormData;
}

function headersToObject(headers?: HeadersInit): Record<string, string> {
  const result: Record<string, string> = {};
  if (!headers) {
    return result;
  }
  new Headers(headers).forEach((value, key) => {
    result[key] = value;
  });
  return result;
}

function hasHeader(headers: Record<string, string>, name: string): boolean {
  const target = name.toLowerCase();
  return Object.keys(headers).some((key) => key.toLowerCase() === target);
}

async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204 || response.status === 205) {
    return undefined;
  }

  const contentType = response.headers?.get?.("content-type") || "";
  const text =
    typeof response.text === "function" ? await response.text() : "";

  if (!text) {
    if (typeof response.json === "function" && !contentType) {
      try {
        return await response.json();
      } catch {
        return undefined;
      }
    }
    return undefined;
  }

  if (
    contentType.includes("application/json") ||
    contentType.includes("application/problem+json") ||
    text.startsWith("{") ||
    text.startsWith("[")
  ) {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }

  if (typeof response.json === "function" && !contentType) {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }

  return text;
}

function problemMessage(status: number, body: unknown): string {
  if (body && typeof body === "object") {
    const problem = body as Partial<ProblemDetail> & { message?: string };
    if (problem.detail) {
      return problem.detail;
    }
    if (problem.title) {
      return problem.title;
    }
    if (problem.message) {
      return problem.message;
    }
  }
  if (typeof body === "string" && body) {
    return body;
  }
  return `Request failed with status ${status}`;
}

/**
 * Performs an HTTP request using the Fetch API and handles response and error cases.
 */
export const fetchRequest = async (
  method: HttpMethod,
  url: RequestInfo | URL,
  data?: unknown,
  headers?: HeadersInit,
  cache: RequestCache = "force-cache"
): Promise<any> => {
  try {
    const requestHeaders = headersToObject(headers);
    const init: RequestInit = {
      cache,
      method,
      headers: requestHeaders,
    };

    if (method !== "GET" && method !== "HEAD" && data !== undefined && data !== null) {
      if (isFormData(data)) {
        init.body = data;
      } else {
        if (!hasHeader(requestHeaders, "content-type")) {
          requestHeaders["Content-Type"] = "application/json";
        }
        init.body = JSON.stringify(data);
        init.headers = requestHeaders;
      }
    }

    const response = await fetch(url, init);

    if (!response.ok) {
      let body: unknown;
      try {
        body = await parseResponseBody(response);
      } catch {
        body = undefined;
      }
      const status = response.status ?? 0;
      throw new FetchError(
        problemMessage(status, body),
        "REQUEST_FAILED",
        status,
        body
      );
    }

    if (response.status === 204 || response.status === 205) {
      return undefined;
    }

    // Older tests mock `{ ok, json }` without text(). Prefer json() when text is absent.
    if (typeof response.text !== "function" && typeof response.json === "function") {
      return await response.json();
    }

    return await parseResponseBody(response);
  } catch (error) {
    if (error instanceof FetchError) {
      throw error;
    }

    throw new FetchError("An unexpected error occurred", "UNEXPECTED_ERROR");
  }
};
