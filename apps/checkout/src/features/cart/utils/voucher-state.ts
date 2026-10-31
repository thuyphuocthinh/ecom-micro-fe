import type { VoucherListState } from "../components/VoucherPicker.tsx";

/**
 * Xác định trạng thái hiển thị của danh sách Voucher.
 * Áp dụng mô hình State Machine rõ ràng, loại bỏ hoàn toàn nested ternaries.
 *
 * @param isListRequested Người dùng đã nhấn mở danh sách voucher hay chưa
 * @param isError Trạng thái lỗi của query
 * @param isFetching Trạng thái đang tải dữ liệu của query
 * @returns VoucherListState: "idle" | "loading" | "error" | "ready"
 */
export function resolveVoucherListState(
  isListRequested: boolean,
  isError: boolean,
  isFetching: boolean,
): VoucherListState {
  if (!isListRequested) {
    return "idle";
  }
  if (isError) {
    return "error";
  }
  if (isFetching) {
    return "loading";
  }
  return "ready";
}
