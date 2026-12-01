using Ecomm.Application.Dtos.Users;

namespace Ecomm.Application.UseCases.Abstraction.Users;

public interface IUpdateUserPasswordUseCase
{
    Task ExecuteAsync(Guid id, UpdateUserPasswordDto dto);
}
