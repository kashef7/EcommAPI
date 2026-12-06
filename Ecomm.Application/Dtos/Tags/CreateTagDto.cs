using System.ComponentModel.DataAnnotations;

namespace Ecomm.Application.Dtos.Tags;

public record CreateTagDto
{
    [Required]
    [MaxLength(50)]
    public string Name { get; set; } = string.Empty;
}
