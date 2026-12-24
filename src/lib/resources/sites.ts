import {
  CMSContents,
  CMSQueries,
  CMSSite,
  RequestOptions,
  SiteInputPayload,
} from "@/types";
import { apiRequest, assertV3, RequestContext } from "../request";

export function createSitesResource(ctx: RequestContext) {
  return {
    list: async (
      queries?: CMSQueries,
      options?: RequestOptions
    ): Promise<CMSContents<CMSSite>> => {
      assertV3(ctx, "sites.list");
      return apiRequest(ctx, "GET", "sites", { queries, ...options });
    },
    get: async (id: number, options?: RequestOptions): Promise<CMSSite> => {
      assertV3(ctx, "sites.get");
      return apiRequest(ctx, "GET", `sites/${id}`, options);
    },
    create: async (
      payload: SiteInputPayload,
      options?: RequestOptions
    ): Promise<CMSSite> => {
      assertV3(ctx, "sites.create");
      return apiRequest(ctx, "POST", "sites", { body: payload, ...options });
    },
    update: async (
      id: number,
      payload: SiteInputPayload,
      options?: RequestOptions
    ): Promise<CMSSite> => {
      assertV3(ctx, "sites.update");
      return apiRequest(ctx, "PUT", `sites/${id}`, {
        body: payload,
        ...options,
      });
    },
    delete: async (id: number, options?: RequestOptions): Promise<void> => {
      assertV3(ctx, "sites.delete");
      return apiRequest(ctx, "DELETE", `sites/${id}`, options);
    },
  };
}

export type SitesResource = ReturnType<typeof createSitesResource>;
