# Wagtail TypeScript Client

The [wagtail-js](https://www.npmjs.com/package/wagtail-js) package is a TypeScript client for the Wagtail CMS API. Version 2 of this package defaults to **Wagtail API v3**. The legacy v2 API remains available as an opt-in.

## Installation

```bash
npm install wagtail-js
bun install wagtail-js
pnpm install wagtail-js
yarn add wagtail-js
```

## Creating a CMSClient

```typescript
import { CMSClient } from "wagtail-js";

const client = new CMSClient({
  baseURL: "https://example.com",
  // apiPath defaults to "/api/v3"
  mediaBaseURL: "https://cdn.example.com",
  token: "wagtail_…", // Optional bearer token for writes and authenticated reads
  headers: {},
  cache: "force-cache",
});
```

### API version selection

The client resolves the API version in this order:

1. Explicit `apiVersion: 2 | 3`
2. An `apiPath` that contains a `/v2` or `/v3` segment
3. Default: **v3**

```typescript
// Wagtail default mount
new CMSClient({ baseURL: "https://example.com" }); // /api/v3

// Traleor
new CMSClient({
  baseURL: "https://demo.traleor.com",
  apiPath: "/api/cms/v3",
  headers: { "Traleor-Api-Key": process.env.CMS_API_KEY! },
});

// Keep using the legacy API
new CMSClient({
  baseURL: "https://demo.traleor.com",
  apiPath: "/api/cms/v2",
  headers: { "Traleor-Api-Key": process.env.CMS_API_KEY! },
});
```

If `apiPath` is omitted, v3 uses `/api/v3` and v2 uses `/api/v2`.

## Reading content

The original helpers still work:

```typescript
const pages = await client.fetchPages({ limit: 10, type: "blog.BlogPage" });
const page = await client.fetchPage("home");
const image = await client.fetchImage(1);
const document = await client.fetchDocument(2);
```

v3 list responses use `{ count, items }`. v2 list responses use `{ meta: { total_count }, items }`.

On v3, page **lists** return the compact base schema. Custom `api_fields` are returned on **detail**. `?fields=` is a v2 feature and is ignored on v3. `fetchPage(slug)` therefore looks the page up by slug, then loads `/pages/{id}/` so callers still receive the full detail payload.

```typescript
const pages = await client.pages.list({ locale: "en", child_of: "root" });
const page = await client.pages.find({ html_path: "/blog/example/" });
const draft = await client.pages.get(3, { version: "draft" });
```

Other v3 read resources:

```typescript
await client.media.list({ limit: 5 });
await client.redirects.find({ html_path: "/old-page/" });
await client.snippets.list("cms.People");
await client.sites.list();
await client.locales.list();
await client.schema.get("blog.BlogPage");
await client.whoami();
```

Snippets, sites, locales, schema, and whoami require a bearer token. Page, image, document, media, and redirect reads can be anonymous unless the Wagtail project adds extra gates such as Traleor's `Traleor-Api-Key`.

## Writing content

Writes require API v3 and `Authorization: Bearer wagtail_…`.

```typescript
await client.pages.create({
  meta: { type: "blog.BlogPage", parent_id: 3, action: "publish" },
  title: "Example",
  slug: "example",
});

await client.pages.update(3, { title: "Updated example" });
await client.pages.publish(3);
await client.pages.delete(3);

await client.images.create({
  file: imageFile,
  title: "Hero",
});

await client.media.create("video", {
  file: videoFile,
  title: "Clip",
});

await client.snippets.update("cms.People", 12, { first_name: "Ada" });
```

Page and snippet actions, revisions, and workflow endpoints are available on `client.pages` and `client.snippets`. Image, document, and media uploads use `multipart/form-data`.

Calling a write or v3-only method while the client is in v2 mode throws an error such as `pages.create requires API v3`.

## Media URLs

```typescript
const imageURL = client.getMediaSrc({
  type: "wagtailimages.Image",
  detail_url: "https://demo.traleor.com/api/cms/v3/images/2/",
  download_url: "/images/1/image.jpg",
});
```

Relative download URLs are joined to `mediaBaseURL` or `baseURL`. Absolute download URLs keep their path and use that same media origin.

## Errors

Failed requests throw `FetchError` with `code`, HTTP `status`, and the parsed body. Wagtail v3 errors use `application/problem+json`.

`fetchPage`, `fetchImage`, `fetchDocument`, and `fetchMedia` still return a `{ message, data }` object when a lookup misses.

## Utility functions

```typescript
import { fetchContent, fetchRequest, FetchError } from "wagtail-js";

const response = await fetchContent(
  "https://example.com",
  "/api/v3",
  "pages",
  { limit: 10 }
);
```

`fetchContent` infers the API version from `apiPath` and defaults to v3.

## Resources

- [Wagtail API v3](https://docs.wagtail.org/en/stable/advanced_topics/api/v3/)
- [Migrating from the v2 API](https://docs.wagtail.org/en/stable/advanced_topics/api/v3/migration.html)
- [Wagtail API v2 Usage Guide](https://docs.wagtail.org/en/stable/advanced_topics/api/v2/usage.html)
