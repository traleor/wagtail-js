/**
 * Export all from "lib" and "types"
 */
export * from "@/lib";
export * from "@/types";
import { FetchError } from "@/lib/fetch";
import { fetchContent } from "@/lib/cms";
import { apiRequest, createRequestContext, RequestContext } from "@/lib/request";
import {
  createDocumentsResource,
  createImagesResource,
  createLocalesResource,
  createMediaResource,
  createPagesResource,
  createRedirectsResource,
  createSchemaResource,
  createSitesResource,
  createSnippetsResource,
  DocumentsResource,
  ImagesResource,
  LocalesResource,
  MediaResource,
  PagesResource,
  RedirectsResource,
  SchemaResource,
  SitesResource,
  SnippetsResource,
} from "@/lib/resources";
import {
  ClientOptions,
  CMSContent,
  CMSContentPath,
  CMSContents,
  CMSMediaMeta,
  CMSQueries,
  NotFoundContents,
  RequestOptions,
  WhoAmI,
} from "@/types";
import { pickListLookupQueries } from "@/utils";

/**
 * Class representing a Wagtail CMS API client.
 */
export class CMSClient {
  private baseURL: string;
  private mediaBaseURL?: string;
  private apiPath: string;
  private apiVersion: 2 | 3;
  private headers?: HeadersInit;
  private cache: RequestCache;
  private ctx: RequestContext;

  readonly pages: PagesResource;
  readonly images: ImagesResource;
  readonly documents: DocumentsResource;
  readonly media: MediaResource;
  readonly snippets: SnippetsResource;
  readonly redirects: RedirectsResource;
  readonly sites: SitesResource;
  readonly locales: LocalesResource;
  readonly schema: SchemaResource;

  /**
   * Checks if a string ends with a '/'.
   */
  private endsWithSlash(str: string): boolean {
    return str.endsWith("/");
  }

  /**
   * Creates an instance of CMSClient.
   * v3 is the default. Pass `apiVersion: 2` or an `apiPath` containing `/v2` to use the legacy API.
   */
  constructor(options: ClientOptions) {
    if (
      this.endsWithSlash(options.baseURL) ||
      (options.apiPath && this.endsWithSlash(options.apiPath)) ||
      (options.mediaBaseURL && this.endsWithSlash(options.mediaBaseURL))
    ) {
      throw new Error('baseURL, mediaBaseURL or apiPath must not end with "/"');
    }

    this.ctx = createRequestContext(options);
    this.baseURL = this.ctx.baseURL;
    this.mediaBaseURL = options.mediaBaseURL;
    this.apiPath = this.ctx.apiPath;
    this.apiVersion = this.ctx.apiVersion;
    this.headers = options.headers;
    this.cache = this.ctx.cache;

    this.pages = createPagesResource(this.ctx);
    this.images = createImagesResource(this.ctx);
    this.documents = createDocumentsResource(this.ctx);
    this.media = createMediaResource(this.ctx);
    this.snippets = createSnippetsResource(this.ctx);
    this.redirects = createRedirectsResource(this.ctx);
    this.sites = createSitesResource(this.ctx);
    this.locales = createLocalesResource(this.ctx);
    this.schema = createSchemaResource(this.ctx);
  }

  private callOptions(
    headers?: HeadersInit,
    cache?: RequestCache
  ): RequestOptions {
    return {
      headers,
      cache,
    };
  }

  private notFound(message: string, data: unknown): NotFoundContents {
    return { message, data };
  }

  private handleLookupError(
    error: unknown,
    notFoundMessage: string
  ): NotFoundContents {
    if (error instanceof FetchError && error.code !== "UNEXPECTED_ERROR") {
      return this.notFound(notFoundMessage, error);
    }
    return this.notFound("An unknown error occurred:", error);
  }

  /**
   * Fetches CMS content using the provided parameters and handles response and error cases.
   */
  public async fetchContent(
    content: CMSContentPath,
    queries?: CMSQueries,
    headers?: HeadersInit,
    cache?: RequestCache
  ): Promise<CMSContents | CMSContent> {
    return await fetchContent(
      this.baseURL,
      this.apiPath,
      content,
      queries,
      headers || this.ctx.headers,
      cache || this.cache,
      this.apiVersion
    );
  }

