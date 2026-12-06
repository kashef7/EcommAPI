namespace Ecomm.Application.UseCases.Abstraction.Payments;

public interface IHandlePaymentResultUseCase
{
    Task ExecuteAsync(string provider, string providerReference, bool succeeded);
}
