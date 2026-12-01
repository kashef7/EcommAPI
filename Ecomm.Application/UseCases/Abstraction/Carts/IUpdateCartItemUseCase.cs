using Ecomm.Application.Dtos.Carts;

namespace Ecomm.Application.UseCases.Abstraction.Carts;

public interface IUpdateCartItemUseCase
{
    Task ExecuteAsync(Guid userId, Guid variantId, UpdateCartItemQuantityDto updateCartItemQuantityDto);
}
