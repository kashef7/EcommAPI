export interface AuthSessionPayload {
  readonly name: string;
  readonly email: string;
  readonly accessToken: string;
  readonly accessExpiresIn: number;
}

export interface SignUpRequest {
  readonly name: string;
  readonly email: string;
  readonly password: string;
}

export interface LoginRequest {
  readonly email: string;
  readonly password: string;
}

export interface UserProfile {
  readonly name: string;
  readonly email: string;
}

export interface UpdateEmailRequest {
  readonly email: string;
}

export interface UpdatePasswordRequest {
  readonly oldPassword: string;
  readonly newPassword: string;
}

export interface Category {
  readonly id: string;
  readonly name: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface TagItem {
  readonly id: string;
  readonly name: string;
  readonly createdAt: string;
}

export interface PagedResult<T> {
  readonly items: readonly T[];
  readonly totalCount: number;
  readonly pageNumber: number;
  readonly pageSize: number;
  readonly totalPages: number;
}

export interface ProductSummary {
  readonly id: string;
  readonly name: string;
  readonly categoryName: string;
  readonly primaryImageUrl: string | null;
  readonly minPrice: number;
  readonly inStock: boolean;
  readonly tags: readonly string[];
}

export interface ProductQueryParams {
  readonly pageNumber?: number;
  readonly pageSize?: number;
  readonly name?: string;
  readonly categoryId?: string;
  readonly tags?: readonly string[];
  readonly minPrice?: number;
  readonly maxPrice?: number;
  readonly inStock?: boolean;
  readonly orderBy?: string;
  readonly orderDesc?: boolean;
}

export interface ProductImageDetail {
  readonly url: string;
  readonly sortOrder: number;
}

export interface ProductOptionValueDetail {
  readonly id: string;
  readonly value: string;
}

export interface ProductOptionDetail {
  readonly id: string;
  readonly name: string;
  readonly values: readonly ProductOptionValueDetail[];
}

export interface ProductVariantDetail {
  readonly id: string;
  readonly price: number;
  readonly stockQuantity: number;
  readonly optionValues: Readonly<Record<string, string>>;
}

export interface ProductDetail {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly category: {
    readonly id: string;
    readonly name: string;
  };
  readonly tags: readonly string[];
  readonly images: readonly ProductImageDetail[];
  readonly options: readonly ProductOptionDetail[];
  readonly variants: readonly ProductVariantDetail[];
  readonly createdAt: string;
}

export interface CreateProductOptionInput {
  readonly name: string;
  readonly values: readonly string[];
}

export interface CreateProductVariantInput {
  readonly optionValues?: Readonly<Record<string, string>>;
  readonly price: number;
  readonly stockQuantity: number;
}

export interface CreateProductRequest {
  readonly name: string;
  readonly description: string;
  readonly categoryId: string;
  readonly tags?: readonly string[];
  readonly imageUrls?: readonly string[];
  readonly options?: readonly CreateProductOptionInput[];
  readonly variants: readonly CreateProductVariantInput[];
}

export interface UpdateProductRequest {
  readonly name?: string;
  readonly description?: string;
  readonly categoryId?: string;
  readonly tags?: readonly string[];
  readonly imageUrls?: readonly string[];
}

export interface ProductStockResponse {
  readonly id: string;
  readonly stock: number;
}

export interface AddVariantRequest {
  readonly optionValues?: Readonly<Record<string, string>>;
  readonly price: number;
  readonly stockQuantity: number;
}

export interface AddOptionRequest {
  readonly name: string;
  readonly values: readonly string[];
  readonly existingVariantsValue?: string;
}

export interface CartItem {
  readonly variantId: string;
  readonly productId: string;
  readonly productName: string;
  readonly variantLabel: string;
  readonly imageUrl: string | null;
  readonly unitPrice: number;
  readonly quantity: number;
  readonly lineTotal: number;
}

export interface CartResponse {
  readonly cartItems: readonly CartItem[];
  readonly totalPrice: number;
}

export type CartIssueType = 'Unavailable' | 'OutOfStock' | 'InsufficientStock' | 'PriceChanged';

export interface CartValidationIssue {
  readonly variantId: string;
  readonly productName: string;
  readonly variantLabel: string;
  readonly issueTypes: readonly CartIssueType[];
  readonly messages: readonly string[];
  readonly oldPrice?: number | null;
  readonly newPrice?: number | null;
  readonly availableQuantity?: number | null;
}

export interface CartValidationResult {
  readonly isValid: boolean;
  readonly items: readonly CartValidationIssue[];
}

export interface CreateOrderRequest {
  readonly address: string;
}

export interface OrderPreviewItem {
  readonly productName: string;
  readonly variantLabel: string;
  readonly imageUrl: string | null;
  readonly unitPrice: number;
  readonly quantity: number;
  readonly lineTotal: number;
}

export interface OrderPreview {
  readonly address: string;
  readonly items: readonly OrderPreviewItem[];
  readonly totalPrice: number;
}

export interface CreatedOrderResponse {
  readonly orderId: string;
  readonly address: string;
}

export type OrderStatus = 'PendingPayment' | 'Confirmed' | 'InProgress' | 'Delivered' | 'Cancelled';

export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';

export type CancelledBy = 'User' | 'Admin' | 'System';

export interface PaymentInitiatedResponse {
  readonly paymentId: string;
  readonly orderId: string;
  readonly provider: string;
  readonly providerRef: string;
  readonly clientSecret: string | null;
}

export interface OrderSummary {
  readonly id: string;
  readonly status: OrderStatus;
  readonly total: number;
  readonly createdAt: string;
  readonly itemCount: number;
  readonly paymentStatus: PaymentStatus | null;
}

export interface OrderDetailItem {
  readonly productName: string;
  readonly variantLabel: string;
  readonly imageUrl: string | null;
  readonly unitPrice: number;
  readonly quantity: number;
  readonly lineTotal: number;
}

export interface OrderPaymentDetail {
  readonly status: PaymentStatus;
  readonly paidAt: string | null;
}

export interface OrderDetail {
  readonly id: string;
  readonly status: OrderStatus;
  readonly total: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly address: string;
  readonly cancelledBy: CancelledBy | null;
  readonly cancelReason: string | null;
  readonly items: readonly OrderDetailItem[];
  readonly payment: OrderPaymentDetail | null;
}

export interface AdminOrderQueryParams {
  readonly page?: number;
  readonly pageSize?: number;
  readonly status?: OrderStatus;
  readonly createdFrom?: string;
  readonly createdTo?: string;
  readonly search?: string;
}

export interface AdminOrderSummary {
  readonly id: string;
  readonly status: OrderStatus;
  readonly total: number;
  readonly createdAt: string;
  readonly itemCount: number;
  readonly paymentStatus: PaymentStatus | null;
  readonly customerEmail: string;
  readonly customerName: string;
}

export interface AdminOrderDetail {
  readonly order: OrderDetail;
  readonly customerEmail: string;
  readonly customerName: string;
}

export interface CancelOrderRequest {
  readonly reason: string;
}

export interface DashboardQueryParams {
  readonly createdFrom?: string;
  readonly createdTo?: string;
}

export interface DashboardStatusStat {
  readonly status: OrderStatus;
  readonly count: number;
  readonly percentage: number;
}

export interface DashboardCategoryStat {
  readonly categoryId: string;
  readonly name: string;
  readonly orderCount: number;
  readonly percentage: number;
}

export interface DashboardTagStat {
  readonly tagId: string;
  readonly name: string;
  readonly orderCount: number;
  readonly percentage: number;
}

export interface DashboardStats {
  readonly totalOrders: number;
  readonly byStatus: readonly DashboardStatusStat[];
  readonly byCategory: readonly DashboardCategoryStat[];
  readonly byTag: readonly DashboardTagStat[];
}
