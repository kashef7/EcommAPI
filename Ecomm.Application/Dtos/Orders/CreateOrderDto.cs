using System.ComponentModel.DataAnnotations;

namespace Ecomm.Application.Dtos.Orders;

public record CreateOrderDto()
{
    [Required]
    [MaxLength(200)]
    public string Address { get; set; } = string.Empty;
};