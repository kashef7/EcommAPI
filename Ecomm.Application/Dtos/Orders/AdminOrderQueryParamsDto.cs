using System.ComponentModel.DataAnnotations;
using Ecomm.Domain.Enums;

namespace Ecomm.Application.Dtos.Orders;

public record AdminOrderQueryParamsDto : IValidatableObject
{
    public int Page { get; set; } = 1;

    public int PageSize { get; set; } = 20;

    [EnumDataType(typeof(OrderStatus))]
    public OrderStatus? Status { get; set; }

    public DateTime? CreatedFrom { get; set; }

    public DateTime? CreatedTo { get; set; }

    [MaxLength(200)]
    public string? Search { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (CreatedFrom.HasValue && CreatedTo.HasValue)
        {
            var fromUtc = NormalizeUtc(CreatedFrom.Value);
            var toUtc = NormalizeUtc(CreatedTo.Value);
            if (fromUtc > toUtc)
            {
                yield return new ValidationResult(
                    "CreatedFrom cannot be later than CreatedTo.",
                    [nameof(CreatedFrom), nameof(CreatedTo)]);
            }
        }
    }

    public static DateTime NormalizeUtc(DateTime value) => value.Kind switch
    {
        DateTimeKind.Utc => value,
        DateTimeKind.Local => value.ToUniversalTime(),
        _ => DateTime.SpecifyKind(value, DateTimeKind.Utc)
    };
}
