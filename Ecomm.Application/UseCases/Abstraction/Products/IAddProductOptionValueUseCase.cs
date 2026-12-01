using Ecomm.Application.Dtos.Products;

namespace Ecomm.Application.UseCases.Abstraction.Products;

public interface IAddProductOptionValueUseCase
{
    Task<GetProductDetailDto> ExecuteAsync(Guid productId, Guid optionId, AddProductOptionValueDto dto);
}
