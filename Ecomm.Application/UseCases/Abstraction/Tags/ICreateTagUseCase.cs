using Ecomm.Application.Dtos.Tags;

namespace Ecomm.Application.UseCases.Abstraction.Tags;

public interface ICreateTagUseCase
{
    Task<TagDto> ExecuteAsync(CreateTagDto dto);
}
