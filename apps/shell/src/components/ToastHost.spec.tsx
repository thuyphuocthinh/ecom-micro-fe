import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { ToastHost } from "./ToastHost.tsx";

describe("ToastHost (singleton toast)", () => {
  beforeEach(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  afterEach(() => {
    act(() => {
      toast.dismiss();
    });
  });

  it("closes previous success toast when a new error toast is shown", async () => {
    render(<ToastHost />);

    act(() => {
      toast.success("Thêm vào giỏ hàng thành công");
    });
    expect(
      await screen.findByText("Thêm vào giỏ hàng thành công"),
    ).toBeInTheDocument();

    act(() => {
      toast.error("Có lỗi xảy ra");
    });
    expect(await screen.findByText("Có lỗi xảy ra")).toBeInTheDocument();

    await waitFor(() => {
      expect(toast.getToasts()).toHaveLength(1);
      expect(
        screen.queryByText("Thêm vào giỏ hàng thành công"),
      ).not.toBeInTheDocument();
    });
  });

  it("closes previous error toast when a new success toast is shown", async () => {
    render(<ToastHost />);

    act(() => {
      toast.error("Lỗi kết nối");
    });
    expect(await screen.findByText("Lỗi kết nối")).toBeInTheDocument();

    act(() => {
      toast.success("Đã lưu thay đổi");
    });
    expect(await screen.findByText("Đã lưu thay đổi")).toBeInTheDocument();

    await waitFor(() => {
      expect(toast.getToasts()).toHaveLength(1);
      expect(screen.queryByText("Lỗi kết nối")).not.toBeInTheDocument();
    });
  });

  it("keeps only 1 toast even when bare toast() function is called directly", async () => {
    render(<ToastHost />);

    act(() => {
      toast.success("Thông báo cũ");
    });
    expect(await screen.findByText("Thông báo cũ")).toBeInTheDocument();

    act(() => {
      toast("Đã xoá sản phẩm");
    });
    expect(await screen.findByText("Đã xoá sản phẩm")).toBeInTheDocument();

    await waitFor(() => {
      expect(toast.getToasts()).toHaveLength(1);
      expect(screen.queryByText("Thông báo cũ")).not.toBeInTheDocument();
    });
  });

  it("keeps only the latest toast when multiple toasts are triggered rapidly", async () => {
    render(<ToastHost />);

    act(() => {
      toast.info("Thông báo 1");
      toast.warning("Thông báo 2");
      toast.error("Thông báo 3");
    });

    expect(await screen.findByText("Thông báo 3")).toBeInTheDocument();

    await waitFor(() => {
      expect(toast.getToasts()).toHaveLength(1);
      expect(screen.queryByText("Thông báo 1")).not.toBeInTheDocument();
      expect(screen.queryByText("Thông báo 2")).not.toBeInTheDocument();
    });
  });
});