  /**
   * Fetches a single page based on its ID or slug.
   * On v3, slug lookup lists matching pages then loads the detail payload.
   */
  public async fetchPage(
    idOrSlug: number | string,
    queries?: CMSQueries,
    headers?: HeadersInit,
    cache?: RequestCache
  ): Promise<CMSContent | NotFoundContents> {
    const options = this.callOptions(headers, cache);

    if (typeof idOrSlug === "string") {
      try {
        const listQueries =
          this.apiVersion === 3
            ? pickListLookupQueries(idOrSlug, queries)
            : { slug: idOrSlug, ...queries };
        const response = await this.pages.list(listQueries, options);

        if (response?.items && response.items.length > 0) {
          const page = response.items[0];
          if (this.apiVersion === 3) {
            return await this.pages.get(page.id, queries, options);
          }
          return page;
        }

        return this.notFound("Page not found", response);
      } catch (error) {
        return this.handleLookupError(error, "Page not found");
      }
    }

    try {
      return await this.pages.get(idOrSlug, queries, options);
    } catch (error) {
      return this.handleLookupError(error, "Page not found");
    }
  }

  /**
   * Fetches a single image based on its ID.
   */
  public async fetchImage(
    id: number,
    queries?: CMSQueries,
    headers?: HeadersInit,
    cache?: RequestCache
  ): Promise<CMSContent | NotFoundContents> {
    try {
      return await this.images.get(
        id,
        queries,
        this.callOptions(headers, cache)
      );
    } catch (error) {
      return this.handleLookupError(error, "Image not found");
    }
  }

  /**
   * Fetches a single document based on its ID.
   */
  public async fetchDocument(
    id: number,
    queries?: CMSQueries,
    headers?: HeadersInit,
    cache?: RequestCache
  ): Promise<CMSContent | NotFoundContents> {
    try {
      return await this.documents.get(
        id,
        queries,
        this.callOptions(headers, cache)
      );
    } catch (error) {
      return this.handleLookupError(error, "Document not found");
    }
  }

  /**
   * Fetches a single media item based on its ID.
   */
  public async fetchMedia(
    id: number,
    queries?: CMSQueries,
    headers?: HeadersInit,
    cache?: RequestCache
  ): Promise<CMSContent | NotFoundContents> {
    try {
      return await this.media.get(id, queries, this.callOptions(headers, cache));
    } catch (error) {
      return this.handleLookupError(error, "Media not found");
    }
  }

  /**
   * Fetches pages based on the provided queries.
   */
  public async fetchPages(
    queries?: CMSQueries,
    headers?: HeadersInit,
    cache?: RequestCache
  ): Promise<CMSContents> {
    return await this.pages.list(queries, this.callOptions(headers, cache));
  }

  /**
   * Fetches images based on the provided queries.
   */
  public async fetchImages(
    queries?: CMSQueries,
    headers?: HeadersInit,
    cache?: RequestCache
  ): Promise<CMSContents> {
    return await this.images.list(queries, this.callOptions(headers, cache));
  }

  /**
   * Fetches documents based on the provided queries.
   */
  public async fetchDocuments(
    queries?: CMSQueries,
    headers?: HeadersInit,
    cache?: RequestCache
  ): Promise<CMSContents> {
    return await this.documents.list(queries, this.callOptions(headers, cache));
  }

  /**
   * Fetches media items based on the provided queries.
   * Uses `medias` on v2 and `media` on v3.
   */
  public async fetchMedias(
    queries?: CMSQueries,
    headers?: HeadersInit,
    cache?: RequestCache
  ): Promise<CMSContents> {
    return await this.media.list(queries, this.callOptions(headers, cache));
  }

  /**
   * Returns the current API user for a bearer token. Requires API v3.
   */
  public async whoami(
    headers?: HeadersInit,
    cache?: RequestCache
  ): Promise<WhoAmI> {
    if (this.apiVersion !== 3) {
      throw new Error("whoami requires API v3");
    }
    return apiRequest(this.ctx, "GET", "whoami", this.callOptions(headers, cache));
  }

  /**
   * Constructs the URL for a media item.
   * Relative download URLs are joined to mediaBaseURL or baseURL.
   * Absolute download URLs keep their path and use the configured media origin.
   */
  public getMediaSrc(media: CMSMediaMeta): string {
    const baseUrl = this.mediaBaseURL || this.baseURL;
    const downloadUrl = media.download_url || "";

    try {
      const parsed = new URL(downloadUrl);
      return `${baseUrl}${parsed.pathname}${parsed.search}`;
    } catch {
      if (!downloadUrl) {
        return baseUrl;
      }
      return downloadUrl.startsWith("/")
        ? `${baseUrl}${downloadUrl}`
        : `${baseUrl}/${downloadUrl}`;
    }
  }
}
