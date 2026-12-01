using Ecomm.Application.Dtos.Products;

namespace Ecomm.Application.UseCases.Abstraction.Products;

public interface IAddProductUseCase
{
    Task<GetProductDetailDto> ExecuteAsync(AddProductDto product);
}
