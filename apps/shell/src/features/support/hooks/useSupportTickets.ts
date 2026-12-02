import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { queryKeys } from "@/constants/queryKeys.ts";
import { supportService } from "@/services/support.service.ts";
import type { CreateSupportTicketPayload, SupportTicketStatus } from "@/types";

export function useMySupportTicketsQuery(params?: {
  status?: SupportTicketStatus;
  page?: number;
}) {
  return useQuery({
    queryKey: queryKeys.support.list(params ?? {}),
    queryFn: () => supportService.listMyTickets(params),
  });
}

export function useMySupportTicketDetailQuery(ticketId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.support.detail(ticketId),
    queryFn: async () => (await supportService.getTicketDetail(ticketId!)).data,
    enabled: Boolean(ticketId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status && status !== "CLOSED" && status !== "RESOLVED"
        ? 15_000
        : false;
    },
    refetchIntervalInBackground: false,
  });
}

export function useCreateSupportTicketMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateSupportTicketPayload) =>
      (await supportService.createTicket(payload)).data,
    onSuccess: (ticket) => {
      toast.success(`Đã gửi phiếu hỗ trợ #${ticket.ticketCode}`);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.support.all });
    },
  });
}

export function useReplySupportTicketMutation(ticketId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: string) =>
      (await supportService.replyTicket(ticketId, body)).data,
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.support.detail(ticketId), updated);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.support.all });
    },
  });
}
