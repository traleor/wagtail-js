import {
  ApiVersion,
  ClientOptions,
  CMSQueries,
  RequestOptions,
} from "@/types";
import { buildQueryString, normalizeQueries } from "@/utils";
import { fetchRequest, HttpMethod } from "./fetch";
import { requireV3, resolveApiPath, resolveApiVersion } from "./version";

export interface RequestContext {
  baseURL: string;
  apiPath: string;
  apiVersion: ApiVersion;
  headers: HeadersInit;
  cache: RequestCache;
}

function mergeHeaders(
  base?: HeadersInit,
  extra?: HeadersInit,
  token?: string
): HeadersInit {
  const headers = new Headers(base);
  if (extra) {
    new Headers(extra).forEach((value, key) => {
      headers.set(key, value);
    });
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return headers;
}

export function createRequestContext(options: ClientOptions): RequestContext {
  const apiVersion = resolveApiVersion(options);
  const apiPath = resolveApiPath(options, apiVersion);
  return {
    baseURL: options.baseURL,
    apiPath,
    apiVersion,
    headers: mergeHeaders(options.headers, undefined, options.token),
    cache: options.cache || "force-cache",
  };
}

function isPagesListPath(path: string): boolean {
  return path === "pages";
}

export function validateQueries(
  path: string,
  queries: CMSQueries | undefined,
  version: ApiVersion
): void {
  if (!queries) {
    return;
  }

  const order = queries.order;
  const isRandom =
    order === "random" || (Array.isArray(order) && order.includes("random"));
  if (isRandom && queries.offset) {
    throw new Error(
      "Random ordering with offset is not supported. Please remove either the 'order' or 'offset' query."
    );
  }

  if (version === 3 && queries.limit !== undefined && queries.limit < 1) {
    throw new Error("limit must be greater than or equal to 1.");
  }

  const descendant = queries.descendant_of ?? queries.decendant_of;
  if (
    (queries.child_of || queries.ancestor_of || descendant) &&
    !isPagesListPath(path)
  ) {
    throw new Error(
      "Filtering by tree position is supported only for pages. Please remove the 'child_of', 'ancestor_of' or 'descendant_of' query."
    );
  }
}

export function buildApiUrl(
  ctx: RequestContext,
  path: string,
  queries?: CMSQueries
): string {
  const normalizedPath = path.replace(/^\/+|\/+$/g, "");
  const query = buildQueryString(
    normalizeQueries(queries, ctx.apiVersion),
    ctx.apiVersion
  );
  const suffix = query ? `?${query}` : "";
  return `${ctx.baseURL}${ctx.apiPath}/${normalizedPath}/${suffix}`;
}

export async function apiRequest<T>(
  ctx: RequestContext,
  method: HttpMethod,
  path: string,
  options: RequestOptions & {
    queries?: CMSQueries;
    body?: unknown;
  } = {}
): Promise<T> {
  validateQueries(path, options.queries, ctx.apiVersion);
  const url = buildApiUrl(ctx, path, options.queries);
  const headers = mergeHeaders(ctx.headers, options.headers);
  return (await fetchRequest(
    method,
    url,
    options.body,
    headers,
    options.cache || ctx.cache
  )) as T;
}

export function assertV3(ctx: RequestContext, feature: string): void {
  requireV3(ctx.apiVersion, feature);
}

export function guardV3<Args extends unknown[], Result>(
  ctx: RequestContext,
  feature: string,
  fn: (...args: Args) => Promise<Result>
): (...args: Args) => Promise<Result> {
  return async (...args: Args) => {
    assertV3(ctx, feature);
    return fn(...args);
  };
}
