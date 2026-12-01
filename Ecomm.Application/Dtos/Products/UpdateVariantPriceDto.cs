using System.ComponentModel.DataAnnotations;

namespace Ecomm.Application.Dtos.Products;

public record UpdateVariantPriceDto
{
    [Required]
    [Range(typeof(decimal), "0.01", "1000000")]
    public decimal Price { get; set; }
}
