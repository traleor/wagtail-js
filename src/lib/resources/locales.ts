import {
  CMSContents,
  CMSLocale,
  CMSQueries,
  LocaleInputPayload,
  RequestOptions,
} from "@/types";
import { apiRequest, assertV3, RequestContext } from "../request";

export function createLocalesResource(ctx: RequestContext) {
  return {
    list: async (
      queries?: CMSQueries,
      options?: RequestOptions
    ): Promise<CMSContents<CMSLocale>> => {
      assertV3(ctx, "locales.list");
      return apiRequest(ctx, "GET", "locales", { queries, ...options });
    },
    get: async (id: number, options?: RequestOptions): Promise<CMSLocale> => {
      assertV3(ctx, "locales.get");
      return apiRequest(ctx, "GET", `locales/${id}`, options);
    },
    create: async (
      payload: LocaleInputPayload,
      options?: RequestOptions
    ): Promise<CMSLocale> => {
      assertV3(ctx, "locales.create");
      return apiRequest(ctx, "POST", "locales", { body: payload, ...options });
    },
    update: async (
      id: number,
      payload: LocaleInputPayload,
      options?: RequestOptions
    ): Promise<CMSLocale> => {
      assertV3(ctx, "locales.update");
      return apiRequest(ctx, "PUT", `locales/${id}`, {
        body: payload,
        ...options,
      });
    },
    delete: async (id: number, options?: RequestOptions): Promise<void> => {
      assertV3(ctx, "locales.delete");
      return apiRequest(ctx, "DELETE", `locales/${id}`, options);
    },
  };
}

export type LocalesResource = ReturnType<typeof createLocalesResource>;
