namespace Ecomm.Application.Dtos.Carts;

public record CartItemDto(
    Guid VariantId,
    Guid ProductId,
    string ProductName,
    string VariantLabel,
    string? ImageUrl,
    decimal UnitPrice,
    int Quantity,
    decimal LineTotal);
