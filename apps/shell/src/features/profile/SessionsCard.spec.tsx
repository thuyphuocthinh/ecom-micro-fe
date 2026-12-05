import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { SessionDto } from "@ecom/api";
import { toast } from "sonner";
import { AuthContext, type AuthContextValue } from "@/features/auth";
import { authService } from "@/services/auth.service.ts";
import type { UserProfile } from "@/types";
import { SessionsCard } from "./SessionsCard.tsx";

vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

const mockUser: UserProfile = {
  id: "u-1",
  email: "customer@example.com",
  displayName: "Nguyễn Văn A",
  role: "CUSTOMER",
  avatarUrl: null,
  hasPassword: true,
  googleLinked: false,
  createdAt: "2026-10-14T10:00:00.000Z",
};

const sampleSessions: SessionDto[] = [
  {
    id: "sess-current",
    deviceName:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/128.0.0.0 Safari/537.36",
    ipAddress: "::ffff:127.0.0.1",
    createdAt: "2026-12-04T08:00:00.000Z",
    lastUsedAt: "2026-12-04T14:00:00.000Z",
    current: true,
  },
  {
    id: "sess-iphone",
    deviceName:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
    ipAddress: "203.162.4.19",
    createdAt: "2026-12-03T10:00:00.000Z",
    lastUsedAt: "2026-12-04T12:30:00.000Z",
    current: false,
  },
  {
    id: "sess-ipad",
    deviceName:
      "Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
    ipAddress: "203.162.4.20",
    createdAt: "2026-12-02T10:00:00.000Z",
    lastUsedAt: "2026-12-04T09:15:00.000Z",
    current: false,
  },
];

function renderSessionsCard(
  status: AuthContextValue["status"] = "signedIn",
  initialEntry = "/account/profile",
) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  const authValue: AuthContextValue = {
    status,
    user: status === "signedIn" ? mockUser : null,
    login: vi.fn(),
    logout: vi.fn(),
  };

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={[initialEntry]}>
          <SessionsCard />
        </MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>,
  );
}

