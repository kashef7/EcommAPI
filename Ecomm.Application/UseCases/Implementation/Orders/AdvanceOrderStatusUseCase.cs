using Ecomm.Application.Exceptions;
using Ecomm.Application.Repositories.Abstraction;
using Ecomm.Application.UseCases.Abstraction.Orders;
using Microsoft.Extensions.Logging;

namespace Ecomm.Application.UseCases.Implementation.Orders;

public class AdvanceOrderStatusUseCase : IAdvanceOrderStatusUseCase
{
    private readonly IOrderRepo _orderRepo;
    private readonly ILogger<AdvanceOrderStatusUseCase> _logger;

    public AdvanceOrderStatusUseCase(IOrderRepo orderRepo, ILogger<AdvanceOrderStatusUseCase> logger)
    {
        _orderRepo = orderRepo;
        _logger = logger;
    }

    public async Task ExecuteAsync(Guid orderId)
    {
        var order = await _orderRepo.GetByIdWithItemsAsync(orderId);
        if (order == null)
        {
            _logger.LogWarning("Order {OrderId} not found", orderId);
            throw new OrderNotFoundException();
        }

        order.AdvanceStatus();
        await _orderRepo.SaveChangesAsync();

        _logger.LogInformation("Order {OrderId} status advanced to {OrderStatus}", order.Id, order.Status);
    }
}
