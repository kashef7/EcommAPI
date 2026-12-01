using System.ComponentModel.DataAnnotations;

namespace Ecomm.Application.Dtos.Carts;

public record UpdateCartItemQuantityDto()
{
    [Required]
    [Range(1, 1000000)]
    public int Quantity { get; set; }
};