import {
  newAddressSchema,
  type NewAddressFormData,
} from "../schemas/address.schema.ts";

export type { NewAddressFormData };

export function isNewAddressFormComplete(
  formData: NewAddressFormData,
): boolean {
  return newAddressSchema.safeParse(formData).success;
}
