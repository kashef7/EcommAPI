using Ecomm.Application.Common;
using Ecomm.Application.Dtos.Orders;

namespace Ecomm.Application.UseCases.Abstraction.Orders;

public interface IGetAdminOrdersUseCase
{
    Task<PagedResult<AdminOrderSummaryDto>> ExecuteAsync(AdminOrderQueryParamsDto queryParams);
}
