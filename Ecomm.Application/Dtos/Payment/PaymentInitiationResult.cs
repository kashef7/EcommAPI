namespace Ecomm.Application.Dtos.Payment;

public record PaymentInitiationResult(string Provider,string ProviderRef,string? ClientSecret);