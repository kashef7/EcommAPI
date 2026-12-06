using Ecomm.Application.Dtos.Payment;

namespace Ecomm.Application.Services.Abstraction;

public interface IPaymentService
{
    Task<PaymentInitiationResult> Initiate(PaymentRequestDto requestDto);
    Task<string?> GetClientSecretAsync(string providerReference);
}