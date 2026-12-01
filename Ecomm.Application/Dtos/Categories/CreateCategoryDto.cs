using System.ComponentModel.DataAnnotations;

namespace Ecomm.Application.Dtos.Categories;

public record CreateCategoryDto
{
    [Required]
    [MaxLength(200)]
    public string Name { get; set; } = string.Empty;
}
