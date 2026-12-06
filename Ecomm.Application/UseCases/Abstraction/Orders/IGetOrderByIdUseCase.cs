using Ecomm.Application.Dtos.Orders;

namespace Ecomm.Application.UseCases.Abstraction.Orders;

public interface IGetOrderByIdUseCase
{
    Task<OrderDetailDto> ExecuteAsync(Guid userId, Guid orderId);
}
