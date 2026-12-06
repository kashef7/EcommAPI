using Ecomm.Application.Dtos.Payment;

namespace Ecomm.Application.UseCases.Abstraction.Payments;

public interface IInitiatePaymentUseCase
{
    Task<PaymentInitiatedDto> ExecuteAsync(Guid userId, Guid orderId);
}