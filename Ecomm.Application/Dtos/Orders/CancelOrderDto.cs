using System.ComponentModel.DataAnnotations;

namespace Ecomm.Application.Dtos.Orders;

public record CancelOrderDto
{
    [Required]
    [MaxLength(300)]
    public string Reason { get; set; } = string.Empty;
}
