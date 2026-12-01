using Ecomm.Application.Dtos.Users;

namespace Ecomm.Application.UseCases.Abstraction.Users;

public interface ISignUpUserUseCase
{
    Task<AuthUserDto> ExecuteAsync(SignUpUserDto user);
}
