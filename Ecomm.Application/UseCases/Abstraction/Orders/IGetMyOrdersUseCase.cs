using Ecomm.Application.Common;
using Ecomm.Application.Dtos.Orders;

namespace Ecomm.Application.UseCases.Abstraction.Orders;

public interface IGetMyOrdersUseCase
{
    Task<PagedResult<OrderSummaryDto>> ExecuteAsync(Guid userId, int page = 1, int pageSize = 20);
}
