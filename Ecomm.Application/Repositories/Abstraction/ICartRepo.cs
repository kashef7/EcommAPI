using Ecomm.Application.Dtos.Carts;
using Ecomm.Domain.Entities.Carts;

namespace Ecomm.Application.Repositories.Abstraction;

public interface ICartRepo
{
    Task<Cart> GetOrCreateCartAsync(Guid userId);
    Task<Cart?> GetCartForValidationAsync(Guid userId);
    Task<GetCartItemsDto> GetCartDisplayAsync(Guid userId);
    Task RemoveProductFromAllCartsAsync(Guid productId);
    Task RemoveVariantFromAllCartsAsync(Guid variantId);
    Task SaveChangesAsync();
}
