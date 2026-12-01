using Ecomm.Application.Dtos.Users;

namespace Ecomm.Application.UseCases.Abstraction.Users;

public interface IUpdateUserEmailUseCase
{
    Task ExecuteAsync(Guid id, UpdateUserEmailDto dto);
}
