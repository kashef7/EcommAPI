using Ecomm.Application.Common;
using Ecomm.Application.Dtos.Products;

namespace Ecomm.Application.UseCases.Abstraction.Products;

public interface IGetAllProductsUseCase
{
    Task<PagedResult<GetProductDto>> ExecuteAsync(ProductQueryParamsDto queryParams);
}
