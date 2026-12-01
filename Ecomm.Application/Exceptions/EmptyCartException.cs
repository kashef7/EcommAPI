namespace Ecomm.Application.Exceptions;

public class EmptyCartException : AppException
{
    public EmptyCartException() : base("Your cart is empty.") { }
}