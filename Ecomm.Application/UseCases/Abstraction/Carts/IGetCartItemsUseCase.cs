using Ecomm.Application.Dtos.Carts;

namespace Ecomm.Application.UseCases.Abstraction.Carts;

public interface IGetCartItemsUseCase
{
    Task<GetCartItemsDto> ExecuteAsync(Guid userId);
}
