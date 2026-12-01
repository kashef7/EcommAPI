using Ecomm.Application.Dtos.Products;

namespace Ecomm.Application.UseCases.Abstraction.Products;

public interface IGetProductByIdUseCase
{
    Task<GetProductDetailDto> ExecuteAsync(Guid productId);
}
