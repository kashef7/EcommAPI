using Ecomm.Domain.Enums;

namespace Ecomm.Application.Dtos.Orders;

public record OrderSummaryDto(
    Guid Id,
    OrderStatus Status,
    decimal Total,
    DateTime CreatedAt,
    int ItemCount,
    PaymentStatus? PaymentStatus);
