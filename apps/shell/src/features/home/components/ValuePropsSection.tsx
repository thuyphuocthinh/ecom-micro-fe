import { Icon } from "@ecom/ui";
import { VALUE_PROPS } from "@/features/home/data/home-data.ts";
import type { ValuePropTone } from "@/features/home/types/home.ts";

const TONE_STYLES: Record<
  ValuePropTone,
  { iconBox: string; badge: string; orb: string }
> = {
  brand: {
    iconBox: "bg-brand-tint text-brand",
    badge: "bg-brand-tint text-brand",
    orb: "bg-brand-tint/60",
  },
  ok: {
    iconBox: "bg-ok-tint text-ok",
    badge: "bg-ok-tint text-ok",
    orb: "bg-ok-tint/60",
  },
  warn: {
    iconBox: "bg-warn-tint text-warn",
    badge: "bg-warn-tint text-warn",
    orb: "bg-warn-tint/70",
  },
};

export function ValuePropsSection() {
  return (
    <section
      aria-labelledby="why-title"
      className="max-w-[1280px] mx-auto px-4 sm:px-10 py-10 sm:py-14"
    >
      <div className="border-t border-line pt-10 sm:pt-12 mb-7 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2
            id="why-title"
            className="font-head text-2xl sm:text-3xl font-bold text-ink"
          >
            Vì sao mua ở đây
          </h2>
          <p className="text-sm sm:text-[15px] text-muted mt-1.5">
            Mỗi bước giữ hàng, thanh toán và hoàn tiền đều được hệ thống xử lý
            minh bạch.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
        {VALUE_PROPS.map((prop) => {
          const styles = TONE_STYLES[prop.tone];
          return (
            <article
              key={prop.id}
              className="group relative overflow-hidden rounded-[20px] border border-line bg-card p-6 sm:p-7 flex flex-col transition-all duration-200 hover:-translate-y-1 hover:border-brand/30 hover:shadow-md"
            >
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute -right-8 -top-8 size-28 rounded-full transition-transform duration-300 group-hover:scale-110 ${styles.orb}`}
              />

              <div className="relative z-10 flex items-center justify-between gap-3">
                <div
                  className={`size-12 rounded-2xl flex items-center justify-center shrink-0 ${styles.iconBox}`}
                >
                  <Icon name={prop.iconName} size={24} />
                </div>
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold tracking-tight ${styles.badge}`}
                >
                  {prop.badge}
                </span>
              </div>

              <h3 className="relative z-10 font-head text-[18px] sm:text-[19px] font-bold text-ink mt-5 mb-2 leading-snug">
                {prop.title}
              </h3>
              <p className="relative z-10 text-sm text-ink-2 leading-relaxed">
                {prop.description}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
