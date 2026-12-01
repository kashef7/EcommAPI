using Ecomm.Application.Dtos.Categories;

namespace Ecomm.Application.UseCases.Abstraction.Categories;

public interface IUpdateCategoryUseCase
{
    Task ExecuteAsync(Guid id, UpdateCategoryDto dto);
}
