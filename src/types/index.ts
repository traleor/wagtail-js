import { FetchError } from "@/lib/fetch";

export type ApiVersion = 2 | 3;

export interface ClientOptions {
  baseURL: string;
  mediaBaseURL?: string;
  apiPath?: string;
  apiVersion?: ApiVersion;
  headers?: HeadersInit;
  cache?: RequestCache;
  token?: string;
}

export type CMSQueryValue =
  | string
  | number
  | boolean
  | string[]
  | number[]
  | undefined;

/**
 * CMS queries.
 * v2 supports `fields` projection. v3 uses fixed schemas, so `fields` is ignored.
 *
 * @see https://docs.wagtail.org/en/stable/advanced_topics/api/v3/
 * @see https://docs.wagtail.org/en/stable/advanced_topics/api/v2/usage.html
 */
export type CMSQueries = {
  type?: string | string[];
  offset?: number;
  limit?: number;
  order?: string | string[];
  slug?: string;
  child_of?: number | "root";
  ancestor_of?: number;
  descendant_of?: number | "root";
  /** @deprecated Use `descendant_of`. Kept as an alias for existing callers. */
  decendant_of?: number | "root";
  site?: string;
  search?: string;
  search_operator?: string;
  locale?: string;
  translation_of?: number | "root";
  fields?: string[];
  show_in_menus?: boolean;
  version?: "live" | "draft";
  rich_text_format?: string;
  html_path?: string;
  id?: number;
  [key: string]: CMSQueryValue;
};

export type CMSContentPath =
  | "pages"
  | `pages/${number}`
  | "pages/find"
  | "images"
  | `images/${number}`
  | "documents"
  | `documents/${number}`
  | "media"
  | `media/${number}`
  | "medias"
  | `medias/${number}`
  | "redirects"
  | `redirects/${number}`
  | "redirects/find"
  | string;

export interface CMSPageMeta {
  slug: string;
  type: string;
  locale: string;
  html_url: string;
  detail_url: string;
  seo_title?: string;
  search_description?: string;
  first_published_at?: string;
  show_in_menus?: boolean;
  parent?: CMSContent;
  alias_of?: CMSContent;
}

export interface CMSMediaMeta {
  type: string;
  detail_url: string;
  tags?: string[];
  download_url: string;
}

export interface CMSContent {
  id: number;
  title: string;
  meta: CMSPageMeta | CMSMediaMeta;
  [key: string]: unknown;
}

export interface CMSContentsV2<T = CMSContent> {
  meta: {
    total_count: number;
  };
  items: T[];
}

export interface CMSContentsV3<T = CMSContent> {
  count: number;
  items: T[];
}

export type CMSContents<T = CMSContent> = CMSContentsV2<T> | CMSContentsV3<T>;

export interface NotFoundContents {
  message: string;
  data: CMSContent | CMSContents | FetchError | unknown;
}

export interface ProblemDetailError {
  type?: string;
  loc?: Array<string | number>;
  msg: string;
}

export interface ProblemDetail {
  type: string;
  title: string;
  status: number;
  detail?: string;
  errors?: ProblemDetailError[];
}

export interface PageDetailQueries {
  version?: "live" | "draft";
  rich_text_format?: string;
  [key: string]: CMSQueryValue;
}

export interface PageFindQueries {
  id?: number;
  html_path?: string;
  site?: string;
  version?: "live" | "draft";
  rich_text_format?: string;
}

export interface PageCreatePayload {
  meta: {
    type: string;
    parent_id: number;
    action?: "publish";
  };
  title: string;
  slug?: string;
  [key: string]: unknown;
}

export interface PageUpdatePayload {
  meta?: {
    type?: string;
    action?: "publish";
  };
  title?: string;
  slug?: string;
  [key: string]: unknown;
}

export interface PageCopyPayload {
  destination_id?: number;
  recursive?: boolean;
  keep_live?: boolean;
  slug?: string;
  title?: string;
}

export interface PageMovePayload {
  destination_id: number;
  position?:
    | "first-child"
    | "last-child"
    | "left"
    | "right"
    | "first-sibling"
    | "last-sibling";
}

export interface PageRevertPayload {
  revision_id: number;
}

