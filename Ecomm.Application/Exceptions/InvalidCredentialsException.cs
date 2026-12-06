namespace Ecomm.Application.Exceptions;

public class InvalidCredentialsException : AppException
{
    public  InvalidCredentialsException() : base("Invalid Email or Password")
    {}
}