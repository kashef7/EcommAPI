using Ecomm.Application.Dtos.Products;

namespace Ecomm.Application.UseCases.Abstraction.Products;

public interface IAdjustProductStockUseCase
{
    Task<ProductStockDto> ExecuteAsync(Guid productId, Guid variantId, AdjustProductStockDto dto);
}
