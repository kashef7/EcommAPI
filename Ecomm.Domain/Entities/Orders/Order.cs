using Ecomm.Domain.Entities.OrderItems;
using Ecomm.Domain.Entities.Products;
using Ecomm.Domain.Entities.Users;
using Ecomm.Domain.Enums;
using Ecomm.Domain.Exceptions;

namespace Ecomm.Domain.Entities.Orders;

public class Order
{
    private readonly List<OrderItem> _items = [];

    public Guid Id { get; init; } = Guid.CreateVersion7();
    public Guid UserId { get; init; }
    public User User { get; init; } = null!;
    public OrderStatus Status { get; private set; }
    public decimal Total { get; private set; }
    public string Address { get; private set; } = null!;
    public CancelledBy? CancelledBy { get; private set; }
    public string? CancelReason { get; private set; }
    public DateTime CreatedAt { get; init; }
    public DateTime UpdatedAt { get; private set; }

    public IReadOnlyCollection<OrderItem> Items => _items.AsReadOnly();

    private Order() { }

    public Order(User user, string address)
    {
        if (string.IsNullOrWhiteSpace(address))
            throw new DomainException("Order address cannot be empty.");

        UserId = user.Id;
        User = user;
        Status = OrderStatus.PendingPayment;
        Total = 0;
        Address = address;

        var now = DateTime.UtcNow;
        CreatedAt = now;
        UpdatedAt = now;
    }

    public void AddItem(
        ProductVariant variant,
        int quantity,
        string? productName = null,
        string? variantLabel = null,
        string? imageUrl = null) 
    {
        if (Status != OrderStatus.PendingPayment)
            throw new DomainException("Items can only be added to an order while in PendingPayment status.");

        if (quantity <= 0)
            throw new DomainException("Quantity must be greater than zero.");

        variant.DecreaseStock(quantity);

        var existingItem = _items.FirstOrDefault(i => i.VariantId == variant.Id);
        if (existingItem != null)
        {
            existingItem.IncreaseQuantity(quantity);
        }
        else
        {
            var resolvedProductName = productName ?? variant.Product?.Name ?? string.Empty;
            var resolvedVariantLabel = variantLabel ?? BuildVariantLabel(variant);
            var resolvedImageUrl = imageUrl ?? variant.Product?.Images?.OrderBy(i => i.SortOrder).FirstOrDefault()?.Url;

            _items.Add(new OrderItem(
                this,
                variant,
                quantity,
                resolvedProductName,
                resolvedVariantLabel,
                resolvedImageUrl,
                variant.Price));
        }

        RecalculateTotal();
        UpdatedAt = DateTime.UtcNow;
    }

    public void UpdateAddress(string address)
    {
        if (Status != OrderStatus.PendingPayment)
            throw new DomainException("Order address can only be updated while in PendingPayment status.");

        if (string.IsNullOrWhiteSpace(address))
            throw new DomainException("Order address cannot be empty.");

        Address = address;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Confirm()
    {
        EnsureTransitionAllowed(OrderStatus.Confirmed);

        Status = OrderStatus.Confirmed;
        UpdatedAt = DateTime.UtcNow;
    }

    public void StartProgress()
    {
        EnsureTransitionAllowed(OrderStatus.InProgress);

        Status = OrderStatus.InProgress;
        UpdatedAt = DateTime.UtcNow;
    }

    public void MarkDelivered()
    {
        EnsureTransitionAllowed(OrderStatus.Delivered);

        Status = OrderStatus.Delivered;
        UpdatedAt = DateTime.UtcNow;
    }

    public void AdvanceStatus()
    {
        switch (Status)
        {
            case OrderStatus.Confirmed:
                StartProgress();
                break;
            case OrderStatus.InProgress:
                MarkDelivered();
                break;
            default:
                throw new InvalidStatusTransitionException("Order", Status.ToString(), "next stage");
        }
    }

    /// <summary>
    /// Cancels the order and restores stock.
    /// Items and their Variants must be loaded before calling this.
    /// </summary>
    public void Cancel(CancelledBy cancelledBy, string? reason = null)
    {
        EnsureTransitionAllowed(OrderStatus.Cancelled);

        if (cancelledBy != Enums.CancelledBy.User && string.IsNullOrWhiteSpace(reason))
            throw new DomainException("A cancel reason is required for admin or system cancellations.");

        foreach (var item in _items)
        {
            item.Variant.IncreaseStock(item.Quantity);
        }

        Status = OrderStatus.Cancelled;
        CancelledBy = cancelledBy;
        CancelReason = string.IsNullOrWhiteSpace(reason) ? null : reason.Trim();
        UpdatedAt = DateTime.UtcNow;
    }
    

    private void EnsureTransitionAllowed(OrderStatus newStatus)
    {
        var isValid = Status switch
        {
            OrderStatus.PendingPayment => newStatus is OrderStatus.Confirmed or OrderStatus.Cancelled,
            OrderStatus.Confirmed => newStatus is OrderStatus.InProgress or OrderStatus.Cancelled,
            OrderStatus.InProgress => newStatus is OrderStatus.Delivered or OrderStatus.Cancelled,
            _ => false
        };

        if (!isValid)
            throw new InvalidStatusTransitionException("Order", Status.ToString(), newStatus.ToString());
    }

    private static string BuildVariantLabel(ProductVariant variant)
    {
        if (variant.OptionValues == null || variant.OptionValues.Count == 0)
            return string.Empty;

        var labels = variant.OptionValues
            .Where(ov => ov.OptionValue?.Option != null)
            .OrderBy(ov => ov.OptionValue.Option.SortOrder)
            .Select(ov => $"{ov.OptionValue.Option.Name}: {ov.OptionValue.Value}")
            .ToList();

        return labels.Count > 0 ? string.Join(", ", labels) : string.Empty;
    }

    private void RecalculateTotal()
    {
        Total = _items.Sum(i => i.Quantity * i.UnitPrice);
    }
    
    
}