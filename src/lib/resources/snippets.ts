import {
  CMSContent,
  CMSContents,
  CMSQueries,
  CMSRevision,
  CMSRevisionDetail,
  RequestOptions,
  RevisionQueries,
  SnippetCopyForTranslationPayload,
  SnippetCreatePayload,
  SnippetUpdatePayload,
  WorkflowState,
  WorkflowStatus,
  WorkflowTaskActionPayload,
} from "@/types";
import { apiRequest, assertV3, RequestContext } from "../request";

function snippetPath(type: string, pk?: string | number): string {
  const encodedType = encodeURIComponent(type);
  if (pk === undefined) {
    return `snippets/${encodedType}`;
  }
  return `snippets/${encodedType}/${encodeURIComponent(String(pk))}`;
}

export function createSnippetsResource(ctx: RequestContext) {
  const ensureV3 = (feature: string) => assertV3(ctx, feature);

  const action = async <T>(
    type: string,
    pk: string | number,
    name: string,
    body?: unknown,
    options?: RequestOptions
  ): Promise<T> => {
    ensureV3(`snippets.${name}`);
    return apiRequest(
      ctx,
      "POST",
      `${snippetPath(type, pk)}/actions/${name}`,
      { body, ...options }
    );
  };

  return {
    list: async (
      type: string,
      queries?: CMSQueries,
      options?: RequestOptions
    ): Promise<CMSContents<CMSContent>> => {
      ensureV3("snippets.list");
      return apiRequest(ctx, "GET", snippetPath(type), { queries, ...options });
    },
    get: async (
      type: string,
      pk: string | number,
      queries?: CMSQueries,
      options?: RequestOptions
    ): Promise<CMSContent> => {
      ensureV3("snippets.get");
      return apiRequest(ctx, "GET", snippetPath(type, pk), {
        queries,
        ...options,
      });
    },
    create: async (
      type: string,
      payload: SnippetCreatePayload,
      options?: RequestOptions
    ): Promise<CMSContent> => {
      ensureV3("snippets.create");
      return apiRequest(ctx, "POST", snippetPath(type), {
        body: payload,
        ...options,
      });
    },
    update: async (
      type: string,
      pk: string | number,
      payload: SnippetUpdatePayload,
      options?: RequestOptions
    ): Promise<CMSContent> => {
      ensureV3("snippets.update");
      return apiRequest(ctx, "PATCH", snippetPath(type, pk), {
        body: payload,
        ...options,
      });
    },
    delete: async (
      type: string,
      pk: string | number,
      options?: RequestOptions
    ): Promise<void> => {
      ensureV3("snippets.delete");
      return apiRequest(ctx, "DELETE", snippetPath(type, pk), options);
    },
    revisions: {
      list: async (
        type: string,
        pk: string | number,
        queries?: RevisionQueries,
        options?: RequestOptions
      ): Promise<CMSContents<CMSRevision>> => {
        ensureV3("snippets.revisions");
        return apiRequest(ctx, "GET", `${snippetPath(type, pk)}/revisions`, {
          queries: queries as CMSQueries,
          ...options,
        });
      },
      get: async (
        type: string,
        pk: string | number,
        revisionId: number,
        options?: RequestOptions
      ): Promise<CMSRevisionDetail> => {
        ensureV3("snippets.revisions");
        return apiRequest(
          ctx,
          "GET",
          `${snippetPath(type, pk)}/revisions/${revisionId}`,
          options
        );
      },
    },
    workflow: {
      get: async (
        type: string,
        pk: string | number,
        options?: RequestOptions
      ): Promise<WorkflowStatus> => {
        ensureV3("snippets.workflow");
        return apiRequest(
          ctx,
          "GET",
          `${snippetPath(type, pk)}/workflow`,
          options
        );
      },
      history: async (
        type: string,
        pk: string | number,
        queries?: CMSQueries,
        options?: RequestOptions
      ): Promise<CMSContents<WorkflowState>> => {
        ensureV3("snippets.workflow");
        return apiRequest(
          ctx,
          "GET",
          `${snippetPath(type, pk)}/workflow/history`,
          { queries, ...options }
        );
      },
      submit: (
        type: string,
        pk: string | number,
        options?: RequestOptions
      ) => action<WorkflowStatus>(type, pk, "workflow/submit", undefined, options),
      approve: (
        type: string,
        pk: string | number,
        payload?: WorkflowTaskActionPayload,
        options?: RequestOptions
      ) => action<WorkflowStatus>(type, pk, "workflow/approve", payload, options),
      reject: (
        type: string,
        pk: string | number,
        payload?: WorkflowTaskActionPayload,
        options?: RequestOptions
      ) => action<WorkflowStatus>(type, pk, "workflow/reject", payload, options),
      resume: (
        type: string,
        pk: string | number,
        options?: RequestOptions
      ) => action<WorkflowStatus>(type, pk, "workflow/resume", undefined, options),
      cancel: (
        type: string,
        pk: string | number,
        options?: RequestOptions
      ) => action<WorkflowStatus>(type, pk, "workflow/cancel", undefined, options),
    },
    publish: (type: string, pk: string | number, options?: RequestOptions) =>
      action<CMSContent>(type, pk, "publish", undefined, options),
    unpublish: (type: string, pk: string | number, options?: RequestOptions) =>
      action<CMSContent>(type, pk, "unpublish", undefined, options),
    revert: (
      type: string,
      pk: string | number,
      payload: { revision_id: number },
      options?: RequestOptions
    ) => action<CMSContent>(type, pk, "revert", payload, options),
    copyForTranslation: (
      type: string,
      pk: string | number,
      payload: SnippetCopyForTranslationPayload,
      options?: RequestOptions
    ) => action<CMSContent>(type, pk, "copy_for_translation", payload, options),
  };
}

export type SnippetsResource = ReturnType<typeof createSnippetsResource>;
