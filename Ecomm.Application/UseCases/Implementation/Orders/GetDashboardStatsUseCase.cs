using Ecomm.Application.Dtos.Orders;
using Ecomm.Application.Repositories.Abstraction;
using Ecomm.Application.UseCases.Abstraction.Orders;
using Microsoft.Extensions.Logging;

namespace Ecomm.Application.UseCases.Implementation.Orders;

public class GetDashboardStatsUseCase : IGetDashboardStatsUseCase
{
    private readonly IOrderRepo _orderRepo;
    private readonly ILogger<GetDashboardStatsUseCase> _logger;

    public GetDashboardStatsUseCase(IOrderRepo orderRepo, ILogger<GetDashboardStatsUseCase> logger)
    {
        _orderRepo = orderRepo;
        _logger = logger;
    }

    public async Task<DashboardStatsDto> ExecuteAsync(DashboardQueryParamsDto queryParams)
    {
        var stats = await _orderRepo.GetDashboardStatsAsync(queryParams.CreatedFrom, queryParams.CreatedTo);

        _logger.LogInformation(
            "Admin dashboard stats calculated for {TotalOrders} orders (from {CreatedFrom}, to {CreatedTo})",
            stats.TotalOrders, queryParams.CreatedFrom, queryParams.CreatedTo);

        return stats;
    }
}
