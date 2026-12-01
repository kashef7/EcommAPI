namespace Ecomm.Application.Dtos.Orders;

public record OrderPreviewDto(
    string Address,
    IReadOnlyList<OrderPreviewItemDto> Items,
    decimal TotalPrice);

public record OrderPreviewItemDto(
    string ProductName,
    string VariantLabel,
    string? ImageUrl,
    decimal UnitPrice,
    int Quantity,
    decimal LineTotal);
