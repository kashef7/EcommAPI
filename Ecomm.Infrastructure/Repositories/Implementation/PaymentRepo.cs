using Ecomm.Application.Repositories.Abstraction;
using Ecomm.Domain.Entities.Payments;
using Ecomm.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Ecomm.Infrastructure.Repositories.Implementation;

public class PaymentRepo:IPaymentRepo
{
    private readonly AppDbContext _dbContext;
    
    public PaymentRepo(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }
    public async Task AddPaymentAsync(Payment payment)
    {
        await _dbContext.Payments.AddAsync(payment);
    }

    public async Task<Payment?> GetByOrderIdAsync(Guid orderId)
    {
        return await _dbContext.Payments.FirstOrDefaultAsync(p => p.OrderId == orderId);
    }

    public async Task<Payment?> GetByReferenceWithOrderAsync(string provider, string reference)
    {
        return await _dbContext.Payments
            .IgnoreQueryFilters()
            .Include(p => p.Order)
            .ThenInclude(o => o.Items)
            .ThenInclude(oi => oi.Variant)
            .FirstOrDefaultAsync(p => p.ProviderReference == reference && p.Provider == provider);
    }

    public async Task SaveChangesAsync()
    {
        await _dbContext.SaveChangesAsync();
    }
}