using Ecomm.Application.Dtos.Users;

namespace Ecomm.Application.UseCases.Abstraction.Users;

public interface IRefreshUserTokenUseCase
{
    Task<AuthUserDto> ExecuteAsync(string refreshToken);
}
