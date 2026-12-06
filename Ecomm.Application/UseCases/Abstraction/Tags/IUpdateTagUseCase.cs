using Ecomm.Application.Dtos.Tags;

namespace Ecomm.Application.UseCases.Abstraction.Tags;

public interface IUpdateTagUseCase
{
    Task ExecuteAsync(Guid id, UpdateTagDto dto);
}
