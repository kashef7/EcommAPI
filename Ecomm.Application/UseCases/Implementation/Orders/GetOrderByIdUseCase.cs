using Ecomm.Application.Dtos.Orders;
using Ecomm.Application.Exceptions;
using Ecomm.Application.Repositories.Abstraction;
using Ecomm.Application.UseCases.Abstraction.Orders;
using Microsoft.Extensions.Logging;

namespace Ecomm.Application.UseCases.Implementation.Orders;

public class GetOrderByIdUseCase : IGetOrderByIdUseCase
{
    private readonly IOrderRepo _orderRepo;
    private readonly ILogger<GetOrderByIdUseCase> _logger;

    public GetOrderByIdUseCase(IOrderRepo orderRepo, ILogger<GetOrderByIdUseCase> logger)
    {
        _orderRepo = orderRepo;
        _logger = logger;
    }

    public async Task<OrderDetailDto> ExecuteAsync(Guid userId, Guid orderId)
    {
        var order = await _orderRepo.GetOrderDetailByIdAsync(orderId, userId);
        if (order == null)
        {
            _logger.LogWarning("Order {OrderId} not found for user {UserId}", orderId, userId);
            throw new OrderNotFoundException();
        }

        return order;
    }
}
