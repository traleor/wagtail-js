import { ApiVersion, CMSQueries } from "@/types";

const V3_REPEATED_KEYS = new Set(["type", "order"]);

export function normalizeQueries(
  queries: CMSQueries | undefined,
  version: ApiVersion
): CMSQueries | undefined {
  if (!queries) {
    return queries;
  }

  const next: CMSQueries = { ...queries };

  if (next.descendant_of === undefined && next.decendant_of !== undefined) {
    next.descendant_of = next.decendant_of;
  }
  delete next.decendant_of;

  if (version === 3) {
    delete next.fields;
  }

  return next;
}

function encodeQueryValue(value: string | number | boolean): string {
  return encodeURIComponent(String(value));
}

export function buildQueryString(
  queries: CMSQueries | undefined,
  version: ApiVersion = 2
): string {
  const normalized = normalizeQueries(queries, version);
  if (!normalized) {
    return "";
  }

  const queryArray: string[] = [];

  for (const key in normalized) {
    if (!Object.prototype.hasOwnProperty.call(normalized, key)) {
      continue;
    }

    const value = normalized[key];
    if (value === undefined || value === "") {
      continue;
    }

    if (Array.isArray(value)) {
      if (version === 3 && V3_REPEATED_KEYS.has(key)) {
        for (const item of value) {
          queryArray.push(`${encodeURIComponent(key)}=${encodeQueryValue(item)}`);
        }
      } else {
        queryArray.push(
          `${encodeURIComponent(key)}=${value
            .map((item) => encodeQueryValue(item))
            .join(",")}`
        );
      }
      continue;
    }

    queryArray.push(
      `${encodeURIComponent(key)}=${encodeQueryValue(value as string | number | boolean)}`
    );
  }

  return queryArray.join("&");
}

export function toFormData(
  payload: Record<string, unknown> | FormData
): FormData {
  if (typeof FormData !== "undefined" && payload instanceof FormData) {
    return payload;
  }

  const formData = new FormData();
  for (const [key, value] of Object.entries(payload as Record<string, unknown>)) {
    if (value === undefined || value === null) {
      continue;
    }
    if (typeof Blob !== "undefined" && value instanceof Blob) {
      formData.append(key, value);
      continue;
    }
    formData.append(key, String(value));
  }
  return formData;
}

export function pickDetailQueries(
  queries?: CMSQueries
): CMSQueries | undefined {
  if (!queries) {
    return undefined;
  }

  const detail: CMSQueries = {};
  if (queries.version !== undefined) {
    detail.version = queries.version;
  }
  if (queries.rich_text_format !== undefined) {
    detail.rich_text_format = queries.rich_text_format;
  }
  if (queries.fields !== undefined) {
    detail.fields = queries.fields;
  }
  return Object.keys(detail).length > 0 ? detail : undefined;
}

export function pickListLookupQueries(
  slug: string,
  queries?: CMSQueries
): CMSQueries {
  const lookup: CMSQueries = { slug };
  if (!queries) {
    return lookup;
  }
  if (queries.type !== undefined) {
    lookup.type = queries.type;
  }
  if (queries.locale !== undefined) {
    lookup.locale = queries.locale;
  }
  if (queries.site !== undefined) {
    lookup.site = queries.site;
  }
  if (queries.fields !== undefined) {
    lookup.fields = queries.fields;
  }
  return lookup;
}
