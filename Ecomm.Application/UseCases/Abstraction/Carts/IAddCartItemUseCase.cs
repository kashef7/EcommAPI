using Ecomm.Application.Dtos.Carts;

namespace Ecomm.Application.UseCases.Abstraction.Carts;

public interface IAddCartItemUseCase
{
    public Task ExecuteAsync(Guid userId, AddCartItemDto  addCartItemDto);
}