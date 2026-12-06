namespace Ecomm.Application.Exceptions;

public class OrderCannotBePaidException:AppException
{
    public OrderCannotBePaidException() : base("Order cannot be paid")
    {
    }
}