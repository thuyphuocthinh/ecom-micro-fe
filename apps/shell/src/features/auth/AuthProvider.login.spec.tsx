import { beforeEach, describe, expect, it, vi } from "vitest";
import { useEffect } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { api, session } from "@ecom/api";
import { cartService } from "@/services/cart.service.ts";
import { GUEST_CART_STORAGE_KEY } from "@/utils/cart.ts";
import { AuthProvider, useAuth } from "./index.ts";

vi.mock("sonner", () => ({
  toast: { info: vi.fn(), success: vi.fn(), error: vi.fn() },
}));

const ME = {
  id: "u-1",
  displayName: "Nguyễn Văn A",
  email: "a@ecom.vn",
  role: "CUSTOMER",
};
const TOKENS = { accessToken: "a", refreshToken: "r" };

const handle: { login?: ReturnType<typeof useAuth>["login"] } = {};
const login: ReturnType<typeof useAuth>["login"] = (tokens) =>
  handle.login!(tokens);
function Consumer() {
  const auth = useAuth();
  useEffect(() => {
    handle.login = auth.login;
  }, [auth.login]);
  return <div data-testid="status">{auth.status}</div>;
}

function renderProvider() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Consumer />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

const status = () => screen.getByTestId("status").textContent;
const putGuestCart = () =>
  localStorage.setItem(
    GUEST_CART_STORAGE_KEY,
    JSON.stringify([{ skuId: "A", quantity: 2 }]),
  );

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

beforeEach(() => {
  vi.restoreAllMocks();
  session.clear();
  localStorage.clear();
});

describe("login merges the guest cart (AC-50, AC-52, AC-53, AC-54)", () => {
  it("stays 'checking' until the guest cart is merged, asks /users/me once, then is signed in", async () => {
    putGuestCart();
    const get = vi.spyOn(api, "get").mockResolvedValue({ data: ME } as never);
    const merged = deferred<unknown>();
    const merge = vi
      .spyOn(cartService, "merge")
      .mockReturnValue(merged.promise as never);
    renderProvider();

    let done = false;
    let loggingIn!: Promise<void>;
    act(() => {
      loggingIn = login(TOKENS).then(() => {
        done = true;
      });
    });

    await waitFor(() => expect(merge).toHaveBeenCalledTimes(1));
    // /users/me has answered, but the guest cart is not in yet: guest-only pages must wait
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });
    expect(status()).toBe("checking");
    expect(done).toBe(false);

    await act(async () => {
      merged.resolve({
        data: {
          results: [{ skuId: "A", outcome: "merged", quantity: 2 }],
          lineCount: 1,
        },
      });
      await loggingIn;
    });

    expect(status()).toBe("signedIn");
    expect(localStorage.getItem(GUEST_CART_STORAGE_KEY)).toBeNull();
    const mes = get.mock.calls.filter((call) => call[0] === "/users/me");
    expect(mes).toHaveLength(1);
  });

  it("does not call merge when there is no guest cart", async () => {
    vi.spyOn(api, "get").mockResolvedValue({ data: ME } as never);
    const merge = vi.spyOn(cartService, "merge");
    renderProvider();

    await act(async () => {
      await login(TOKENS);
    });

    expect(merge).not.toHaveBeenCalled();
    expect(status()).toBe("signedIn");
  });

  it("still signs in and keeps the guest cart when the merge fails", async () => {
    putGuestCart();
    vi.spyOn(api, "get").mockResolvedValue({ data: ME } as never);
    vi.spyOn(cartService, "merge").mockRejectedValue(new Error("offline"));
    renderProvider();

    await act(async () => {
      await login(TOKENS);
    });

    expect(status()).toBe("signedIn");
    expect(localStorage.getItem(GUEST_CART_STORAGE_KEY)).not.toBeNull();
  });

  it("does not merge when another tab signs in", async () => {
    putGuestCart();
    vi.spyOn(api, "get").mockResolvedValue({ data: ME } as never);
    const merge = vi.spyOn(cartService, "merge");
    renderProvider();

    // The other tab wrote the tokens to the shared storage
    session.set(TOKENS);
    await act(async () => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "ecom.refreshToken",
          oldValue: null,
          newValue: "r",
        }),
      );
    });

    await waitFor(() => expect(status()).toBe("signedIn"));
    expect(merge).not.toHaveBeenCalled();
  });
});
