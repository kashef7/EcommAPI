namespace Ecomm.Application.Exceptions;

public class TagInUseException : AppException
{
    public TagInUseException(Guid id)
        : base($"Tag {id} cannot be deleted because it is still used by products.")
    {
    }
}
