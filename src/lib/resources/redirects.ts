import {
  CMSContents,
  CMSQueries,
  CMSRedirect,
  RedirectFindQueries,
  RedirectInputPayload,
  RequestOptions,
} from "@/types";
import { apiRequest, assertV3, RequestContext } from "../request";

function toRedirectBody(payload: RedirectInputPayload): Record<string, unknown> {
  const body: Record<string, unknown> = { ...payload };
  if (body.site === undefined && payload.site_id !== undefined) {
    body.site = payload.site_id;
  }
  delete body.site_id;
  return body;
}

export function createRedirectsResource(ctx: RequestContext) {
  return {
    list: async (
      queries?: CMSQueries,
      options?: RequestOptions
    ): Promise<CMSContents<CMSRedirect>> => {
      assertV3(ctx, "redirects.list");
      return apiRequest(ctx, "GET", "redirects", { queries, ...options });
    },
    find: async (
      queries: RedirectFindQueries,
      options?: RequestOptions
    ): Promise<CMSRedirect> => {
      assertV3(ctx, "redirects.find");
      return apiRequest(ctx, "GET", "redirects/find", {
        queries: queries as CMSQueries,
        ...options,
      });
    },
    get: async (id: number, options?: RequestOptions): Promise<CMSRedirect> => {
      assertV3(ctx, "redirects.get");
      return apiRequest(ctx, "GET", `redirects/${id}`, options);
    },
    create: async (
      payload: RedirectInputPayload,
      options?: RequestOptions
    ): Promise<CMSRedirect> => {
      assertV3(ctx, "redirects.create");
      return apiRequest(ctx, "POST", "redirects", {
        body: toRedirectBody(payload),
        ...options,
      });
    },
    update: async (
      id: number,
      payload: RedirectInputPayload,
      options?: RequestOptions
    ): Promise<CMSRedirect> => {
      assertV3(ctx, "redirects.update");
      return apiRequest(ctx, "PUT", `redirects/${id}`, {
        body: toRedirectBody(payload),
        ...options,
      });
    },
    delete: async (id: number, options?: RequestOptions): Promise<void> => {
      assertV3(ctx, "redirects.delete");
      return apiRequest(ctx, "DELETE", `redirects/${id}`, options);
    },
  };
}

export type RedirectsResource = ReturnType<typeof createRedirectsResource>;
