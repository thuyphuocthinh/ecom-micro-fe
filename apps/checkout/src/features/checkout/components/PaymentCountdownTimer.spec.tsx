import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PaymentCountdownTimer } from "./PaymentCountdownTimer";

const NOW = new Date("2026-11-29T10:00:00.000Z");
const expiresIn = (seconds: number) =>
  new Date(NOW.getTime() + seconds * 1000).toISOString();

describe("PaymentCountdownTimer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("hiển thị đúng thời gian ban đầu và aria-label khi còn trên 2 phút", () => {
    // Given
    render(<PaymentCountdownTimer expiresAt={expiresIn(300)} />);

    // Then
    const timer = screen.getByRole("timer");
    expect(timer).toHaveTextContent("05:00");
    expect(timer).toHaveAttribute(
      "aria-label",
      "Thời gian còn lại 5 phút 0 giây",
    );
    expect(timer).toHaveClass("text-ink");
  });

  it("đếm ngược mỗi giây khi thời gian trôi qua", () => {
    // Given
    render(<PaymentCountdownTimer expiresAt={expiresIn(300)} />);

    // When: bất kỳ timer nào kích hoạt setState của React đều bọc trong act()
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    // Then
    expect(screen.getByRole("timer")).toHaveTextContent("04:59");
  });
  it("đổi màu khẩn cấp khi <= 120 giây", () => {
    // Given
    render(<PaymentCountdownTimer expiresAt={expiresIn(121)} />);
    expect(screen.getByRole("timer")).toHaveClass("text-ink");

    // When
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    // Then
    const timer = screen.getByRole("timer");
    expect(timer).toHaveTextContent("02:00");
    expect(timer).toHaveClass("text-sale");
  });

  it("hết giờ gọi onExpire đúng 1 lần", () => {
    // Given
    const onExpire = vi.fn();
    render(
      <PaymentCountdownTimer expiresAt={expiresIn(2)} onExpire={onExpire} />,
    );

    // When: tua tới lúc hết giờ
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    // Then
    expect(screen.getByRole("timer")).toHaveTextContent("00:00");
    expect(onExpire).toHaveBeenCalledTimes(1);

    // When: tua thêm thời gian cũng không gọi lại lần 2
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it("expiresAt là null hoặc undefined thì luôn hiển thị 15:00", () => {
    // Given
    render(<PaymentCountdownTimer expiresAt={null} />);

    expect(screen.getByRole("timer")).toHaveTextContent("15:00");
    expect(screen.getByRole("timer")).toHaveAttribute(
      "aria-label",
      "Thời gian còn lại 15 phút 0 giây",
    );
  });
});
