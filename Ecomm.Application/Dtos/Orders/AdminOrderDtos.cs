using Ecomm.Domain.Enums;

namespace Ecomm.Application.Dtos.Orders;

public record AdminOrderSummaryDto(
    Guid Id,
    OrderStatus Status,
    decimal Total,
    DateTime CreatedAt,
    int ItemCount,
    PaymentStatus? PaymentStatus,
    string CustomerEmail,
    string CustomerName);

public record AdminOrderDetailDto(
    OrderDetailDto Order,
    string CustomerEmail,
    string CustomerName);
