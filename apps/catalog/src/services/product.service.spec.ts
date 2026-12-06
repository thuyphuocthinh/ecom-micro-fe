import { afterEach, describe, expect, it, vi } from "vitest";
import { productService } from "./product.service.ts";

/**
 * These go through the real `@ecom/api` client and only fake the network, with answers shaped as the
 * backend sends them: the list in `data`, the paging in `meta`, side by side. A test that mocks
 * `api.get` itself would agree with whatever shape the service assumes, and miss a service that reads
 * the wrong place (it once read `res.data.data` and showed an empty list for a full answer).
 */
const answer = (body: unknown) => {
  const fetchMock = vi.fn(
    async () =>
      new Response(
        JSON.stringify({
          statusCode: 200,
          message: "Success",
          ...(body as object),
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      ),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

const product = (id: string) => ({
  id,
  categoryId: "cat-1",
  name: `Product ${id}`,
  status: "PUBLISHED",
  skus: [],
});

afterEach(() => vi.unstubAllGlobals());

describe("productService.getProducts", () => {
  it("returns the products and the cursor of a cursor list", async () => {
    answer({
      data: [product("p1"), product("p2")],
      meta: { hasMore: true, nextCursor: "p2" },
    });

    const result = await productService.getProducts({
      sort: "newest",
      limit: 2,
    });

    expect(result.data.map((p) => p.id)).toEqual(["p1", "p2"]);
    expect(result.meta).toEqual({ hasMore: true, nextCursor: "p2" });
  });

  it("returns the products and the page numbers of a numbered list", async () => {
    answer({
      data: [product("p1")],
      meta: {
        hasMore: true,
        page: 2,
        limit: 12,
        total: 500,
        totalCapped: false,
      },
    });

    const result = await productService.getProducts({
      sort: "price_asc",
      page: 2,
    });

    expect(result.data).toHaveLength(1);
    expect(result.meta).toMatchObject({ page: 2, total: 500, hasMore: true });
  });

  it("returns an empty list and undefined paging when the answer has none", async () => {
    answer({ data: [] });

    const result = await productService.getProducts();
    expect(result.data).toEqual([]);
    expect(result.meta).toBeUndefined();
    expect(result.replayed).toBe(false);
  });

  it("sanitizes invalid prices/pagination and forwards AbortSignal", async () => {
    const fetchMock = answer({ data: [] });
    const controller = new AbortController();

    await productService.getProducts(
      {
        search: "  áo thun  ",
        minPrice: -100,
        maxPrice: Number.POSITIVE_INFINITY,
        inStock: true,
        onSale: "true",
        page: 1.5,
        limit: 0,
      },
      { signal: controller.signal },
    );

    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    const parsed = new URL(url, "http://localhost");
    expect(parsed.searchParams.get("search")).toBe("áo thun");
    expect(parsed.searchParams.has("minPrice")).toBe(false);
    expect(parsed.searchParams.has("maxPrice")).toBe(false);
    expect(parsed.searchParams.get("inStock")).toBe("true");
    expect(parsed.searchParams.get("onSale")).toBe("true");
    expect(parsed.searchParams.has("page")).toBe(false);
    expect(parsed.searchParams.has("limit")).toBe(false);
    expect(init.signal).toBe(controller.signal);
  });
});

describe("productService.getProductFacets & getProductById", () => {
  it("shares common filters and includes parentId on facets request", async () => {
    const fetchMock = answer({
      data: [{ id: "cat-2", name: "Áo", count: 5 }],
    });

    const facets = await productService.getProductFacets(
      { search: "  giày ", minPrice: 0, maxPrice: 500_000, inStock: true },
      "cat-root",
    );

    expect(facets).toHaveLength(1);
    const [url] = fetchMock.mock.calls[0] as unknown as [string];
    const parsed = new URL(url, "http://localhost");
    expect(parsed.pathname).toBe("/api/v1/catalog/products/facets");
    expect(parsed.searchParams.get("parentId")).toBe("cat-root");
    expect(parsed.searchParams.get("search")).toBe("giày");
    expect(parsed.searchParams.get("minPrice")).toBe("0");
    expect(parsed.searchParams.get("maxPrice")).toBe("500000");
    expect(parsed.searchParams.get("inStock")).toBe("true");
  });

  it("loads product detail by identifier and forwards AbortSignal", async () => {
    const fetchMock = answer({ data: product("slug-ao-1") });
    const controller = new AbortController();

    const item = await productService.getProductById("slug-ao-1", {
      signal: controller.signal,
    });

    expect(item.id).toBe("slug-ao-1");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("/api/v1/catalog/products/slug-ao-1");
    expect(init.signal).toBe(controller.signal);
  });
});

describe("productService recently viewed & ids endpoints", () => {
  it("getProductsByIds requests deduplicated comma-separated IDs and skips empty arrays", async () => {
    expect(await productService.getProductsByIds([])).toEqual([]);

    const fetchMock = answer({ data: [product("p2"), product("p1")] });
    const items = await productService.getProductsByIds(["p2", "p1", "p2"]);

    expect(items.map((p) => p.id)).toEqual(["p2", "p1"]);
    const [url] = fetchMock.mock.calls[0] as unknown as [string];
    const parsed = new URL(url, "http://localhost");
    expect(parsed.searchParams.get("ids")).toBe("p2,p1");
    expect(parsed.searchParams.get("limit")).toBe("3");
  });

  it("getRecentlyViewed, recordRecentlyViewed, and clearRecentlyViewed hit /catalog/recently-viewed", async () => {
    const getMock = answer({ data: [product("p1")] });
    const list = await productService.getRecentlyViewed(6);
    expect(list.map((p) => p.id)).toEqual(["p1"]);
    expect(getMock.mock.calls[0][0]).toBe(
      "/api/v1/catalog/recently-viewed?limit=6",
    );

    const postMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", postMock);
    await productService.recordRecentlyViewed("p9");
    expect(postMock.mock.calls[0][0]).toBe("/api/v1/catalog/recently-viewed");
    expect((postMock.mock.calls[0][1] as RequestInit).method).toBe("POST");
    expect((postMock.mock.calls[0][1] as RequestInit).body).toBe(
      JSON.stringify({ productId: "p9" }),
    );

    const delMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", delMock);
    await productService.clearRecentlyViewed();
    expect(delMock.mock.calls[0][0]).toBe("/api/v1/catalog/recently-viewed");
    expect((delMock.mock.calls[0][1] as RequestInit).method).toBe("DELETE");
  });
});
