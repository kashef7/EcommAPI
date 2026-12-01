using Ecomm.Application.Dtos.Products;

namespace Ecomm.Application.UseCases.Abstraction.Products;

public interface IUpdateVariantPriceUseCase
{
    Task ExecuteAsync(Guid productId, Guid variantId, UpdateVariantPriceDto dto);
}
