export const AI_CHAT_ROUTES = {
  GUEST_CHAT: "/ai/guest/chat",
  GUEST_STOP: "/ai/guest/stop",
  GUEST_STREAM: "/ai/guest/stream",
  USER_CHAT: "/ai/chat",
  USER_STOP: "/ai/stop",
  RECONNECT_STREAM: "/ai/stream",
  HISTORY: "/ai/history",
  SESSIONS: "/ai/sessions",
  SESSION_BY_ID: "/ai/sessions/{sessionId}",
  APPROVE: "/ai/approve",
  UPLOAD_IMAGE: "/ai/images",
} as const;

export const AI_SSE_HEADERS = {
  SESSION_ID: "x-playground-session",
  GUEST_ID: "X-Guest-Id",
} as const;

export const AI_GUEST_ID_STORAGE_KEY = "ecom.ai.guestId" as const;
export const AI_SESSION_STORAGE_PREFIX = "ecom.ai.session:" as const;
export const AI_HISTORY_LIMIT = 40;
export const AI_SESSIONS_PAGE_SIZE = 20;

/** Event names chuẩn Vercel AI UI Message Stream từ backend */
export const AI_UPSTREAM_EVENTS = {
  START: "start",
  TEXT_DELTA: "text-delta",
  DATA_REPLY: "data-reply",
  DATA_APPROVAL: "data-approval",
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
  APPROVAL_REQUESTED: "approval-requested",
  STREAM_ERROR: "stream-error",
} as const;

export const AI_TOOL_NAMES = {
  SEARCH_PRODUCTS: "search_products",
  GET_PRODUCT_DETAIL: "get_product_detail",
  ADD_TO_CART: "add_to_cart",
  SET_CART_ITEM_QTY: "set_cart_item_qty",
  REMOVE_CART_ITEM: "remove_cart_item",
  PREPARE_CHECKOUT_DRAFT: "prepare_checkout_draft",
  CANCEL_MY_ORDER: "cancel_my_order",
  REORDER_FROM_ORDER: "reorder_from_order",
  CREATE_SUPPORT_TICKET: "create_support_ticket",
} as const;

export const AI_CART_MUTATING_TOOLS: ReadonlySet<string> = new Set([
  AI_TOOL_NAMES.ADD_TO_CART,
  AI_TOOL_NAMES.SET_CART_ITEM_QTY,
  AI_TOOL_NAMES.REMOVE_CART_ITEM,
  AI_TOOL_NAMES.REORDER_FROM_ORDER,
]);

export const AI_APPROVAL_TOOL_TITLES: Readonly<Record<string, string>> = {
  [AI_TOOL_NAMES.CANCEL_MY_ORDER]: "Xác nhận hủy đơn hàng",
};

export const AI_IMAGE_LIMITS = {
  MAX_ATTACHMENTS: 3,
  MAX_BYTES: 5 * 1024 * 1024,
  ACCEPT: "image/jpeg,image/png,image/webp",
} as const;

export const AI_TOOL_LABELS: Readonly<Record<string, string>> = {
  search_products: "Đang tìm kiếm sản phẩm...",
  suggest_products: "Đang gợi ý sản phẩm...",
  get_product_detail: "Đang xem chi tiết sản phẩm...",
  get_categories: "Đang tải danh mục sản phẩm...",
  get_product_facets: "Đang lọc danh mục sản phẩm...",
  search_help_docs: "Đang tra cứu chính sách & hướng dẫn...",
  get_cart: "Đang kiểm tra giỏ hàng...",
  add_to_cart: "Đang thêm sản phẩm vào giỏ...",
  set_cart_item_qty: "Đang cập nhật số lượng giỏ hàng...",
  remove_cart_item: "Đang xóa sản phẩm khỏi giỏ...",
  list_my_vouchers: "Đang kiểm tra mã giảm giá...",
  preview_voucher: "Đang tính mức giảm của voucher...",
  find_best_voucher_for_cart: "Đang tìm mã giảm giá tốt nhất...",
  list_my_addresses: "Đang kiểm tra sổ địa chỉ...",
  estimate_shipping_fee: "Đang ước tính phí vận chuyển...",
  list_my_orders: "Đang tải danh sách đơn hàng...",
  get_order_detail: "Đang xem chi tiết đơn hàng...",
  prepare_checkout_draft: "Đang lập bản nháp thanh toán...",
  cancel_my_order: "Đang xử lý yêu cầu hủy đơn hàng...",
  reorder_from_order: "Đang thêm lại sản phẩm từ đơn cũ...",
  create_support_ticket: "Đang tạo phiếu hỗ trợ chuyển CSKH...",
};

export const AI_COMPOSER_LIMITS = {
  MIN_HEIGHT_PX: 44,
  MAX_HEIGHT_PX: 120,
  MAX_PROMPT_LENGTH: 4000,
  COUNTER_WARN_THRESHOLD: 3500,
} as const;

export const AI_CHECKOUT_DRAFT_TYPE = "checkout_draft" as const;
export const AI_SUPPORT_TICKET_CREATED_TYPE = "support_ticket_created" as const;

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
