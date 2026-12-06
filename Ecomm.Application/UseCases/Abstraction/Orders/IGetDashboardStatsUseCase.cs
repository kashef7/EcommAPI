using Ecomm.Application.Dtos.Orders;

namespace Ecomm.Application.UseCases.Abstraction.Orders;

public interface IGetDashboardStatsUseCase
{
    Task<DashboardStatsDto> ExecuteAsync(DashboardQueryParamsDto queryParams);
}
