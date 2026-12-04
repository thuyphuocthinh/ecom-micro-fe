import { memo } from "react";
import { Link, useNavigate } from "react-router";
import {
  Avatar,
  DropdownMenu,
  DropdownMenuHeader,
  DropdownMenuItem,
  DropdownMenuDivider,
} from "@ecom/ui";
import { useAuth, useHasSession } from "@/features/auth";
import { useCartCount } from "@/hooks/common/useCartCount.ts";
import { getUserAvatarInfo } from "@/utils/user.ts";
import { formatCartAriaLabel } from "@/utils/cart.ts";
import { Icon } from "@/components/common/Icon.tsx";
import { CategoryNav } from "@/components/CategoryNav.tsx";
import { prefetchOnIntent } from "@/libs/remote-loaders.ts";
import { HeaderSearch } from "@/features/search/HeaderSearch.tsx";
import { NotificationBell } from "@/features/notifications";

interface CartButtonProps {
  cartCount: number;
}

const CartButton = memo(function CartButton({ cartCount }: CartButtonProps) {
  const cartAriaLabel = formatCartAriaLabel(cartCount);
  return (
    <Link
      to="/cart"
      aria-label={cartAriaLabel}
      {...prefetchOnIntent("/cart")}
      className="inline-flex items-center gap-2 min-h-11 px-3 rounded-control text-ink font-semibold text-[14.5px] hover:bg-ink/6 transition-colors"
    >
      <Icon name="cart" size={20} className="size-5" />
      <span className="hidden sm:inline">Giỏ hàng</span>
      {cartCount > 0 && (
        <span
          aria-hidden="true"
          className="tnum min-w-[22px] h-[22px] px-1.5 rounded-full bg-brand text-white text-xs font-bold inline-flex items-center justify-center"
        >
          {cartCount}
        </span>
      )}
    </Link>
  );
});

export function Header() {
  const { status, user, logout } = useAuth();
  // Asked as soon as there is a login, together with /users/me, not after it (AC-3 of the
  // performance work); a guest counts the cart kept in this browser (AC-21)
  const { cartCount } = useCartCount(useHasSession());
  const navigate = useNavigate();
  const { displayName, initial, avatarUrl } = getUserAvatarInfo(user);

  return (
    <header className="bg-white border-b border-line text-ink">
      {/* Announcement Bar */}
      <div className="bg-ink text-white text-[13.5px]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-10 py-2.5 flex justify-between items-center gap-6 flex-wrap">
          <span>Miễn phí vận chuyển cho mọi đơn hàng</span>
          <span className="text-[#c9d3ff] hidden sm:inline">
            Đổi trả trong 7 ngày nếu hàng lỗi
          </span>
        </div>
      </div>

      {/* Main Bar */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-10 py-4 flex items-center justify-between gap-6 sm:gap-8 flex-wrap">
        <Link
          to="/"
          aria-label="Ecom, về trang chủ"
          translate="no"
          className="font-head font-bold text-3xl tracking-tight text-ink min-h-11 inline-flex items-center"
        >
          ecom<span className="text-brand">.</span>
        </Link>

        {/* Search */}
        <HeaderSearch />

        {/* Account & Cart Nav */}
        <nav
          aria-label="Tài khoản và giỏ hàng"
          className="flex items-center gap-2 sm:gap-3"
        >
          {/* Giỏ hàng to the LEFT */}
          <CartButton cartCount={cartCount} />

          {status === "signedIn" && <NotificationBell />}

          {/* Account Section to the RIGHT */}
          {status === "checking" ? (
            <div
              data-testid="auth-skeleton"
              className="h-9 w-24 animate-pulse rounded bg-slate-200"
            />
          ) : status === "signedIn" ? (
            <DropdownMenu
              align="right"
              trigger={({ isOpen }) => (
                <div
                  aria-label={`Tài khoản của ${displayName}`}
                  role="button"
                  tabIndex={0}
                  className="inline-flex items-center gap-2 min-h-11 px-2.5 rounded-control text-ink font-semibold text-[14.5px] hover:bg-ink/6 transition-colors cursor-pointer select-none"
                >
                  <Avatar
                    src={avatarUrl}
                    alt={displayName}
                    fallback={initial}
                    size="sm"
                  />
                  <span className="max-w-[120px] truncate hidden md:inline">
                    {displayName}
                  </span>
                  <Icon
                    name="chevron-down"
                    size={16}
                    className={`text-muted transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </div>
              )}
            >
              <DropdownMenuHeader>
                <p className="text-sm font-bold text-ink truncate">
                  {displayName}
                </p>
                <p className="text-xs text-muted truncate">{user?.email}</p>
              </DropdownMenuHeader>

              <DropdownMenuItem onClick={() => navigate("/account/profile")}>
                <Icon name="user" size={18} className="text-muted shrink-0" />
                <span>Hồ sơ của tôi</span>
              </DropdownMenuItem>

              <DropdownMenuItem onClick={() => navigate("/account/orders")}>
                <Icon name="orders" size={18} className="text-muted shrink-0" />
                <span>Đơn hàng của tôi</span>
              </DropdownMenuItem>

              <DropdownMenuDivider />

              <DropdownMenuItem danger onClick={logout}>
                <Icon name="logout" size={18} className="shrink-0" />
                <span>Đăng xuất</span>
              </DropdownMenuItem>
            </DropdownMenu>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 min-h-11 px-3 rounded-control text-ink font-semibold text-[14.5px] hover:bg-ink/6 transition-colors"
            >
              <Icon name="user" size={20} className="size-5" />
              <span>Đăng nhập</span>
            </Link>
          )}
        </nav>
      </div>

      {/* Category Nav: the categories come from the API */}
      <CategoryNav />
    </header>
  );
}
