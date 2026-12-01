using Ecomm.Application.Dtos.Users;

namespace Ecomm.Application.UseCases.Abstraction.Users;

public interface ILoginUserUseCase
{
    Task<AuthUserDto> ExecuteAsync(LoginUserDto user);
}
