# Backend Notes and Discrepancies

Source of truth verified against:
- `Ecomm.API/Program.cs`
- `Ecomm.API/Controllers/*`
- `Ecomm.API/Middleware/GlobalExceptionHandler.cs`
- `Ecomm.API/Properties/launchSettings.json`
- `Ecomm.API/Extensions/ClaimsPrincipalExtensions.cs`
- `Ecomm.Application/Common/PagedResult.cs`
- `Ecomm.Application/Dtos/*`
- `Ecomm.Application/UseCases/Implementation/*`
- `Ecomm.Domain/Entities/*`
- `Ecomm.Infrastructure/Services/Implementation/TokenService.cs`
- `Ecomm.Infrastructure/Repositories/Implementation/*`
- `Ecomm.Infrastructure/Filters/Products/ProductFilter.cs`
- `Ecomm.Infrastructure/Persistence/Configurations/*`

## Discrepancies Found vs. Specification Section 3

1. **Default sort order on `GET /api/products` (`ProductQueryParamsDto` / `ProductRepo.GetAllAsync`)**
   - Spec note: "`orderBy` (`price`, otherwise newest-first by created date), `orderDesc` (bool)".
   - Actual backend behavior: `ProductQueryParamsDto.OrderDesc` defaults to `false`. In `ProductRepo.GetAllAsync`, when `orderBy` is not `"price"`, `OrderDesc == true` sorts by `CreatedAt DESC, Id ASC` and `OrderDesc == false` sorts by `CreatedAt ASC, Id ASC` (oldest first).
   - Frontend adaptation: For the default "Newest" sort option, explicitly pass `orderDesc=true` (and omit `orderBy`) in `GET /api/products` requests.

2. **Additional field validation limits in domain and persistence configurations**
   - Tag names (`Tag.cs`, `TagConfiguration.cs`): trimmed, lowercased, and restricted to 1-50 characters (`DomainException` if outside range).
   - Product image URLs (`ProductImageConfiguration.cs`): max length 2048 characters; empty/whitespace rejected by `ProductImage`.
   - Category names (`CategoryConfiguration.cs`): unique index on `Categories.Name`. Duplicate category create/rename throws Postgres `UniqueViolation` (`23505`), mapped by `GlobalExceptionHandler` to HTTP `409` with title `"Conflict"` and detail `"The request conflicted with another request. Please try again."`.

3. **User email update endpoint methods and DTO fields (`UsersController.cs`, `UpdateUserEmailDto.cs`)**
   - Both `PATCH` and `PUT` are accepted for `/api/users/updateEmail` and `/api/users/updatePassword`.
   - `UpdateUserEmailDto` defines `[Required]` on `Email` and also aliases `NewEmail` to the same backing field; sending `{ email }` matches validation cleanly.
   - `UpdateUserEmailUseCase` checks `GetUserByEmailAsync` without excluding the current user, so submitting the user's existing email returns `409` `"Email Already Exists"`.

4. **Admin option/value endpoints response payloads (`ProductsController.cs`)**
   - `POST /api/products/{id}/variants`, `POST /api/products/{id}/options`, `PATCH /api/products/{id}/options/{optionId}`, `POST /api/products/{id}/options/{optionId}/values`, and `PATCH /api/products/{id}/options/{optionId}/values/{valueId}` all return HTTP `200` with `GetProductDetailDto`.
   - Per specification robustness guidance, the frontend still refetches `GET /api/products/{id}` after every admin mutation.

5. **Product catalog `minPrice` and price filtering (`ProductRepo.cs`, `ProductFilter.cs`)**
   - Confirmed: `minPrice` on `GET /api/products` is the minimum price among variants with `StockQuantity > 0`, falling back to minimum overall price if all variants have zero stock. Price range filtering (`minPrice`/`maxPrice`) follows the exact same stock-aware rule.

6. **Cart validation (`ValidateCartUseCase.cs`)**
   - Confirmed: When cart is empty or missing, returns `{ isValid: true, items: [], issues: [] }`.
   - `Unavailable` items are removed from the cart and persisted immediately.
   - `PriceChanged` updates `UnitPriceAtAdd` on the cart item and persists immediately, so subsequent calls will not report the same price change again.
   - Note: Backend `Messages` for `Unavailable` / stock / price items format `({variantLabel})` unconditionally even when `variantLabel` is empty; the frontend formats structured UI text directly from `productName`, `variantLabel`, `oldPrice`, `newPrice`, and `availableQuantity` so empty parentheses are not shown.

