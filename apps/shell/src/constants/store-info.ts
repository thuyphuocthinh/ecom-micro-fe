export const STORE_ROUTES = {
  HOME: "/",
  SEARCH: "/search",
  SALE_PRODUCTS: "/search?onSale=true",
  CART: "/cart",
  ORDERS: "/account/orders",
  SUPPORT: "/account/support",
  RETURNS_POLICY: "/policies/returns",
  PAYMENT_METHODS: "/policies/payments",
  CONTACT: "/contact",
} as const;

export const STORE_INFO = {
  brandName: "Ecom",
  hotlineDisplay: "1900 6868",
  hotlineHref: "tel:19006868",
  supportEmail: "support@ecomstore.vn",
  supportEmailHref: "mailto:support@ecomstore.vn",
  workingHours: "08:00 – 21:00 (Thứ 2 – Chủ nhật)",
  address: "Quận Cẩm Lệ, TP. Đà Nẵng",
} as const;
