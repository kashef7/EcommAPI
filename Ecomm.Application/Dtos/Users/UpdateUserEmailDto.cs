using System.ComponentModel.DataAnnotations;

namespace Ecomm.Application.Dtos.Users;

public record UpdateUserEmailDto()
{
    private string? _email;

    [Required]
    [MaxLength(320)]
    [EmailAddress]
    public string Email
    {
        get => _email ?? string.Empty;
        set => _email = value;
    }

    public string? NewEmail
    {
        get => _email;
        set => _email = value;
    }
};
