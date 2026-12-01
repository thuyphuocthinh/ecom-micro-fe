export const AI_CHAT_ROUTES = {
  GUEST_CHAT: "/ai/guest/chat",
  GUEST_STOP: "/ai/guest/stop",
  USER_CHAT: "/ai/chat",
  USER_STOP: "/ai/stop",
  RECONNECT_STREAM: "/ai/stream",
  APPROVE: "/ai/approve",
} as const;

export const AI_SSE_HEADERS = {
  SESSION_ID: "x-playground-session",
} as const;

/** Event names chuẩn Vercel AI UI Message Stream từ backend */
export const AI_UPSTREAM_EVENTS = {
  START: "start",
  TEXT_DELTA: "text-delta",
  DATA_REPLY: "data-reply",
  TOOL_INPUT: "tool-input-available",
  TOOL_OUTPUT: "tool-output-available",
  ERROR: "error",
} as const;

export const AI_UPSTREAM_ERROR_PREFIX = "⚠️ Lỗi";

/** Domain event nội bộ UI layer */
export const AI_STREAM_EVENTS = {
  MESSAGE_STARTED: "message-started",
  TEXT_DELTA: "text-delta",
  TEXT_REPLACED: "text-replaced",
  TOOL_STARTED: "tool-started",
  TOOL_FINISHED: "tool-finished",
  STREAM_ERROR: "stream-error",
} as const;

export const AI_TOOL_NAMES = {
  SEARCH_PRODUCTS: "search_products",
  GET_PRODUCT_DETAIL: "get_product_detail",
  ADD_TO_CART: "add_to_cart",
  SET_CART_ITEM_QTY: "set_cart_item_qty",
  REMOVE_CART_ITEM: "remove_cart_item",
  PREPARE_CHECKOUT_DRAFT: "prepare_checkout_draft",
} as const;

export const AI_CART_MUTATING_TOOLS: ReadonlySet<string> = new Set([
  AI_TOOL_NAMES.ADD_TO_CART,
  AI_TOOL_NAMES.SET_CART_ITEM_QTY,
  AI_TOOL_NAMES.REMOVE_CART_ITEM,
]);

export const AI_COMPOSER_LIMITS = {
  MIN_HEIGHT_PX: 44,
  MAX_HEIGHT_PX: 120,
} as const;

export const AI_CHECKOUT_DRAFT_TYPE = "checkout_draft" as const;

export const AI_UI_COPY = {
  DEFAULT_ERROR: "Chưa gửi được tin nhắn lúc này. Bạn thử lại nhé.",
  RECONNECT_RECOVERED:
    "Mạng vừa chập chờn — Trợ lý đã tự nối lại cuộc trò chuyện cho bạn.",
  GUEST_GREETING:
    "Chào bạn! Mình là trợ lý mua sắm Ecom. Bạn muốn tìm sản phẩm nào hôm nay?",
  CUSTOMER_GREETING: (name?: string | null) =>
    name
      ? `Chào ${name}! Mình có thể giúp bạn tìm đồ, áp mã giảm giá, ước tính phí giao hàng hoặc xem đơn hàng.`
      : "Chào bạn! Mình có thể giúp bạn tìm đồ, áp mã giảm giá, ước tính phí giao hàng hoặc xem đơn hàng.",
} as const;

export const AI_STARTER_OPTIONS = {
  GUEST: [
    {
      label: "Tìm áo thun đen còn hàng dưới 300k",
      description: "Lọc nhanh theo màu sắc, mức giá và tình trạng kho",
    },
    {
      label: "Cửa hàng đang có những danh mục nào?",
      description: "Xem các nhóm sản phẩm nổi bật hiện có",
    },
    {
      label: "Tìm giúp mình tai nghe hoặc balo đi làm",
      description: "Gợi ý các mẫu đang bán chạy",
    },
  ],
  CUSTOMER: [
    {
      label: "Kiểm tra mã giảm giá dùng được hôm nay",
      description: "Xem voucher hiện có và mức giảm áp dụng cho giỏ hàng",
    },
    {
      label: "Tính tổng đơn hàng gồm phí ship và voucher",
      description: "Lên bản nháp kiểm tra trước khi chuyển sang thanh toán",
    },
    {
      label: "Theo dõi đơn hàng gần nhất của tôi",
      description: "Kiểm tra nhanh trạng thái xử lý và giao vận",
    },
    {
      label: "Gợi ý áo thun đang giảm giá còn size M",
      description: "Tìm sản phẩm khuyến mãi còn hàng để thêm giỏ nhanh",
    },
  ],
} as const;
