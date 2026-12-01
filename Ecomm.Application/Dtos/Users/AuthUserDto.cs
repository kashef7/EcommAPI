namespace Ecomm.Application.Dtos.Users;

public record AuthUserDto(string Name, string Email, string RefreshToken, string AccessToken, int AccessExpiresIn, DateTime RefreshTokenExpiresAt);
