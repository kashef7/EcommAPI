using Ecomm.Application.Dtos.Payment;
using Ecomm.Application.Services.Abstraction;

namespace Ecomm.Infrastructure.Services.Implementation;

public class FakePaymentService : IPaymentService
{
    public Task<PaymentInitiationResult> Initiate(PaymentRequestDto requestDto) => Task.FromResult(new PaymentInitiationResult("Fake", $"fake_{Guid.CreateVersion7():N}", null));
    public Task<string?> GetClientSecretAsync(string providerReference) => Task.FromResult<string?>(null);
}