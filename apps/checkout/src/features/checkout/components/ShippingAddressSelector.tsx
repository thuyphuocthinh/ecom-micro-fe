import { Tag, RadioGroup } from "@ecom/ui";
import type { Address, Province, Ward } from "@/types";
import {
  NewAddressForm,
  type NewAddressFormData,
  type NewAddressFormHandle,
} from "./NewAddressForm.tsx";

export interface ShippingAddressSelectorProps {
  addresses: Address[];
  selectedAddressId: string | "new";
  onSelectAddress: (id: string | "new") => void;
  newAddressFormRef?: React.Ref<NewAddressFormHandle>;
  newAddressData?: NewAddressFormData;
  onChangeNewAddress?: (patch: Partial<NewAddressFormData>) => void;
  onNewAddressValidityChange?: (isValid: boolean) => void;
  onProvinceChange?: (provinceCode: string) => void;
  provinces: Province[];
  wards: Ward[];
  isLoadingWards?: boolean;
}

export function ShippingAddressSelector({
  addresses,
  selectedAddressId,
  onSelectAddress,
  newAddressFormRef,
  newAddressData,
  onChangeNewAddress,
  onNewAddressValidityChange,
  onProvinceChange,
  provinces,
  wards,
  isLoadingWards,
}: ShippingAddressSelectorProps) {
  const isNew = selectedAddressId === "new";

  return (
    <section
      aria-labelledby="addr-title"
      className="bg-canvas border border-line rounded-2xl p-6 flex flex-col gap-4 shadow-sm"
    >
      <h2 id="addr-title" className="font-head text-xl font-bold text-ink">
        Địa chỉ giao hàng
      </h2>

      <RadioGroup
        name="shipping_address"
        value={selectedAddressId}
        onChange={(val) => onSelectAddress(val)}
      >
        {addresses.map((address) => {
          const fullAddress = `${address.street}, ${address.wardName}, ${address.provinceName}`;

          return (
            <RadioGroup.Item
              key={address.id}
              value={address.id}
              label={
                <span className="flex items-center gap-2">
                  <span>{address.label || "Địa chỉ"}</span>
                  {address.isDefault && (
                    <Tag tone="brand" className="text-xs">
                      Mặc định
                    </Tag>
                  )}
                </span>
              }
              description={
                <span className="flex flex-col gap-0.5">
                  <span className="text-ink">
                    {address.recipientName},{" "}
                    <span className="font-mono text-muted">
                      {address.phone}
                    </span>
                  </span>
                  <span className="text-muted">{fullAddress}</span>
                </span>
              }
            />
          );
        })}

        {/* Option: Giao tới địa chỉ khác */}
        <RadioGroup.Item value="new" label="Giao tới địa chỉ khác" />
      </RadioGroup>

      {/* Form for new address */}
      {isNew && (
        <div className="border-t border-line pt-4">
          <NewAddressForm
            ref={newAddressFormRef}
            formData={newAddressData}
            onChange={onChangeNewAddress}
            onValidityChange={onNewAddressValidityChange}
            onProvinceChange={onProvinceChange}
            provinces={provinces}
            wards={wards}
            isLoadingWards={isLoadingWards}
          />
        </div>
      )}
    </section>
  );
}
