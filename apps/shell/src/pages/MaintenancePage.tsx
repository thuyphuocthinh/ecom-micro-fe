import { Button, Icon } from "@ecom/ui";

export function MaintenancePage() {
  const handleRetry = () => {
    window.location.href = "/";
  };

  return (
    <div className="flex min-h-[500px] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mb-6 flex size-20 items-center justify-center rounded-2xl bg-brand-tint text-brand shadow-sm">
        <Icon name="clock" size={40} strokeWidth={2} />
      </div>

      <span className="mb-2 inline-flex items-center rounded-full bg-surface-sunken px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted">
        Mã lỗi: 503 • Hệ thống tạm dừng
      </span>

      <h1 className="font-head text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        Hệ Thống Đang Được Bảo Trì
      </h1>

      <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-2 sm:text-base">
        Chúng tôi đang tiến hành nâng cấp hạ tầng định kỳ để mang lại trải
        nghiệm mua sắm mượt mà hơn. Quá trình này sẽ hoàn tất trong ít phút.
      </p>

      <div className="mt-8 flex items-center gap-3">
        <Button variant="primary" size="md" onClick={handleRetry}>
          Thử kết nối lại
        </Button>
      </div>
    </div>
  );
}

export default MaintenancePage;
