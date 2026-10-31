import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { storefrontEvents } from "./events";

describe("storefrontEvents", () => {
  const originalWindow = (globalThis as unknown as { window?: unknown }).window;

  beforeEach(() => {
    (globalThis as unknown as { window: unknown }).window = new EventTarget();
  });

  afterEach(() => {
    (globalThis as unknown as { window?: unknown }).window = originalWindow;
  });

  it("emits and listens to cart:changed events", () => {
    const listener = vi.fn();
    const cleanup = storefrontEvents.cart.onChanged(listener);

    expect(listener).not.toHaveBeenCalled();

    storefrontEvents.cart.emitChanged();
    expect(listener).toHaveBeenCalledTimes(1);

    cleanup();
    storefrontEvents.cart.emitChanged();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("emits and listens to cart:add events with payload", () => {
    const listener = vi.fn();
    const cleanup = storefrontEvents.cart.onAdd(listener);

    const payload = {
      productId: "prod-1",
      skuId: "sku-1",
      quantity: 2,
    };

    storefrontEvents.cart.emitAdd(payload);
    expect(listener).toHaveBeenCalledWith(payload);

    cleanup();
    storefrontEvents.cart.emitAdd(payload);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("does nothing when window is undefined", () => {
    (globalThis as unknown as { window?: unknown }).window = undefined;
    expect(() => storefrontEvents.cart.emitChanged()).not.toThrow();
    const cleanup = storefrontEvents.cart.onChanged(() => {});
    expect(cleanup).toBeInstanceOf(Function);
    expect(() => cleanup()).not.toThrow();
  });
});
