using Ecomm.Application.Dtos.Orders;
using Ecomm.Application.UseCases.Abstraction.Orders;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Ecomm.API.Controllers.Orders;

[ApiController]
[Authorize(Policy = "AdminOnly")]
[Route("api/admin/orders")]
public class AdminOrdersController : ControllerBase
{
    private readonly IAdvanceOrderStatusUseCase _advanceOrderStatusUseCase;
    private readonly ICancelOrderUseCase _cancelOrderUseCase;
    private readonly IGetAdminOrdersUseCase _getAdminOrdersUseCase;
    private readonly IGetAdminOrderByIdUseCase _getAdminOrderByIdUseCase;

    public AdminOrdersController(
        IAdvanceOrderStatusUseCase advanceOrderStatusUseCase,
        ICancelOrderUseCase cancelOrderUseCase,
        IGetAdminOrdersUseCase getAdminOrdersUseCase,
        IGetAdminOrderByIdUseCase getAdminOrderByIdUseCase)
    {
        _advanceOrderStatusUseCase = advanceOrderStatusUseCase;
        _cancelOrderUseCase = cancelOrderUseCase;
        _getAdminOrdersUseCase = getAdminOrdersUseCase;
        _getAdminOrderByIdUseCase = getAdminOrderByIdUseCase;
    }

    [HttpGet]
    public async Task<IActionResult> GetOrders([FromQuery] AdminOrderQueryParamsDto queryParams)
    {
        var result = await _getAdminOrdersUseCase.ExecuteAsync(queryParams);
        return Ok(result);
    }

    [HttpGet("{orderId:guid}")]
    public async Task<IActionResult> GetOrderById(Guid orderId)
    {
        var result = await _getAdminOrderByIdUseCase.ExecuteAsync(orderId);
        return Ok(result);
    }

    [HttpPatch("{orderId:guid}/advance")]
    public async Task<IActionResult> AdvanceOrderStatus(Guid orderId)
    {
        await _advanceOrderStatusUseCase.ExecuteAsync(orderId);
        return NoContent();
    }

    [HttpPatch("{orderId:guid}/cancel")]
    public async Task<IActionResult> CancelOrder(Guid orderId, CancelOrderDto dto)
    {
        await _cancelOrderUseCase.ExecuteAsync(orderId, dto);
        return NoContent();
    }
}
