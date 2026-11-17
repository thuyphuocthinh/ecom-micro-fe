import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  getFacebookAppId,
  loadFacebookScript,
  resetFacebookScriptPromiseForTests,
} from "./facebook-auth.ts";

describe("facebook-auth utility", () => {
  beforeEach(() => {
    resetFacebookScriptPromiseForTests();
    document
      .querySelectorAll('script[src*="connect.facebook.net"]')
      .forEach((el) => el.remove());
    delete (window as unknown as { FB?: unknown }).FB;
    delete (window as unknown as { fbAsyncInit?: unknown }).fbAsyncInit;
  });

  afterEach(() => {
    resetFacebookScriptPromiseForTests();
    document
      .querySelectorAll('script[src*="connect.facebook.net"]')
      .forEach((el) => el.remove());
    delete (window as unknown as { FB?: unknown }).FB;
    delete (window as unknown as { fbAsyncInit?: unknown }).fbAsyncInit;
  });

  it("returns app ID from environment or empty string", () => {
    const appId = getFacebookAppId();
    expect(typeof appId).toBe("string");
  });

  it("resolves immediately if window.FB is already present", async () => {
    (window as unknown as { FB: unknown }).FB = {
      init: vi.fn(),
      login: vi.fn(),
      getLoginStatus: vi.fn(),
    };

    const promise = loadFacebookScript();
    await expect(promise).resolves.toBeUndefined();
    expect(
      document.querySelector('script[src*="connect.facebook.net"]'),
    ).toBeNull();
  });

  it("appends script tag and resolves on load", async () => {
    delete (window as unknown as { FB?: unknown }).FB;

    const promise = loadFacebookScript();

    const script = document.querySelector<HTMLScriptElement>(
      'script[src*="connect.facebook.net"]',
    );
    expect(script).not.toBeNull();
    expect(script?.async).toBe(true);

    // Simulate script load event
    script?.dispatchEvent(new Event("load"));

    await expect(promise).resolves.toBeUndefined();
  });

  it("reuses existing promise when called multiple times concurrently", () => {
    const p1 = loadFacebookScript();
    const p2 = loadFacebookScript();
    expect(p1).toBe(p2);

    const scripts = document.querySelectorAll(
      'script[src*="connect.facebook.net"]',
    );
    expect(scripts.length).toBe(1);
  });

  it("rejects and resets cached promise when script fails to load", async () => {
    const promise = loadFacebookScript();

    const script = document.querySelector<HTMLScriptElement>(
      'script[src*="connect.facebook.net"]',
    );
    script?.dispatchEvent(new Event("error"));

    await expect(promise).rejects.toThrow("Failed to load Facebook script");

    const p2 = loadFacebookScript();
    expect(p2).not.toBe(promise);
  });
});
