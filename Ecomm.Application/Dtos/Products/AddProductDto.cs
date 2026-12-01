using System.ComponentModel.DataAnnotations;

namespace Ecomm.Application.Dtos.Products;

public record AddProductDto
{
    [Required]
    [MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(2000)]
    public string Description { get; set; } = string.Empty;

    [Required]
    public Guid CategoryId { get; set; }

    public string[]? Tags { get; set; }

    public string[]? ImageUrls { get; set; }

    public List<CreateProductOptionDto>? Options { get; set; }

    [Required]
    public List<CreateProductVariantDto> Variants { get; set; } = [];
}

public record CreateProductOptionDto
{
    [Required]
    [MaxLength(50)]
    public string Name { get; set; } = string.Empty;

    [Required]
    public List<string> Values { get; set; } = [];
}

public record CreateProductVariantDto
{
    public Dictionary<string, string>? OptionValues { get; set; }

    [Required]
    [Range(typeof(decimal), "0.01", "1000000")]
    public decimal Price { get; set; }

    [Required]
    [Range(0, 1000000)]
    public int StockQuantity { get; set; }
}
