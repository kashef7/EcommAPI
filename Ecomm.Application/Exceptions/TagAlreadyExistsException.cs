namespace Ecomm.Application.Exceptions;

public class TagAlreadyExistsException : AppException
{
    public TagAlreadyExistsException(string name)
        : base($"Tag '{name}' already exists.")
    {
    }
}
