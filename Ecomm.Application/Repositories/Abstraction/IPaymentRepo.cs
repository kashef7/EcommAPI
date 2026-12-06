using Ecomm.Domain.Entities.Payments;

namespace Ecomm.Application.Repositories.Abstraction;

public interface IPaymentRepo
{
    Task AddPaymentAsync(Payment payment);
    Task<Payment?> GetByOrderIdAsync(Guid orderId);
    Task<Payment?> GetByReferenceWithOrderAsync(string provider,string reference);
    Task SaveChangesAsync();
}