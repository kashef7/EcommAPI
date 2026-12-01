using Ecomm.Application.Dtos.Carts;

namespace Ecomm.Application.Exceptions;


public class InvalidCartException : AppException
{
    public IReadOnlyList<CartItemValidationIssueDto> Issues { get; }

    public InvalidCartException(CartValidationResultDto validation)
        : base("Your cart has changed. Review the issues and try again.")
    {
        Issues = validation.Issues;
    }
}