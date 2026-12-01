using Ecomm.Application.Dtos.Categories;

namespace Ecomm.Application.UseCases.Abstraction.Categories;

public interface IGetAllCategoriesUseCase
{
    Task<IReadOnlyList<CategoryDto>> ExecuteAsync();
}
