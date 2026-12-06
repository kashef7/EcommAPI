using Ecomm.Domain.Enums;

namespace Ecomm.Application.Dtos.Orders;

public record OrderDetailDto(
    Guid Id,
    OrderStatus Status,
    decimal Total,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    string Address,
    CancelledBy? CancelledBy,
    string? CancelReason,
    IReadOnlyList<OrderDetailItemDto> Items,
    OrderPaymentDto? Payment);

public record OrderDetailItemDto(
    string ProductName,
    string VariantLabel,
    string? ImageUrl,
    decimal UnitPrice,
    int Quantity,
    decimal LineTotal);

public record OrderPaymentDto(
    PaymentStatus Status,
    DateTime? PaidAt);
