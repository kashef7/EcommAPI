using System.ComponentModel.DataAnnotations;

namespace Ecomm.Application.Dtos.Products;

public record RenameProductOptionValueDto
{
    [Required]
    [MaxLength(100)]
    public string Value { get; set; } = string.Empty;
}
