using System.ComponentModel.DataAnnotations;
using Ecomm.Domain.Enums;

namespace Ecomm.Application.Dtos.Orders;

public record DashboardQueryParamsDto : IValidatableObject
{
    public DateTime? CreatedFrom { get; set; }

    public DateTime? CreatedTo { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (CreatedFrom.HasValue && CreatedTo.HasValue)
        {
            var fromUtc = AdminOrderQueryParamsDto.NormalizeUtc(CreatedFrom.Value);
            var toUtc = AdminOrderQueryParamsDto.NormalizeUtc(CreatedTo.Value);
            if (fromUtc > toUtc)
            {
                yield return new ValidationResult(
                    "CreatedFrom cannot be later than CreatedTo.",
                    [nameof(CreatedFrom), nameof(CreatedTo)]);
            }
        }
    }
}

/// <summary>
/// Aggregated order statistics for the admin dashboard.
/// Category and tag percentages can exceed 100% in total because a single order may contain items from multiple categories or tags.
/// </summary>
public record DashboardStatsDto(
    int TotalOrders,
    IReadOnlyList<DashboardStatusStatDto> ByStatus,
    IReadOnlyList<DashboardCategoryStatDto> ByCategory,
    IReadOnlyList<DashboardTagStatDto> ByTag);

public record DashboardStatusStatDto(
    OrderStatus Status,
    int Count,
    decimal Percentage);

public record DashboardCategoryStatDto(
    Guid CategoryId,
    string Name,
    int OrderCount,
    decimal Percentage);

public record DashboardTagStatDto(
    Guid TagId,
    string Name,
    int OrderCount,
    decimal Percentage);
