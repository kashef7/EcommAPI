namespace Ecomm.Application.Exceptions;

public class OrderNotFoundException:AppException
{
    public OrderNotFoundException() : base("Order not found")
    {
    }
}