namespace Ecomm.Application.Exceptions;

public class TagNotFoundException : AppException
{
    public TagNotFoundException(Guid? id = null)
        : base(id.HasValue ? $"Tag {id} was not found." : "Tag not found")
    {
    }
}
