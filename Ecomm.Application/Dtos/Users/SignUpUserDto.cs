using System.ComponentModel.DataAnnotations;

namespace Ecomm.Application.Dtos.Users;

public record SignUpUserDto()
{
    [Required]
    [MaxLength(200)]
    public string Name { get; set; } = string.Empty;
    
    [Required]
    [MaxLength(320)]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;
    
    [Required]
    [MaxLength(72)]
    [MinLength(8)]
    public string Password { get; set; } = string.Empty;
};
