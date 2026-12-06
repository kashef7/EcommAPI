using Ecomm.Application.Common;
using Ecomm.Application.Dtos.Orders;
using Ecomm.Application.Repositories.Abstraction;
using Ecomm.Application.UseCases.Abstraction.Orders;
using Microsoft.Extensions.Logging;

namespace Ecomm.Application.UseCases.Implementation.Orders;

public class GetAdminOrdersUseCase : IGetAdminOrdersUseCase
{
    private readonly IOrderRepo _orderRepo;
    private readonly ILogger<GetAdminOrdersUseCase> _logger;

    public GetAdminOrdersUseCase(IOrderRepo orderRepo, ILogger<GetAdminOrdersUseCase> logger)
    {
        _orderRepo = orderRepo;
        _logger = logger;
    }

    public async Task<PagedResult<AdminOrderSummaryDto>> ExecuteAsync(AdminOrderQueryParamsDto queryParams)
    {
        var normalizedPage = queryParams.Page < 1 ? 1 : queryParams.Page;
        var normalizedPageSize = Math.Clamp(queryParams.PageSize, 1, 100);

        var (items, totalCount) = await _orderRepo.GetAdminOrdersAsync(queryParams, normalizedPage, normalizedPageSize);

        _logger.LogInformation(
            "Admin retrieved {Count} of {TotalCount} orders (page {Page}, size {PageSize}, status {Status})",
            items.Count, totalCount, normalizedPage, normalizedPageSize, queryParams.Status);

        return new PagedResult<AdminOrderSummaryDto>
        {
            Items = items,
            TotalCount = totalCount,
            PageNumber = normalizedPage,
            PageSize = normalizedPageSize
        };
    }
}