## Confirmed Backend Quirks (Designed Around)

1. **No CORS configured**: `Program.cs` has no CORS middleware. Local development uses Vite's `/api` proxy (`API_PROXY_TARGET`), and production requires same-origin hosting behind a reverse proxy or host rewrite.
2. **Cookie attributes (`AuthController.cs`)**: The `refreshToken` cookie is set with `HttpOnly = true`, `Secure = false`, `SameSite = SameSiteMode.Strict`. HTTPS production deployments must address `Secure = true`.
3. **HTTPS redirection & local launch profile**: `Program.cs` calls `app.UseHttpsRedirection()`. Running the API locally via the `http` launch profile (`http://localhost:5126`, see `Ecomm.API/Properties/launchSettings.json`) avoids redirect issues with the local Vite proxy.
4. **Refresh token in response body**: `AuthController` returns `refreshToken` and `refreshTokenExpiresAt` in JSON bodies on `signup`, `login`, and `refreshToken`. The frontend API layer strips both fields immediately upon parsing.
5. **JWT role claim format (`TokenService.cs`)**: `TokenService` writes `ClaimTypes.Role` (`http://schemas.microsoft.com/ws/2008/06/identity/claims/role`) with `"Admin"` when `IsAdmin == true`. Token expiry is 15 minutes (`appsettings.json`: `ExpireMinutes = 15`), refresh token expiry is 7 days.
6. **Logout requires valid bearer token**: `POST /api/auth/logout` is `[Authorize]`. The frontend refreshes an expiring access token before calling logout and always clears client session state regardless of server response.
7. **Cart validate mutates state**: `POST /api/cart/validate` removes unavailable items and updates stored price snapshots, so the frontend always refetches `GET /api/cart` afterwards while preserving validation issues in page state.

## Verified Order Contracts (`OrderController.cs`, `CreateOrderUseCase.cs`, `PreviewOrderUseCase.cs`, `GlobalExceptionHandler.cs`)

All endpoints under `/api/orders` require `[Authorize]` (bearer token) and extract the user ID via `User.TryGetUserId()`. All backend DTOs use PascalCase `Dto` / `Dtos` naming (`Ecomm.Application.Dtos.*`), while JSON payloads remain camelCase.

1. **`POST /api/orders/preview`**
   - Request (`CreateOrderDto`): `{ address: string }` (`[Required]`, `[MaxLength(200)]`).
   - Response (`OrderPreviewDto`, `200 OK`): `{ address, items: [{ productName, variantLabel, imageUrl, unitPrice, quantity, lineTotal }], totalPrice }`.
   - Behavior: Strictly read-only. Reads `ICartRepo.GetCartDisplayAsync(userId)` (`AsNoTracking()`); does not run `ValidateCartUseCase`, does not instantiate `Order`/`OrderItem`, does not decrease stock, and does not mutate the cart or call `SaveChangesAsync()`. Throws `EmptyCartException` (`400 Bad Request`, title `"Cart Is Empty"`) when the cart has no active items.

2. **`POST /api/orders`**
   - Request (`CreateOrderDto`): `{ address: string }` (`[Required]`, `[MaxLength(200)]`).
   - Response (`CreatedOrderDto`, `200 OK`): `{ orderId, address }`.
   - Behavior: Re-validates the cart via `ValidateCartUseCase` immediately before placing the order. If the cart is empty after validation, throws `EmptyCartException` (`400 Bad Request`, `"Cart Is Empty"`). On success, creates an `Order` in `OrderStatus.PendingPayment`, persists `OrderItem` snapshots (including `ImageUrl`), decreases variant stock (`xmin` optimistic concurrency token), clears cart items, and saves atomically in one `SaveChangesAsync()` call. Concurrent stock updates produce `DbUpdateConcurrencyException` (`409 Conflict`, `"Concurrency Conflict"`).
   - **Structured `InvalidCartException` ProblemDetails (`409 Conflict`):** When cart validation fails, `GlobalExceptionHandler` returns `status: 409`, `title: "Invalid Cart"`, `detail: "Your cart has changed. Review the issues and try again."`, and attaches `issues` in `ProblemDetails.Extensions` containing the serialized `CartItemValidationIssueDto` array (`variantId`, `productName`, `variantLabel`, `issueTypes`, `messages`, `oldPrice`, `newPrice`, `availableQuantity`, `message`).

