using System.ComponentModel.DataAnnotations;

namespace Ecomm.Application.Dtos.Tags;

public record UpdateTagDto
{
    [Required]
    [MaxLength(50)]
    public string Name { get; set; } = string.Empty;
}
