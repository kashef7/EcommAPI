namespace Ecomm.Application.Dtos.Products;

public record GetProductDto(
    Guid Id,
    string Name,
    string CategoryName,
    string? PrimaryImageUrl,
    decimal MinPrice,
    bool InStock,
    IReadOnlyList<string> Tags);
