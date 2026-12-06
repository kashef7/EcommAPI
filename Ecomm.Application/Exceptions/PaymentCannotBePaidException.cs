namespace Ecomm.Application.Exceptions;

public class PaymentCannotBePaidException : AppException
{
    public PaymentCannotBePaidException() : base("Payment cannot be paid")
    {
    }
}