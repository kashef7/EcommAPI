using Ecomm.Application.Dtos.Orders;
using Ecomm.Domain.Entities.Orders;

namespace Ecomm.Application.Repositories.Abstraction;

public interface IOrderRepo
{
    Task CreateOrderAsync(Order order);
    Task<Order?> GetByIdAndUserIdAsync(Guid orderId, Guid userId);
    Task<Order?> GetByIdWithItemsAsync(Guid orderId);
    Task<(IReadOnlyList<OrderSummaryDto> Items, int TotalCount)> GetUserOrdersAsync(Guid userId, int page, int pageSize);
    Task<OrderDetailDto?> GetOrderDetailByIdAsync(Guid orderId, Guid userId);
    Task<(IReadOnlyList<AdminOrderSummaryDto> Items, int TotalCount)> GetAdminOrdersAsync(AdminOrderQueryParamsDto query, int page, int pageSize);
    Task<AdminOrderDetailDto?> GetAdminOrderDetailByIdAsync(Guid orderId);
    Task<DashboardStatsDto> GetDashboardStatsAsync(DateTime? createdFrom, DateTime? createdTo);
    Task SaveChangesAsync();
}