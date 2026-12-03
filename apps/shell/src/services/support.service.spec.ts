import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@ecom/api";
import { supportService } from "./support.service.ts";

vi.mock("@ecom/api", async () => {
  const actual = await vi.importActual<typeof import("@ecom/api")>("@ecom/api");
  return {
    ...actual,
    api: {
      ...actual.api,
      get: vi.fn(),
      post: vi.fn(),
    },
    createIdempotencyKey: vi.fn(() => "idem-test-key"),
  };
});

describe("supportService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls typed /support/tickets POST with idempotencyKey on createTicket", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { id: "tkt_1", ticketCode: "TK-000001" },
      replayed: false,
    } as never);

    const payload = {
      subject: "Đơn thiếu hàng",
      description: "Đơn hàng giao thiếu 1 sản phẩm",
      category: "ORDER_ISSUE" as const,
    };

    const res = await supportService.createTicket(payload);
    expect(res.data.id).toBe("tkt_1");
    expect(api.post).toHaveBeenCalledWith("/support/tickets", {
      body: payload,
      idempotencyKey: "idem-test-key",
    });
  });

  it("calls typed /support/tickets GET with pagination defaults on listMyTickets", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: [],
      meta: { hasMore: false, page: 1, limit: 10, total: 0 },
      replayed: false,
    } as never);

    await supportService.listMyTickets({ status: "OPEN" });
    expect(api.get).toHaveBeenCalledWith("/support/tickets", {
      query: { status: "OPEN", page: 1, limit: 10 },
    });
  });

  it("calls typed /support/tickets/{id} GET and /messages POST using params", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { id: "tkt_1" },
      replayed: false,
    } as never);
    vi.mocked(api.post).mockResolvedValueOnce({
      data: { id: "tkt_1" },
      replayed: false,
    } as never);

    await supportService.getTicketDetail("tkt_1");
    expect(api.get).toHaveBeenCalledWith("/support/tickets/{id}", {
      params: { id: "tkt_1" },
    });

    await supportService.replyTicket("tkt_1", { body: "Bổ sung mã vận đơn" });
    expect(api.post).toHaveBeenCalledWith("/support/tickets/{id}/messages", {
      params: { id: "tkt_1" },
      body: { body: "Bổ sung mã vận đơn" },
      idempotencyKey: "idem-test-key",
    });
  });
});
