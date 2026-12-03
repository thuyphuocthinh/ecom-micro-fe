import { api, type AiUploadedImageDto } from "@ecom/api";

export type ImageUploadFolder = "ai-chat" | "support-tickets";

export const uploadService = {
  async uploadImage(
    file: File,
    folder: ImageUploadFolder,
    options?: { silent?: boolean },
  ): Promise<AiUploadedImageDto> {
    const formData = new FormData();
    formData.append("file", file);
    const res = await api.post("/uploads/images", {
      query: { folder },
      body: formData,
      silent: options?.silent,
    });
    return res.data;
  },
};