3. **`POST /api/orders/{orderId}/pay` (`OrderController.cs`, `InitiatePaymentUseCase.cs`, `PaymentInitiatedDto.cs`)**
   - Request: no body (`orderId` route parameter).
   - Response (`PaymentInitiatedDto`, `200 OK`): `{ paymentId, orderId, provider, providerRef, clientSecret }` (note: the wire property is `providerRef`, not `providerReference`, and `clientSecret` is nullable `string?`).
   - Errors: `404` (`"Order Not Found"` / `"User Not Found"`), `409` (`"Order Cannot Be Paid"` / `"Payment Cannot Be Paid"`).
   - Payment completion happens asynchronously on the backend via Stripe webhooks (`POST /api/payments/stripe-events`), not via the frontend.

4. **Admin Tag Endpoints (`TagsController.cs`, `CreateTagDto.cs`, `UpdateTagDto.cs`)**
   - `GET /api/tags` (anonymous): `[{ id, name, createdAt }]`.
   - `POST /api/tags` (admin): `{ name }` (`[Required]`, `[MaxLength(50)]`, normalized trimmed/lowercased) -> `201 Created` `TagDto`, or `409` `"Tag Already Exists"`.
   - `PATCH /api/tags/{id}` (admin): `{ name }` -> `204 NoContent`, or `404` `"Tag Not Found"` / `409` `"Tag Already Exists"`.
   - `DELETE /api/tags/{id}` (admin): `204 NoContent`, or `404` `"Tag Not Found"` / `409` `"Tag In Use"`.

5. **Admin Order Mutation Endpoints (`AdminOrdersController.cs`, `CancelOrderDto.cs`)**
   - `PATCH /api/admin/orders/{orderId}/advance` (admin): advances `Confirmed -> InProgress` or `InProgress -> Delivered`; returns `204 NoContent`, `404` `"Order Not Found"`, or `409` `"Invalid Status Transition"`.
   - `PATCH /api/admin/orders/{orderId}/cancel` (admin): `{ reason }` (`[Required]`, `[MaxLength(300)]`); returns `204 NoContent`, `404` `"Order Not Found"`, `409` `"Invalid Status Transition"`, or `400` validation.

6. **Customer & Admin Order Read Endpoints and Dashboard (`OrderController.cs`, `AdminOrdersController.cs`, `AdminDashboardController.cs`)**
   - JSON responses serialize enums as camelCase/PascalCase strings via `JsonStringEnumConverter` (`OrderStatus`, `PaymentStatus`, `CancelledBy` where `CancelledBy` values are `User | Admin | System`).
   - `GET /api/orders?page=&pageSize=` (authenticated, own orders, newest first): returns `PagedResult` (`items`, `totalCount`, `pageNumber`, `pageSize`, `totalPages`) of `{ id, status, total, createdAt, itemCount, paymentStatus }`.
   - `GET /api/orders/{orderId}` (authenticated owner only, otherwise `404` `OrderNotFoundException`): returns `{ id, status, total, createdAt, updatedAt, address, cancelledBy, cancelReason, items: [{ productName, variantLabel, imageUrl, unitPrice, quantity, lineTotal }], payment: { status, paidAt } | null }`. Note: `Order` does not store `notes` or `cancelledAt`.
   - `POST /api/orders/{orderId}/pay` (`InitiatePaymentUseCase`): when an order already has a `Pending` payment, retrieves and returns its `clientSecret`, enabling the customer "Continue payment" flow on `order.html`.
   - `GET /api/admin/orders?page=&pageSize=&status=&createdFrom=&createdTo=&search=` (admin): returns `PagedResult` of `{ id, status, total, createdAt, itemCount, paymentStatus, customerEmail, customerName }`; invalid `status`/dates or `createdFrom > createdTo` return `400`.
   - `GET /api/admin/orders/{orderId}` (admin): returns `{ order, customerEmail, customerName }`.
   - `GET /api/admin/dashboard?createdFrom=&createdTo=` (admin): returns `{ totalOrders, byStatus: [{ status, count, percentage }], byCategory: [{ categoryId, name, orderCount, percentage }], byTag: [{ tagId, name, orderCount, percentage }] }`. Each order counts once per category/tag so category/tag sums can exceed `100%`.

## Missing backend endpoints

None — all endpoints required for Gate 1 (customer order history, customer order detail + payment continuation, admin orders management, and admin dashboard analytics) are now implemented on the backend.
