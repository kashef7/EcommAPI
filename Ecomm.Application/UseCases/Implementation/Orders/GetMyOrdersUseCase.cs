using Ecomm.Application.Common;
using Ecomm.Application.Dtos.Orders;
using Ecomm.Application.Repositories.Abstraction;
using Ecomm.Application.UseCases.Abstraction.Orders;
using Microsoft.Extensions.Logging;

namespace Ecomm.Application.UseCases.Implementation.Orders;

public class GetMyOrdersUseCase : IGetMyOrdersUseCase
{
    private readonly IOrderRepo _orderRepo;
    private readonly ILogger<GetMyOrdersUseCase> _logger;

    public GetMyOrdersUseCase(IOrderRepo orderRepo, ILogger<GetMyOrdersUseCase> logger)
    {
        _orderRepo = orderRepo;
        _logger = logger;
    }

    public async Task<PagedResult<OrderSummaryDto>> ExecuteAsync(Guid userId, int page = 1, int pageSize = 20)
    {
        var normalizedPage = page < 1 ? 1 : page;
        var normalizedPageSize = Math.Clamp(pageSize, 1, 100);

        var (items, totalCount) = await _orderRepo.GetUserOrdersAsync(userId, normalizedPage, normalizedPageSize);

        _logger.LogInformation(
            "Retrieved {Count} of {TotalCount} orders for user {UserId} (page {Page}, size {PageSize})",
            items.Count, totalCount, userId, normalizedPage, normalizedPageSize);

        return new PagedResult<OrderSummaryDto>
        {
            Items = items,
            TotalCount = totalCount,
            PageNumber = normalizedPage,
            PageSize = normalizedPageSize
        };
    }
}
