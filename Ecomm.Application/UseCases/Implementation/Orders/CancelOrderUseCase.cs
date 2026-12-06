using Ecomm.Application.Dtos.Orders;
using Ecomm.Application.Exceptions;
using Ecomm.Application.Repositories.Abstraction;
using Ecomm.Application.UseCases.Abstraction.Orders;
using Ecomm.Domain.Enums;
using Microsoft.Extensions.Logging;

namespace Ecomm.Application.UseCases.Implementation.Orders;

public class CancelOrderUseCase : ICancelOrderUseCase
{
    private readonly IOrderRepo _orderRepo;
    private readonly IPaymentRepo _paymentRepo;
    private readonly ILogger<CancelOrderUseCase> _logger;

    public CancelOrderUseCase(
        IOrderRepo orderRepo,
        IPaymentRepo paymentRepo,
        ILogger<CancelOrderUseCase> logger)
    {
        _orderRepo = orderRepo;
        _paymentRepo = paymentRepo;
        _logger = logger;
    }

    public async Task ExecuteAsync(Guid orderId, CancelOrderDto dto)
    {
        var order = await _orderRepo.GetByIdWithItemsAsync(orderId);
        if (order == null)
        {
            _logger.LogWarning("Order {OrderId} not found", orderId);
            throw new OrderNotFoundException();
        }

        order.Cancel(CancelledBy.Admin, dto.Reason);
        await _orderRepo.SaveChangesAsync();

        var payment = await _paymentRepo.GetByOrderIdAsync(orderId);
        if (payment?.Status == PaymentStatus.Paid)
        {
            _logger.LogWarning(
                "Order {OrderId} was cancelled by admin while payment {PaymentId} is Paid; manual refund is needed",
                orderId, payment.Id);
        }

        _logger.LogInformation("Order {OrderId} cancelled by admin", orderId);
    }
}
