using Ecomm.Application.Dtos.Orders;
using Ecomm.Application.Exceptions;
using Ecomm.Application.Repositories.Abstraction;
using Ecomm.Application.UseCases.Abstraction.Orders;
using Microsoft.Extensions.Logging;

namespace Ecomm.Application.UseCases.Implementation.Orders;

public class GetAdminOrderByIdUseCase : IGetAdminOrderByIdUseCase
{
    private readonly IOrderRepo _orderRepo;
    private readonly ILogger<GetAdminOrderByIdUseCase> _logger;

    public GetAdminOrderByIdUseCase(IOrderRepo orderRepo, ILogger<GetAdminOrderByIdUseCase> logger)
    {
        _orderRepo = orderRepo;
        _logger = logger;
    }

    public async Task<AdminOrderDetailDto> ExecuteAsync(Guid orderId)
    {
        var order = await _orderRepo.GetAdminOrderDetailByIdAsync(orderId);
        if (order == null)
        {
            _logger.LogWarning("Admin order {OrderId} not found", orderId);
            throw new OrderNotFoundException();
        }

        return order;
    }
}
