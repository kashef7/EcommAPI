using Ecomm.Application.Dtos.Orders;

namespace Ecomm.Application.UseCases.Abstraction.Orders;

public interface ICreateOrderUseCase
{
    Task<CreatedOrderDto> ExecuteAsync(Guid userId,CreateOrderDto orderDto);
}