using Ecomm.Application.Dtos.Categories;

namespace Ecomm.Application.UseCases.Abstraction.Categories;

public interface ICreateCategoryUseCase
{
    Task<CategoryDto> ExecuteAsync(CreateCategoryDto dto);
}
