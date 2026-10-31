import { forwardRef, useImperativeHandle, useMemo, useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { TextField, Dropdown } from "@ecom/ui";
import type { Province, Ward } from "@/types";
import {
  newAddressSchema,
  type NewAddressFormData,
} from "../schemas/address.schema.ts";

export type { NewAddressFormData };

export interface NewAddressFormHandle {
  validateAndGetValues: () => Promise<NewAddressFormData | null>;
  getValues: () => NewAddressFormData;
  isValid: () => boolean;
}

export interface NewAddressFormProps {
  formData?: NewAddressFormData;
  onChange?: (patch: Partial<NewAddressFormData>) => void;
  onValidityChange?: (isValid: boolean) => void;
  onProvinceChange?: (provinceCode: string) => void;
  provinces: Province[];
  wards: Ward[];
  isLoadingWards?: boolean;
}

export const NewAddressForm = forwardRef<
  NewAddressFormHandle,
  NewAddressFormProps
>(function NewAddressForm(
  {
    formData,
    onChange,
    onValidityChange,
    onProvinceChange,
    provinces,
    wards,
    isLoadingWards = false,
  },
  ref,
) {
  const {
    register,
    control,
    setValue,
    trigger,
    getValues,
    formState: { errors, isValid },
  } = useForm<NewAddressFormData>({
    resolver: zodResolver(newAddressSchema),
    mode: "onTouched",
    values: formData,
    defaultValues: formData ?? {
      recipientName: "",
      phone: "",
      provinceCode: "",
      wardCode: "",
      street: "",
    },
  });

  useImperativeHandle(ref, () => ({
    validateAndGetValues: async () => {
      const valid = await trigger();
      if (!valid) return null;
      return getValues();
    },
    getValues,
    isValid: () => isValid,
  }));

  useEffect(() => {
    onValidityChange?.(isValid);
  }, [isValid, onValidityChange]);

  const provinceCode =
    useWatch({ control, name: "provinceCode" }) || formData?.provinceCode || "";
  const wardCode =
    useWatch({ control, name: "wardCode" }) || formData?.wardCode || "";

  const provinceOptions = useMemo(
    () =>
      provinces.map((p) => ({
        value: p.code,
        label: p.fullName || p.name,
      })),
    [provinces],
  );

  const wardOptions = useMemo(
    () =>
      wards.map((w) => ({
        value: w.code,
        label: w.fullName || w.name,
      })),
    [wards],
  );

  return (
    <div className="space-y-4 pt-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Recipient Name */}
        <TextField
          id="recipientName"
          label="Họ và tên người nhận"
          autoComplete="name"
          placeholder="Nguyễn Văn A…"
          error={errors.recipientName?.message}
          {...register("recipientName", {
            onChange: (e) => onChange?.({ recipientName: e.target.value }),
          })}
        />

        {/* Phone */}
        <TextField
          id="phone"
          label="Số điện thoại"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          placeholder="0901 234 567"
          error={errors.phone?.message}
          {...register("phone", {
            onChange: (e) => onChange?.({ phone: e.target.value }),
          })}
        />

        {/* Province */}
        <Dropdown
          id="province"
          label="Tỉnh, thành phố"
          placeholder="Chọn tỉnh, thành phố"
          options={provinceOptions}
          value={provinceCode}
          onChange={(val) => {
            setValue("provinceCode", val, { shouldValidate: true });
            setValue("wardCode", "", { shouldValidate: true });
            onChange?.({ provinceCode: val, wardCode: "" });
            onProvinceChange?.(val);
          }}
          error={errors.provinceCode?.message}
          searchable
          searchPlaceholder="Tìm tỉnh, thành phố…"
        />

        {/* Ward */}
        <Dropdown
          id="ward"
          label="Phường, xã"
          placeholder={isLoadingWards ? "Đang tải…" : "Chọn phường, xã"}
          options={wardOptions}
          value={wardCode}
          onChange={(val) => {
            setValue("wardCode", val, { shouldValidate: true });
            onChange?.({ wardCode: val });
          }}
          disabled={!provinceCode || isLoadingWards}
          error={errors.wardCode?.message}
          searchable
          searchPlaceholder="Tìm phường, xã…"
        />

        {/* Street */}
        <div className="sm:col-span-2">
          <TextField
            id="street"
            label="Số nhà, tên đường"
            autoComplete="address-line1"
            placeholder="12 Đường Thử…"
            error={errors.street?.message}
            {...register("street", {
              onChange: (e) => onChange?.({ street: e.target.value }),
            })}
          />
        </div>
      </div>
    </div>
  );
});
