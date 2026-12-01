using Ecomm.Application.Repositories.Abstraction;
using Ecomm.Domain.Entities.Orders;
using Ecomm.Infrastructure.Persistence;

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

    public async Task SaveChangesAsync()
    {
        await _dbContext.SaveChangesAsync();
    }
}