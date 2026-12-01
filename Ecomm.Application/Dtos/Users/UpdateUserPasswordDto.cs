using System.ComponentModel.DataAnnotations;

namespace Ecomm.Application.Dtos.Users;

public record UpdateUserPasswordDto()
{
    [Required]
    public string OldPassword { get; set; } = string.Empty;

    [Required]
    [MaxLength(72)]
    [MinLength(8)]
    public string NewPassword { get; set; } = string.Empty;
};
