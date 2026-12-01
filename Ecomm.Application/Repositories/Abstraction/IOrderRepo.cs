using Ecomm.Domain.Entities.Orders;

namespace Ecomm.Application.Repositories.Abstraction;

public interface IOrderRepo
{
    Task CreateOrderAsync(Order order);
    Task SaveChangesAsync();
}