namespace Ecomm.Application.Dtos.Carts;

public record CartValidationResultDto(
    bool IsValid,
    IReadOnlyList<CartItemValidationIssueDto> Items)
{
    public IReadOnlyList<CartItemValidationIssueDto> Issues => Items;
}

public record CartItemValidationIssueDto(
    Guid VariantId,
    string ProductName,
    string VariantLabel,
    IReadOnlyList<string> IssueTypes,
    IReadOnlyList<string> Messages,
    decimal? OldPrice = null,
    decimal? NewPrice = null,
    int? AvailableQuantity = null)
{
    public string Message => string.Join("; ", Messages);
}
