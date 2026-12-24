import {
  CMSContent,
  CMSContents,
  CMSQueries,
  PageCopyForTranslationPayload,
  PageCopyPayload,
  PageCreateAliasPayload,
  PageCreatePayload,
  PageFindQueries,
  PageMovePayload,
  PageRevertPayload,
  PageUnpublishPayload,
  PageUpdatePayload,
  RequestOptions,
  RevisionQueries,
  CMSRevision,
  CMSRevisionDetail,
  WorkflowState,
  WorkflowStatus,
  WorkflowTaskActionPayload,
} from "@/types";
import { pickDetailQueries } from "@/utils";
import { apiRequest, assertV3, guardV3, RequestContext } from "../request";

export function createPagesResource(ctx: RequestContext) {
  const list = (
    queries?: CMSQueries,
    options?: RequestOptions
  ): Promise<CMSContents> =>
    apiRequest(ctx, "GET", "pages", { queries, ...options });

  const get = (
    id: number,
    queries?: CMSQueries,
    options?: RequestOptions
  ): Promise<CMSContent> =>
    apiRequest(ctx, "GET", `pages/${id}`, {
      queries:
        ctx.apiVersion === 3 ? pickDetailQueries(queries) : queries,
      ...options,
    });

  const find = guardV3(
    ctx,
    "pages.find",
    (
      queries: PageFindQueries,
      options?: RequestOptions
    ): Promise<CMSContent> =>
      apiRequest(ctx, "GET", "pages/find", {
        queries: queries as CMSQueries,
        ...options,
      })
  );

  const create = guardV3(
    ctx,
    "pages.create",
    (
      payload: PageCreatePayload,
      options?: RequestOptions
    ): Promise<CMSContent> =>
      apiRequest(ctx, "POST", "pages", { body: payload, ...options })
  );

  const update = guardV3(
    ctx,
    "pages.update",
    (
      id: number,
      payload: PageUpdatePayload,
      options?: RequestOptions
    ): Promise<CMSContent> =>
      apiRequest(ctx, "PATCH", `pages/${id}`, {
        body: payload,
        ...options,
      })
  );

  const remove = guardV3(
    ctx,
    "pages.delete",
    (id: number, options?: RequestOptions): Promise<void> =>
      apiRequest(ctx, "DELETE", `pages/${id}`, options)
  );

  const action = <T>(
    id: number,
    name: string,
    body?: unknown,
    options?: RequestOptions
  ): Promise<T> =>
    guardV3(ctx, `pages.${name}`, () =>
      apiRequest<T>(ctx, "POST", `pages/${id}/actions/${name}`, {
        body,
        ...options,
      })
    )();

  return {
    list,
    get,
    find,
    create,
    update,
    delete: remove,
    revisions: {
      list: async (
        id: number,
        queries?: RevisionQueries,
        options?: RequestOptions
      ): Promise<CMSContents<CMSRevision>> => {
        assertV3(ctx, "pages.revisions");
        return apiRequest(ctx, "GET", `pages/${id}/revisions`, {
          queries: queries as CMSQueries,
          ...options,
        });
      },
      get: async (
        id: number,
        revisionId: number,
        options?: RequestOptions
      ): Promise<CMSRevisionDetail> => {
        assertV3(ctx, "pages.revisions");
        return apiRequest(
          ctx,
          "GET",
          `pages/${id}/revisions/${revisionId}`,
          options
        );
      },
    },
    workflow: {
      get: async (
        id: number,
        options?: RequestOptions
      ): Promise<WorkflowStatus> => {
        assertV3(ctx, "pages.workflow");
        return apiRequest(ctx, "GET", `pages/${id}/workflow`, options);
      },
      history: async (
        id: number,
        queries?: CMSQueries,
        options?: RequestOptions
      ): Promise<CMSContents<WorkflowState>> => {
        assertV3(ctx, "pages.workflow");
        return apiRequest(ctx, "GET", `pages/${id}/workflow/history`, {
          queries,
          ...options,
        });
      },
      submit: (id: number, options?: RequestOptions) =>
        action<WorkflowStatus>(id, "workflow/submit", undefined, options),
      approve: (
        id: number,
        payload?: WorkflowTaskActionPayload,
        options?: RequestOptions
      ) => action<WorkflowStatus>(id, "workflow/approve", payload, options),
      reject: (
        id: number,
        payload?: WorkflowTaskActionPayload,
        options?: RequestOptions
      ) => action<WorkflowStatus>(id, "workflow/reject", payload, options),
      resume: (id: number, options?: RequestOptions) =>
        action<WorkflowStatus>(id, "workflow/resume", undefined, options),
      cancel: (id: number, options?: RequestOptions) =>
        action<WorkflowStatus>(id, "workflow/cancel", undefined, options),
    },
    publish: (id: number, options?: RequestOptions) =>
      action<CMSContent>(id, "publish", undefined, options),
    unpublish: (
      id: number,
      payload?: PageUnpublishPayload,
      options?: RequestOptions
    ) => action<CMSContent>(id, "unpublish", payload, options),
    copy: (
      id: number,
      payload?: PageCopyPayload,
      options?: RequestOptions
    ) => action<CMSContent>(id, "copy", payload, options),
    move: (id: number, payload: PageMovePayload, options?: RequestOptions) =>
      action<CMSContent>(id, "move", payload, options),
    revert: (
      id: number,
      payload: PageRevertPayload,
      options?: RequestOptions
    ) => action<CMSContent>(id, "revert", payload, options),
    createAlias: (
      id: number,
      payload?: PageCreateAliasPayload,
      options?: RequestOptions
    ) => action<CMSContent>(id, "create_alias", payload, options),
    convertAlias: (id: number, options?: RequestOptions) =>
      action<CMSContent>(id, "convert_alias", undefined, options),
    copyForTranslation: (
      id: number,
      payload: PageCopyForTranslationPayload,
      options?: RequestOptions
    ) => action<CMSContent>(id, "copy_for_translation", payload, options),
  };
}

export type PagesResource = ReturnType<typeof createPagesResource>;
