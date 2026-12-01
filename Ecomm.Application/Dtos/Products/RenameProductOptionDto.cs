using System.ComponentModel.DataAnnotations;

namespace Ecomm.Application.Dtos.Products;

public record RenameProductOptionDto
{
    [Required]
    [MaxLength(50)]
    public string Name { get; set; } = string.Empty;
}
