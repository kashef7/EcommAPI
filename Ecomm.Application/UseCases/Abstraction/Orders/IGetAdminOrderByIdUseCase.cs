using Ecomm.Application.Dtos.Orders;

namespace Ecomm.Application.UseCases.Abstraction.Orders;

public interface IGetAdminOrderByIdUseCase
{
    Task<AdminOrderDetailDto> ExecuteAsync(Guid orderId);
}
