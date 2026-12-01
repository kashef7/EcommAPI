using System.ComponentModel.DataAnnotations;

namespace Ecomm.Application.Dtos.Carts;

public record AddCartItemDto
{
    [Required]
    public Guid VariantId { get; set; }
    
    [Required]
    [Range(1, 1000000)]
    public int Quantity { get; set; }
}
