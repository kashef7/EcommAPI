using Ecomm.Application.Dtos.Products;

namespace Ecomm.Application.UseCases.Abstraction.Products;

public interface IAddProductVariantUseCase
{
    Task<GetProductDetailDto> ExecuteAsync(Guid productId, AddProductVariantDto dto);
}
