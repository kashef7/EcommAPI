using Ecomm.Application.Dtos.Orders;
using Ecomm.Application.Repositories.Abstraction;
using Ecomm.Domain.Entities.Orders;
using Ecomm.Domain.Enums;
using Ecomm.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Ecomm.Infrastructure.Repositories.Implementation;

public class OrderRepo : IOrderRepo
{
    private readonly AppDbContext _dbContext;
    public OrderRepo(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }
    public async Task CreateOrderAsync(Order order)
    {
        await _dbContext.Orders.AddAsync(order);
    }

    public async Task<Order?> GetByIdAndUserIdAsync(Guid orderId, Guid userId)
    {
        return await _dbContext.Orders.FirstOrDefaultAsync(x => x.Id == orderId && x.UserId == userId);
    }

    public async Task<Order?> GetByIdWithItemsAsync(Guid orderId)
    {
        return await _dbContext.Orders
            .IgnoreQueryFilters()
            .Include(o => o.Items)
            .ThenInclude(oi => oi.Variant)
            .FirstOrDefaultAsync(o => o.Id == orderId);
    }

    public async Task<(IReadOnlyList<OrderSummaryDto> Items, int TotalCount)> GetUserOrdersAsync(
        Guid userId,
        int page,
        int pageSize)
    {
        var query = _dbContext.Orders
            .AsNoTracking()
            .IgnoreQueryFilters()
            .Where(o => o.UserId == userId);

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderByDescending(o => o.CreatedAt)
            .ThenByDescending(o => o.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(o => new OrderSummaryDto(
                o.Id,
                o.Status,
                o.Total,
                o.CreatedAt,
                o.Items.Sum(i => (int?)i.Quantity) ?? 0,
                _dbContext.Payments
                    .Where(p => p.OrderId == o.Id)
                    .Select(p => (PaymentStatus?)p.Status)
                    .FirstOrDefault()))
            .ToListAsync();

        return (items, totalCount);
    }

    public async Task<OrderDetailDto?> GetOrderDetailByIdAsync(Guid orderId, Guid userId)
    {
        return await _dbContext.Orders
            .AsNoTracking()
            .IgnoreQueryFilters()
            .Where(o => o.Id == orderId && o.UserId == userId)
            .Select(o => new OrderDetailDto(
                o.Id,
                o.Status,
                o.Total,
                o.CreatedAt,
                o.UpdatedAt,
                o.Address,
                o.CancelledBy,
                o.CancelReason,
                o.Items
                    .OrderBy(oi => oi.Id)
                    .Select(oi => new OrderDetailItemDto(
                        oi.ProductName,
                        oi.VariantLabel,
                        oi.ImageUrl,
                        oi.UnitPrice,
                        oi.Quantity,
                        oi.UnitPrice * oi.Quantity))
                    .ToList(),
                _dbContext.Payments
                    .Where(p => p.OrderId == o.Id)
                    .Select(p => new OrderPaymentDto(p.Status, p.PaidAt))
                    .FirstOrDefault()))
            .FirstOrDefaultAsync();
    }

    public async Task<(IReadOnlyList<AdminOrderSummaryDto> Items, int TotalCount)> GetAdminOrdersAsync(
        AdminOrderQueryParamsDto filter,
        int page,
        int pageSize)
    {
        var query = _dbContext.Orders
            .AsNoTracking()
            .IgnoreQueryFilters();

        if (filter.Status.HasValue)
        {
            var status = filter.Status.Value;
            query = query.Where(o => o.Status == status);
        }

        if (filter.CreatedFrom.HasValue)
        {
            var fromUtc = AdminOrderQueryParamsDto.NormalizeUtc(filter.CreatedFrom.Value);
            query = query.Where(o => o.CreatedAt >= fromUtc);
        }

        if (filter.CreatedTo.HasValue)
        {
            var toUtc = AdminOrderQueryParamsDto.NormalizeUtc(filter.CreatedTo.Value);
            query = query.Where(o => o.CreatedAt <= toUtc);
        }

        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var escaped = EscapeLikePattern(filter.Search.Trim());
            var idPrefixPattern = $"{escaped}%";
            var emailPattern = $"%{escaped}%";
            query = query.Where(o =>
                EF.Functions.ILike(o.Id.ToString(), idPrefixPattern, "\\") ||
                EF.Functions.ILike(o.User.Email, emailPattern, "\\"));
        }

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderByDescending(o => o.CreatedAt)
            .ThenByDescending(o => o.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(o => new AdminOrderSummaryDto(
                o.Id,
                o.Status,
                o.Total,
                o.CreatedAt,
                o.Items.Sum(i => (int?)i.Quantity) ?? 0,
                _dbContext.Payments
                    .Where(p => p.OrderId == o.Id)
                    .Select(p => (PaymentStatus?)p.Status)
                    .FirstOrDefault(),
                o.User.Email,
                o.User.Name))
            .ToListAsync();

        return (items, totalCount);
    }

    public async Task<AdminOrderDetailDto?> GetAdminOrderDetailByIdAsync(Guid orderId)
    {
        return await _dbContext.Orders
            .AsNoTracking()
            .IgnoreQueryFilters()
            .Where(o => o.Id == orderId)
            .Select(o => new AdminOrderDetailDto(
                new OrderDetailDto(
                    o.Id,
                    o.Status,
                    o.Total,
                    o.CreatedAt,
                    o.UpdatedAt,
                    o.Address,
                    o.CancelledBy,
                    o.CancelReason,
                    o.Items
                        .OrderBy(oi => oi.Id)
                        .Select(oi => new OrderDetailItemDto(
                            oi.ProductName,
                            oi.VariantLabel,
                            oi.ImageUrl,
                            oi.UnitPrice,
                            oi.Quantity,
                            oi.UnitPrice * oi.Quantity))
                        .ToList(),
                    _dbContext.Payments
                        .Where(p => p.OrderId == o.Id)
                        .Select(p => new OrderPaymentDto(p.Status, p.PaidAt))
                        .FirstOrDefault()),
                o.User.Email,
                o.User.Name))
            .FirstOrDefaultAsync();
    }

    public async Task<DashboardStatsDto> GetDashboardStatsAsync(DateTime? createdFrom, DateTime? createdTo)
    {
        DateTime? fromUtc = createdFrom.HasValue
            ? AdminOrderQueryParamsDto.NormalizeUtc(createdFrom.Value)
            : null;
        DateTime? toUtc = createdTo.HasValue
            ? AdminOrderQueryParamsDto.NormalizeUtc(createdTo.Value)
            : null;

        var ordersQuery = _dbContext.Orders
            .AsNoTracking()
            .IgnoreQueryFilters();

        if (fromUtc.HasValue)
            ordersQuery = ordersQuery.Where(o => o.CreatedAt >= fromUtc.Value);
        if (toUtc.HasValue)
            ordersQuery = ordersQuery.Where(o => o.CreatedAt <= toUtc.Value);

        var statusCounts = await ordersQuery
            .GroupBy(o => o.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync();

        var totalOrders = statusCounts.Sum(x => x.Count);
        var countByStatusMap = statusCounts.ToDictionary(x => x.Status, x => x.Count);

        var byStatus = Enum.GetValues<OrderStatus>()
            .Select(status =>
            {
                var count = countByStatusMap.GetValueOrDefault(status, 0);
                return new DashboardStatusStatDto(status, count, ComputePercentage(count, totalOrders));
            })
            .ToList();

        var orderItemsQuery = _dbContext.OrderItems
            .AsNoTracking()
            .IgnoreQueryFilters();

        if (fromUtc.HasValue)
        {
            var f = fromUtc.Value;
            orderItemsQuery = orderItemsQuery.Where(oi => oi.Order.CreatedAt >= f);
        }

        if (toUtc.HasValue)
        {
            var t = toUtc.Value;
            orderItemsQuery = orderItemsQuery.Where(oi => oi.Order.CreatedAt <= t);
        }

        var categoryCounts = await orderItemsQuery
            .Select(oi => new
            {
                oi.OrderId,
                oi.Variant.Product.CategoryId,
                CategoryName = oi.Variant.Product.Category.Name
            })
            .Distinct()
            .GroupBy(x => new { x.CategoryId, x.CategoryName })
            .Select(g => new
            {
                g.Key.CategoryId,
                g.Key.CategoryName,
                OrderCount = g.Count()
            })
            .OrderByDescending(x => x.OrderCount)
            .ThenBy(x => x.CategoryName)
            .ToListAsync();

        var byCategory = categoryCounts
            .Select(c => new DashboardCategoryStatDto(
                c.CategoryId,
                c.CategoryName,
                c.OrderCount,
                ComputePercentage(c.OrderCount, totalOrders)))
            .ToList();

        var tagCounts = await orderItemsQuery
            .SelectMany(oi => oi.Variant.Product.ProductTags.Select(pt => new
            {
                oi.OrderId,
                pt.TagId,
                TagName = pt.Tag.Name
            }))
            .Distinct()
            .GroupBy(x => new { x.TagId, x.TagName })
            .Select(g => new
            {
                g.Key.TagId,
                g.Key.TagName,
                OrderCount = g.Count()
            })
            .OrderByDescending(x => x.OrderCount)
            .ThenBy(x => x.TagName)
            .ToListAsync();

        var byTag = tagCounts
            .Select(t => new DashboardTagStatDto(
                t.TagId,
                t.TagName,
                t.OrderCount,
                ComputePercentage(t.OrderCount, totalOrders)))
            .ToList();

        return new DashboardStatsDto(totalOrders, byStatus, byCategory, byTag);
    }

    public async Task SaveChangesAsync()
    {
        await _dbContext.SaveChangesAsync();
    }

    private static decimal ComputePercentage(int count, int total)
    {
        if (total <= 0)
            return 0m;

        return Math.Round(count * 100m / total, 1, MidpointRounding.AwayFromZero);
    }

    private static string EscapeLikePattern(string value) =>
        value
            .Replace("\\", "\\\\")
            .Replace("%", "\\%")
            .Replace("_", "\\_");
}