export interface PageCreateAliasPayload {
  destination_id?: number;
  recursive?: boolean;
  slug?: string;
}

export interface PageCopyForTranslationPayload {
  locale: string;
  copy_parents?: boolean;
  alias?: boolean;
  recursive?: boolean;
}

export interface PageUnpublishPayload {
  recursive?: boolean;
}

export interface WorkflowTaskActionPayload {
  task_state_id?: number;
  comment?: string;
  [key: string]: unknown;
}

export interface RevisionQueries {
  created_at_from?: string;
  created_at_to?: string;
  user_id?: number | string;
  approved_go_live_at_from?: string;
  approved_go_live_at_to?: string;
  object_str?: string;
  limit?: number;
  offset?: number;
  [key: string]: CMSQueryValue;
}

export interface CMSRevision {
  id: number;
  object_id: string;
  created_at: string;
  user_id?: number | string | null;
  object_str: string;
  approved_go_live_at?: string | null;
  [key: string]: unknown;
}

export interface CMSRevisionDetail extends CMSRevision {
  content_object?: unknown;
}

export interface WorkflowStatus {
  [key: string]: unknown;
}

export interface WorkflowState {
  [key: string]: unknown;
}

export type BinaryFile = Blob | File;

export interface ImageUploadPayload {
  file: BinaryFile;
  title: string;
  description?: string;
  collection_id?: number;
  [key: string]: unknown;
}

export interface DocumentUploadPayload {
  file: BinaryFile;
  title: string;
  collection_id?: number;
  [key: string]: unknown;
}

export interface MediaUploadPayload {
  file: BinaryFile;
  title: string;
  collection_id?: number;
  [key: string]: unknown;
}

export interface ImageUpdatePayload {
  title?: string;
  description?: string;
  collection_id?: number;
  focal_point_x?: number;
  focal_point_y?: number;
  [key: string]: unknown;
}

export interface DocumentUpdatePayload {
  title?: string;
  collection_id?: number;
  [key: string]: unknown;
}

export interface MediaUpdatePayload {
  title?: string;
  collection_id?: number;
  [key: string]: unknown;
}

export interface SnippetCreatePayload {
  meta?: {
    type?: string;
    action?: "publish";
  };
  [key: string]: unknown;
}

export interface SnippetUpdatePayload {
  meta?: {
    type?: string;
    action?: "publish";
  };
  [key: string]: unknown;
}

export interface SnippetCopyForTranslationPayload {
  locale: string;
}

export interface CMSRedirect {
  id: number;
  old_path: string;
  site_id: number | null;
  is_permanent: boolean;
  redirect_page_id: number | null;
  redirect_page_route_path: string;
  redirect_link: string;
  automatically_created: boolean;
  created_at: string | null;
  location?: string | null;
}

export interface RedirectFindQueries {
  id?: number;
  html_path?: string;
}

export interface RedirectInputPayload {
  old_path: string;
  site?: number | null;
  site_id?: number | null;
  is_permanent?: boolean;
  redirect_page_id?: number | null;
  redirect_page_route_path?: string;
  redirect_link?: string;
}

export interface CMSSite {
  id: number;
  hostname: string;
  port: number;
  site_name: string;
  root_page_id: number;
  is_default_site: boolean;
}

export interface SiteInputPayload {
  hostname: string;
  port?: number;
  site_name?: string;
  root_page_id: number;
  is_default_site?: boolean;
}

export interface CMSLocale {
  id: number;
  language_code: string;
  display_name: string;
  is_bidi: boolean;
  is_default: boolean;
  meta?: {
    type?: string;
  };
}

export interface LocaleInputPayload {
  language_code: string;
}

export interface SchemaTypeSummary {
  name: string;
  label: string;
}

export interface SchemaList {
  types: SchemaTypeSummary[];
}

export interface SchemaDetail {
  read?: Record<string, unknown> | null;
  create?: Record<string, unknown> | null;
  patch?: Record<string, unknown> | null;
}

export interface WhoAmI {
  user: {
    id: string;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
    is_superuser: boolean;
  };
  profile: {
    avatar_url: string | null;
  };
  groups: string[];
}

export interface RequestOptions {
  headers?: HeadersInit;
  cache?: RequestCache;
}
