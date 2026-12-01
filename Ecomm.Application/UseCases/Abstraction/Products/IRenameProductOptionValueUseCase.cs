using Ecomm.Application.Dtos.Products;

namespace Ecomm.Application.UseCases.Abstraction.Products;

public interface IRenameProductOptionValueUseCase
{
    Task<GetProductDetailDto> ExecuteAsync(Guid productId, Guid optionId, Guid valueId, RenameProductOptionValueDto dto);
}
