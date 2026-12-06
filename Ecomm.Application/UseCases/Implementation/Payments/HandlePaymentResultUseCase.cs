using Ecomm.Application.Exceptions;
using Ecomm.Application.Repositories.Abstraction;
using Ecomm.Application.UseCases.Abstraction.Payments;
using Ecomm.Domain.Enums;
using Microsoft.Extensions.Logging;

namespace Ecomm.Application.UseCases.Implementation.Payments;

public class HandlePaymentResultUseCase : IHandlePaymentResultUseCase
{
    private readonly IPaymentRepo _paymentRepo;
    private readonly ILogger<HandlePaymentResultUseCase> _logger;

    public HandlePaymentResultUseCase(IPaymentRepo paymentRepo, ILogger<HandlePaymentResultUseCase> logger)
    {
        _paymentRepo = paymentRepo;
        _logger = logger;
    }

    public async Task ExecuteAsync(string provider, string providerReference, bool succeeded)
    {
        var payment = await _paymentRepo.GetByReferenceWithOrderAsync(provider, providerReference);
        if (payment == null)
        {
            _logger.LogWarning("Payment not found for provider {Provider} and reference {ProviderReference}", provider, providerReference);
            throw new PaymentNotFoundException();
        }

        if (payment.Status != PaymentStatus.Pending)
        {
            _logger.LogInformation("Payment {PaymentId} already has status {PaymentStatus}; skipping duplicate callback", payment.Id, payment.Status);
            return;
        }

        if (succeeded)
        {
            payment.MarkAsPaid();
            if (payment.Order.Status == OrderStatus.PendingPayment)
            {
                payment.Order.Confirm();
            }
            else
            {
                _logger.LogError(
                    "Payment {PaymentId} succeeded for order {OrderId} with status {OrderStatus} (not PendingPayment); manual refund is needed",
                    payment.Id, payment.OrderId, payment.Order.Status);
            }
        }
        else
        {
            payment.MarkAsFailed();
            if (payment.Order.Status == OrderStatus.PendingPayment)
            {
                payment.Order.Cancel(CancelledBy.System, "Payment failed");
            }
        }

        await _paymentRepo.SaveChangesAsync();
    }
}
