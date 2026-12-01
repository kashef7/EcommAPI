using Ecomm.Application.Dtos.Users;

namespace Ecomm.Application.UseCases.Abstraction.Users;

public interface IGetCurrentUserUseCase
{
    Task<GetCurrentUserDto> ExecuteAsync(Guid id);
}
