import { z } from "zod";

export const SUPPORT_TICKET_CATEGORIES = [
  "ORDER_ISSUE",
  "RETURN_REFUND",
  "PAYMENT",
  "PRODUCT_INQUIRY",
  "OTHER",
] as const;

export const createSupportTicketSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(4, "Vui lòng nhập tiêu đề tối thiểu 4 ký tự")
    .max(200, "Tiêu đề tối đa 200 ký tự"),
  category: z.enum(SUPPORT_TICKET_CATEGORIES),
  orderId: z
    .string()
    .trim()
    .max(64, "Mã đơn hàng tối đa 64 ký tự")
    .optional()
    .or(z.literal("")),
  description: z
    .string()
    .trim()
    .min(8, "Vui lòng mô tả chi tiết tối thiểu 8 ký tự")
    .max(4000, "Mô tả tối đa 4000 ký tự"),
});

export type CreateSupportTicketFormData = z.infer<
  typeof createSupportTicketSchema
>;

export const replySupportTicketSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập nội dung phản hồi")
    .max(4000, "Nội dung tối đa 4000 ký tự"),
});

export type ReplySupportTicketFormData = z.infer<
  typeof replySupportTicketSchema
>;
