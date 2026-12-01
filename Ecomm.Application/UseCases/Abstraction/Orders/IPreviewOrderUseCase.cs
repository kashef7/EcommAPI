using Ecomm.Application.Dtos.Orders;

namespace Ecomm.Application.UseCases.Abstraction.Orders;

public interface IPreviewOrderUseCase
{
    Task<OrderPreviewDto> ExecuteAsync(Guid userId, CreateOrderDto orderDto);
}
