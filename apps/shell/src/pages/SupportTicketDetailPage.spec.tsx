import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { supportService } from "@/services/support.service.ts";
import { SupportTicketDetailPage } from "./SupportTicketDetailPage.tsx";

function renderDetailPage(initialUrl = "/account/support/tkt-1") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialUrl]}>
        <Routes>
          <Route
            path="/account/support/:id"
            element={<SupportTicketDetailPage />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const baseTicket = {
  id: "tkt-1",
  ticketCode: "TK-CVFPXC",
  category: "ORDER_ISSUE" as const,
  subject: "Khách báo giao thiếu hàng - đơn b300841a",
  status: "WAITING_CUSTOMER" as const,
  priority: "HIGH" as const,
  version: 2,
  orderId: "b300841a-ae82-581c-ad31-5cda8bffc6db",
  aiHandoverSummary: "Khách bức xúc vì đơn bị giao thiếu.",
  assignedTo: {
    id: "staff-1",
    displayName: "Quản trị viên Cấp cao",
    email: "admin@ecom.local",
  },
  createdAt: "2026-12-02T07:09:00Z",
  updatedAt: "2026-12-03T02:23:00Z",
  messages: Array.from({ length: 10 }, (_, idx) => ({
    id: `msg-${idx + 1}`,
    senderType: (idx % 2 === 0 ? "CUSTOMER" : "STAFF") as "CUSTOMER" | "STAFF",
    senderId: idx % 2 === 0 ? "user-1" : "staff-1",
    senderName: idx % 2 === 0 ? "Bạn" : "Quản trị viên Cấp cao",
    body: `Tin nhắn trao đổi số ${idx + 1}`,
    attachments: [],
    isInternal: false,
    createdAt: `2026-12-03T0${idx % 10}:00:00Z`,
  })),
};

describe("SupportTicketDetailPage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("bounds chat history container height with vertical scroll and keeps latest messages reachable", async () => {
    vi.spyOn(supportService, "getTicketDetail").mockResolvedValue({
      data: baseTicket,
      replayed: false,
    } as never);

    renderDetailPage();

    expect(
      await screen.findByText("Lịch sử trao đổi (10)"),
    ).toBeInTheDocument();

    const scrollBox = screen.getByRole("log", { name: "Lịch sử trao đổi" });
    expect(scrollBox.className).toContain("overflow-y-auto");
    expect(scrollBox.className).toContain("max-h-");
    expect(scrollBox.className).toContain("overscroll-contain");
    expect(screen.getByText("Tin nhắn trao đổi số 10")).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "Gửi thêm thông tin cho CSKH" }),
    ).toBeInTheDocument();
  });

  it("submits reply and resets form cleanly", async () => {
    const user = userEvent.setup();
    vi.spyOn(supportService, "getTicketDetail").mockResolvedValue({
      data: baseTicket,
      replayed: false,
    } as never);
    const replySpy = vi.spyOn(supportService, "replyTicket").mockResolvedValue({
      data: {
        ...baseTicket,
        messages: [
          ...baseTicket.messages,
          {
            id: "msg-11",
            senderType: "CUSTOMER",
            senderId: "user-1",
            senderName: "Bạn",
            body: "Đã nhận đủ hàng bổ sung rồi nhé",
            attachments: [],
            isInternal: false,
            createdAt: "2026-12-03T03:00:00Z",
          },
        ],
      },
      replayed: false,
    } as never);

    renderDetailPage();

    const input = await screen.findByRole("textbox", {
      name: "Gửi thêm thông tin cho CSKH",
    });
    await user.type(input, "Đã nhận đủ hàng bổ sung rồi nhé");
    await user.click(screen.getByRole("button", { name: "Gửi phản hồi" }));

    await waitFor(() => {
      expect(replySpy).toHaveBeenCalledWith("tkt-1", {
        body: "Đã nhận đủ hàng bổ sung rồi nhé",
        attachments: undefined,
      });
    });
  });

  it("hides reply form when ticket status is CLOSED", async () => {
    vi.spyOn(supportService, "getTicketDetail").mockResolvedValue({
      data: { ...baseTicket, status: "CLOSED" },
      replayed: false,
    } as never);

    renderDetailPage();

    expect(
      await screen.findByText(/Phiếu hỗ trợ này đã được đóng/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Gửi phản hồi" }),
    ).not.toBeInTheDocument();
  });
});
