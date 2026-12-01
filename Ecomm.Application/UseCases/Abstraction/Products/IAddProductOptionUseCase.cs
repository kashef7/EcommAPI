using Ecomm.Application.Dtos.Products;

namespace Ecomm.Application.UseCases.Abstraction.Products;

public interface IAddProductOptionUseCase
{
    Task<GetProductDetailDto> ExecuteAsync(Guid productId, AddProductOptionDto dto);
}
