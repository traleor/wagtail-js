import {
  CMSContent,
  CMSContents,
  CMSQueries,
  DocumentUpdatePayload,
  DocumentUploadPayload,
  ImageUpdatePayload,
  ImageUploadPayload,
  MediaUpdatePayload,
  MediaUploadPayload,
  RequestOptions,
} from "@/types";
import { toFormData } from "@/utils";
import { apiRequest, assertV3, RequestContext } from "../request";

type UploadPayload =
  | ImageUploadPayload
  | DocumentUploadPayload
  | MediaUploadPayload
  | FormData;

function createCollectionResource(
  ctx: RequestContext,
  collection: "images" | "documents" | "media"
) {
  const listPath =
    collection === "media" && ctx.apiVersion === 2 ? "medias" : collection;

  const list = (
    queries?: CMSQueries,
    options?: RequestOptions
  ): Promise<CMSContents> =>
    apiRequest(ctx, "GET", listPath, { queries, ...options });

  const get = (
    id: number,
    queries?: CMSQueries,
    options?: RequestOptions
  ): Promise<CMSContent> =>
    apiRequest(ctx, "GET", `${listPath}/${id}`, { queries, ...options });

  const create = async (
    payload: UploadPayload,
    options?: RequestOptions & { mediaType?: "audio" | "video" }
  ): Promise<CMSContent> => {
    assertV3(ctx, `${collection}.create`);
    const createPath =
      collection === "media"
        ? `media/${options?.mediaType || "audio"}`
        : collection;
    const { mediaType: _mediaType, ...requestOptions } = options || {};
    return apiRequest(ctx, "POST", createPath, {
      body: toFormData(payload as Record<string, unknown> | FormData),
      ...requestOptions,
    });
  };

  const update = async (
    id: number,
    payload: ImageUpdatePayload | DocumentUpdatePayload | MediaUpdatePayload,
    options?: RequestOptions
  ): Promise<CMSContent> => {
    assertV3(ctx, `${collection}.update`);
    return apiRequest(ctx, "PATCH", `${listPath}/${id}`, {
      body: payload,
      ...options,
    });
  };

  const remove = async (
    id: number,
    options?: RequestOptions
  ): Promise<void> => {
    assertV3(ctx, `${collection}.delete`);
    return apiRequest(ctx, "DELETE", `${listPath}/${id}`, options);
  };

  return { list, get, create, update, delete: remove };
}

export function createImagesResource(ctx: RequestContext) {
  return createCollectionResource(ctx, "images");
}

export function createDocumentsResource(ctx: RequestContext) {
  return createCollectionResource(ctx, "documents");
}

export function createMediaResource(ctx: RequestContext) {
  const resource = createCollectionResource(ctx, "media");
  return {
    ...resource,
    create: (
      mediaType: "audio" | "video",
      payload: MediaUploadPayload | FormData,
      options?: RequestOptions
    ) => resource.create(payload, { ...options, mediaType }),
  };
}

export type ImagesResource = ReturnType<typeof createImagesResource>;
export type DocumentsResource = ReturnType<typeof createDocumentsResource>;
export type MediaResource = ReturnType<typeof createMediaResource>;
