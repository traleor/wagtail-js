import {
  ApiVersion,
  CMSContent,
  CMSContentPath,
  CMSContents,
  CMSQueries,
} from "@/types";
import { apiRequest } from "../request";
import { resolveApiVersion } from "../version";

/**
 * Fetches CMS content using the provided parameters and handles response and error cases.
 */
export const fetchContent = async (
  baseURL: string,
  apiPath: string,
  content: CMSContentPath,
  queries?: CMSQueries,
  headers?: HeadersInit,
  cache: RequestCache = "force-cache",
  apiVersion?: ApiVersion
): Promise<CMSContents | CMSContent> => {
  const version = apiVersion ?? resolveApiVersion({ apiPath });
  return apiRequest(
    {
      baseURL,
      apiPath,
      apiVersion: version,
      headers: headers || {},
      cache,
    },
    "GET",
    String(content),
    { queries, headers, cache }
  );
};
