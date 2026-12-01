using Ecomm.Application.Dtos.Tags;

namespace Ecomm.Application.UseCases.Abstraction.Tags;

public interface IGetAllTagsUseCase
{
    Task<IReadOnlyList<TagDto>> ExecuteAsync();
}
