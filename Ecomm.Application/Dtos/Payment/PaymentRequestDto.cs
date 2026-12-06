namespace Ecomm.Application.Dtos.Payment;

public record PaymentRequestDto(Guid OrderId,decimal Amount,string Currency); // currency should be an enum later