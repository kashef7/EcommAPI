namespace Ecomm.Application.Exceptions;

public class PaymentNotFoundException : AppException
{
    public PaymentNotFoundException() : base("Payment not found")
    {
    }
}
