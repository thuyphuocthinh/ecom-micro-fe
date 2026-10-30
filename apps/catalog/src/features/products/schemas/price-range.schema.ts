import { z } from "zod";

export const priceRangeFilterSchema = z
  .object({
    minPrice: z
      .union([z.number(), z.string().trim()])
      .optional()
      .transform((val) => {
        if (val === "" || val === undefined || val === null) return undefined;
        const num = Number(val);
        return isNaN(num) ? NaN : num;
      })
      .refine((val) => val === undefined || (!isNaN(val) && val >= 0), {
        message: "Giá tối thiểu không hợp lệ",
      }),
    maxPrice: z
      .union([z.number(), z.string().trim()])
      .optional()
      .transform((val) => {
        if (val === "" || val === undefined || val === null) return undefined;
        const num = Number(val);
        return isNaN(num) ? NaN : num;
      })
      .refine((val) => val === undefined || (!isNaN(val) && val >= 0), {
        message: "Giá tối đa không hợp lệ",
      }),
  })
  .superRefine((data, ctx) => {
    if (
      data.minPrice !== undefined &&
      data.maxPrice !== undefined &&
      !isNaN(data.minPrice) &&
      !isNaN(data.maxPrice) &&
      data.minPrice > data.maxPrice
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["maxPrice"],
        message: "Giá tối thiểu phải nhỏ hơn hoặc bằng giá tối đa",
      });
    }
  });

export type PriceRangeFormInput = {
  minPrice?: string | number;
  maxPrice?: string | number;
};

export type PriceRangeFormValues = z.infer<typeof priceRangeFilterSchema>;
