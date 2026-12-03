import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ApiError } from "@ecom/api";
import { Button, Dropdown, ImageUploader, TextField, Textarea } from "@ecom/ui";
import { toast } from "sonner";
import { uploadService } from "@/services/upload.service.ts";
import type { SupportTicketCategory, SupportTicketDetail } from "@/types";
import { SUPPORT_CATEGORY_OPTIONS } from "../constants/support.constants.ts";
import { useCreateSupportTicketMutation } from "../hooks/useSupportTickets.ts";
import {
  createSupportTicketSchema,
  type CreateSupportTicketFormData,
} from "../schemas/support.schema.ts";

export interface SupportTicketFormProps {
  compact?: boolean;
  submitLabel?: string;
  aiSessionId?: string | null;
  transcript?: Array<{ role: "user" | "assistant"; content: string }>;
  onCancel: () => void;
  onCreated: (ticket: SupportTicketDetail) => void;
}

export function SupportTicketForm({
  compact = false,
  submitLabel = "Gửi yêu cầu",
  aiSessionId,
  transcript,
  onCancel,
  onCreated,
}: SupportTicketFormProps) {
  const createTicket = useCreateSupportTicketMutation();
  const [attachments, setAttachments] = useState<string[]>([]);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateSupportTicketFormData>({
    resolver: zodResolver(createSupportTicketSchema),
    mode: "onTouched",
    defaultValues: {
      subject: "",
      category: "ORDER_ISSUE",
      orderId: "",
      description: "",
    },
  });

  const selectedCategory = useWatch({ control, name: "category" });

  const onSubmit = async (data: CreateSupportTicketFormData) => {
    try {
      const ticket = await createTicket.mutateAsync({
        subject: data.subject,
        description: data.description,
        category: data.category,
        orderId: data.orderId?.trim() || undefined,
        aiSessionId: aiSessionId ?? undefined,
        transcript:
          transcript && transcript.length > 0 ? transcript : undefined,
        attachments: attachments.length > 0 ? attachments : undefined,
      });
      reset();
      setAttachments([]);
      onCreated(ticket);
    } catch {
      // Backend error is intercepted by api.onError and displayed as toast
    }
  };

  const isPending = createTicket.isPending || isSubmitting;

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className={compact ? "space-y-3" : "space-y-4"}
    >
      <div
        className={
          compact ? "space-y-3" : "grid grid-cols-1 sm:grid-cols-2 gap-4"
        }
      >
        <TextField
          label="Tiêu đề vấn đề"
          placeholder="VD: Đơn hàng giao thiếu sản phẩm"
          maxLength={200}
          error={errors.subject?.message}
          {...register("subject")}
        />
        <Dropdown
          label="Danh mục"
          value={selectedCategory}
          onChange={(val) =>
            setValue("category", val as SupportTicketCategory, {
              shouldValidate: true,
              shouldTouch: true,
            })
          }
          options={SUPPORT_CATEGORY_OPTIONS}
          error={errors.category?.message}
        />
      </div>

      <TextField
        label="Mã đơn hàng liên quan (không bắt buộc)"
        placeholder="VD: ord_..."
        maxLength={64}
        error={errors.orderId?.message}
        {...register("orderId")}
      />

      <Textarea
        label="Mô tả chi tiết"
        size={compact ? "sm" : "md"}
        rows={4}
        placeholder="Mô tả rõ vấn đề bạn cần nhân viên CSKH hỗ trợ..."
        maxLength={4000}
        error={errors.description?.message}
        {...register("description")}
      />

      <ImageUploader
        urls={attachments}
        disabled={isPending}
        maxCount={5}
        onChange={setAttachments}
        onUpload={async (file) => {
          const uploaded = await uploadService.uploadImage(
            file,
            "support-tickets",
            { silent: true },
          );
          return uploaded.url;
        }}
        onLimitReached={(max) =>
          toast.warning(`Tối đa ${max} ảnh đính kèm mỗi tin nhắn`)
        }
        extractErrorMessage={(err) =>
          err instanceof ApiError
            ? err.userMessage
            : err instanceof Error
              ? err.message
              : "Không thể tải ảnh lên lúc này."
        }
      />

      <div className="flex items-center justify-end gap-2 pt-1">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Hủy
        </Button>
        <Button type="submit" variant="primary" size="sm" loading={isPending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
