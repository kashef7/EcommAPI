namespace Ecomm.Application.Dtos.Payment;

public record PaymentInitiatedDto(Guid PaymentId, Guid OrderId, string Provider, string ProviderRef, string? ClientSecret);