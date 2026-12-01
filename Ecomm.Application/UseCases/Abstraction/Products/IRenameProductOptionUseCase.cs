using Ecomm.Application.Dtos.Products;

namespace Ecomm.Application.UseCases.Abstraction.Products;

public interface IRenameProductOptionUseCase
{
    Task<GetProductDetailDto> ExecuteAsync(Guid productId, Guid optionId, RenameProductOptionDto dto);
}
