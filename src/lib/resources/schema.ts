import { RequestOptions, SchemaDetail, SchemaList } from "@/types";
import { apiRequest, assertV3, RequestContext } from "../request";

export function createSchemaResource(ctx: RequestContext) {
  return {
    list: async (options?: RequestOptions): Promise<SchemaList> => {
      assertV3(ctx, "schema.list");
      return apiRequest(ctx, "GET", "schema", options);
    },
    get: async (
      typeName: string,
      options?: RequestOptions
    ): Promise<SchemaDetail> => {
      assertV3(ctx, "schema.get");
      return apiRequest(
        ctx,
        "GET",
        `schema/${encodeURIComponent(typeName)}`,
        options
      );
    },
  };
}

export type SchemaResource = ReturnType<typeof createSchemaResource>;
