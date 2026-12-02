namespace Ecomm.Domain.Enums;

public enum OrderStatus
{
    PendingPayment = 0,
    Confirmed = 1,
    InProgress = 2,
    Delivered = 3,
    Cancelled = 4
}