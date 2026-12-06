using Ecomm.Application.Dtos.Orders;

namespace Ecomm.Application.UseCases.Abstraction.Orders;

public interface ICancelOrderUseCase
{
    Task ExecuteAsync(Guid orderId, CancelOrderDto dto);
}
