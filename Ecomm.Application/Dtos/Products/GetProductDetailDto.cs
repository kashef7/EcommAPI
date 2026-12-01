namespace Ecomm.Application.Dtos.Products;

public record GetProductDetailDto(
    Guid Id,
    string Name,
    string Description,
    CategoryReferenceDto Category,
    IReadOnlyList<string> Tags,
    IReadOnlyList<ProductImageDetailDto> Images,
    IReadOnlyList<ProductOptionDetailDto> Options,
    IReadOnlyList<ProductVariantDetailDto> Variants,
    DateTime CreatedAt);

public record CategoryReferenceDto(Guid Id, string Name);

public record ProductImageDetailDto(string Url, int SortOrder);

public record ProductOptionValueDetailDto(Guid Id, string Value);

public record ProductOptionDetailDto(Guid Id, string Name, IReadOnlyList<ProductOptionValueDetailDto> Values);

public record ProductVariantDetailDto(
    Guid Id,
    decimal Price,
    int StockQuantity,
    IReadOnlyDictionary<string, string> OptionValues);