describe("SessionsCard", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("renders real sessions from GET /auth/sessions with parsed device names and IPs", async () => {
    vi.spyOn(authService, "listSessions").mockResolvedValue({
      data: sampleSessions,
      replayed: false,
    });

    renderSessionsCard();

    expect(await screen.findByText("Chrome trên Windows")).toBeInTheDocument();
    expect(screen.getByText("Thiết bị này")).toBeInTheDocument();
    expect(
      screen.getByText("IP 127.0.0.1 • Đang hoạt động"),
    ).toBeInTheDocument();

    expect(screen.getByText("Safari trên iOS")).toBeInTheDocument();
    expect(screen.getByText(/IP 203\.162\.4\.19/)).toBeInTheDocument();
    expect(screen.getByText("Safari trên iPadOS")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Đăng xuất thiết bị khác (2)" }),
    ).toBeInTheDocument();

    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(3);
    expect(within(rows[0]).getByText("Máy tính")).toBeInTheDocument();
    expect(
      within(rows[0]).getByTestId("session-icon-laptop"),
    ).toBeInTheDocument();
    expect(within(rows[1]).getByText("Di động")).toBeInTheDocument();
    expect(
      within(rows[1]).getByTestId("session-icon-mobile"),
    ).toBeInTheDocument();
    expect(within(rows[2]).getByText("Máy tính bảng")).toBeInTheDocument();
    expect(
      within(rows[2]).getByTestId("session-icon-tablet"),
    ).toBeInTheDocument();

    expect(
      within(rows[0]).queryByRole("button", { name: "Đăng xuất" }),
    ).toBeNull();
    expect(
      within(rows[1]).getByRole("button", { name: "Đăng xuất" }),
    ).toBeInTheDocument();
  });

  it("revokes a specific non-current session after confirmation", async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, "listSessions")
      .mockResolvedValueOnce({ data: sampleSessions, replayed: false })
      .mockResolvedValueOnce({
        data: [sampleSessions[0]],
        replayed: false,
      });
    const revokeSpy = vi
      .spyOn(authService, "revokeSession")
      .mockResolvedValue({ data: null as unknown as never, replayed: false });

    renderSessionsCard();

    await screen.findByText("Safari trên iOS");
    const rows = screen.getAllByRole("listitem");
    await user.click(
      within(rows[1]).getByRole("button", { name: "Đăng xuất" }),
    );

    const dialog = screen.getByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Đăng xuất" }));

    await waitFor(() => {
      expect(revokeSpy).toHaveBeenCalledWith("sess-iphone");
    });
    expect(toast.success).toHaveBeenCalledWith("Đã đăng xuất khỏi thiết bị");
    await waitFor(() => {
      expect(screen.queryByText("Safari trên iOS")).toBeNull();
    });
  });

  it("revokes all other sessions after confirmation", async () => {
    const user = userEvent.setup();
    vi.spyOn(authService, "listSessions")
      .mockResolvedValueOnce({ data: sampleSessions, replayed: false })
      .mockResolvedValueOnce({
        data: [sampleSessions[0]],
        replayed: false,
      });
    const revokeOthersSpy = vi
      .spyOn(authService, "revokeOtherSessions")
      .mockResolvedValue({ data: null as unknown as never, replayed: false });

    renderSessionsCard();

    await user.click(
      await screen.findByRole("button", {
        name: "Đăng xuất thiết bị khác (2)",
      }),
    );

    const dialog = screen.getByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Đăng xuất" }));

    await waitFor(() => {
      expect(revokeOthersSpy).toHaveBeenCalledTimes(1);
    });
    expect(toast.success).toHaveBeenCalledWith(
      "Đã đăng xuất tất cả thiết bị khác",
    );
    await waitFor(() => {
      expect(screen.queryByText("Safari trên iOS")).toBeNull();
    });
  });

  it("shows error state and retries when loading sessions fails", async () => {
    const user = userEvent.setup();
    const listSpy = vi
      .spyOn(authService, "listSessions")
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce({ data: [sampleSessions[0]], replayed: false });

    renderSessionsCard();

    expect(
      await screen.findByText(
        "Không tải được danh sách thiết bị đã đăng nhập.",
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Thử lại" }));

    expect(await screen.findByText("Chrome trên Windows")).toBeInTheDocument();
    expect(listSpy).toHaveBeenCalledTimes(2);
  });

  it("scrolls to and highlights matching ?sessionId from security alert email CTA (AC-22)", async () => {
    const scrollSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollSpy;
    vi.spyOn(authService, "listSessions").mockResolvedValue({
      data: sampleSessions,
      replayed: false,
    });

    renderSessionsCard("signedIn", "/account/profile?sessionId=sess-iphone");

    expect(await screen.findByText("Phiên được cảnh báo")).toBeInTheDocument();
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Kiểm tra phiên đăng nhập được đánh dấu");
    expect(
      within(alert).getByRole("link", { name: "đổi mật khẩu tài khoản" }),
    ).toHaveAttribute("href", "#pw-title");

    const rows = screen.getAllByRole("listitem");
    expect(rows[1]).toHaveAttribute("data-flagged", "true");
    expect(rows[0]).not.toHaveAttribute("data-flagged", "true");
    expect(scrollSpy).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "center",
    });
  });

  it("shows calm notice when ?sessionId from alert email is no longer active (AC-22)", async () => {
    vi.spyOn(authService, "listSessions").mockResolvedValue({
      data: sampleSessions,
      replayed: false,
    });

    renderSessionsCard("signedIn", "/account/profile?sessionId=sess-gone");

    expect(
      await screen.findByText(
        "Phiên được cảnh báo từ email đã được đăng xuất hoặc đã hết hạn.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
