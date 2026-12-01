using Ecomm.Application.Dtos.Carts;

namespace Ecomm.Application.UseCases.Abstraction.Carts;

public interface IValidateCartUseCase
{
    Task<CartValidationResultDto> ExecuteAsync(Guid userId);
}
