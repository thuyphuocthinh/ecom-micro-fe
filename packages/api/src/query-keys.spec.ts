import { describe, it, expect } from "vitest";
import { queryKeys } from "./query-keys";

describe("queryKeys", () => {
  it("produces correct products keys", () => {
    expect(queryKeys.products.all).toEqual(["products"]);
    expect(queryKeys.products.list({ page: 1 })).toEqual([
      "products",
      "list",
      { page: 1 },
    ]);
    expect(queryKeys.products.detail("p1")).toEqual([
      "products",
      "detail",
      "p1",
    ]);
    expect(queryKeys.products.suggest("ao polo")).toEqual([
      "products",
      "suggest",
      "ao polo",
    ]);
    expect(queryKeys.products.facets()).toEqual(["products", "facets", {}]);
    expect(queryKeys.products.bestsellers(5)).toEqual([
      "products",
      "bestsellers",
      5,
    ]);
    expect(queryKeys.products.related("c1", "p1")).toEqual([
      "products",
      "related",
      "c1",
      "p1",
    ]);
    expect(queryKeys.products.recentlyViewed()).toEqual([
      "products",
      "recently-viewed",
      "guest",
    ]);
    expect(queryKeys.products.recentlyViewed("user")).toEqual([
      "products",
      "recently-viewed",
      "user",
    ]);
    expect(queryKeys.products.recentlyViewed("user", 8)).toEqual([
      "products",
      "recently-viewed",
      "user",
      8,
    ]);
  });

  it("produces correct categories keys", () => {
    expect(queryKeys.categories.all).toEqual(["categories"]);
    expect(queryKeys.categories.list("p1")).toEqual([
      "categories",
      "list",
      "p1",
    ]);
    expect(queryKeys.categories.detail("c1")).toEqual([
      "categories",
      "detail",
      "c1",
    ]);
  });

  it("produces correct cart keys", () => {
    expect(queryKeys.cart.all).toEqual(["cart"]);
    expect(queryKeys.cart.summary()).toEqual(["cart", "summary"]);
    expect(queryKeys.cart.vouchers()).toEqual(["cart", "vouchers"]);
    expect(queryKeys.cart.voucherPreview("CODE")).toEqual([
      "cart",
      "voucher-preview",
      "CODE",
    ]);
  });

  it("produces correct addresses and locations keys", () => {
    expect(queryKeys.addresses.all).toEqual(["addresses"]);
    expect(queryKeys.addresses.list()).toEqual(["addresses", "list"]);
    expect(queryKeys.locations.all).toEqual(["locations"]);
    expect(queryKeys.locations.provinces()).toEqual(["locations", "provinces"]);
    expect(queryKeys.locations.wards("79")).toEqual([
      "locations",
      "wards",
      "79",
    ]);
  });

  it("produces correct orders and user keys", () => {
    expect(queryKeys.orders.all).toEqual(["orders"]);
    expect(queryKeys.orders.list({ status: "PENDING" })).toEqual([
      "orders",
      "list",
      { status: "PENDING" },
    ]);
    expect(queryKeys.orders.counts()).toEqual(["orders", "counts", {}]);
    expect(queryKeys.orders.detail("ord-1")).toEqual([
      "orders",
      "detail",
      "ord-1",
    ]);
    expect(queryKeys.orders.payments("ord-1")).toEqual([
      "orders",
      "payments",
      "ord-1",
    ]);
    expect(queryKeys.user.all).toEqual(["user"]);
    expect(queryKeys.user.me()).toEqual(["user", "me"]);
  });
});
