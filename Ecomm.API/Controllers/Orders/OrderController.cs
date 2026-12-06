using Ecomm.API.Extensions;
using Ecomm.Application.Dtos.Orders;
using Ecomm.Application.UseCases.Abstraction.Orders;
using Ecomm.Application.UseCases.Abstraction.Payments;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Ecomm.API.Controllers.Orders;




[ApiController]
[Authorize]
[Route("api/orders")]
public class OrderController : ControllerBase
{
    private readonly ICreateOrderUseCase _createOrderUseCase;
    private readonly IPreviewOrderUseCase _previewOrderUseCase;
    private readonly IInitiatePaymentUseCase _initiatePaymentUseCase;
    private readonly IGetMyOrdersUseCase _getMyOrdersUseCase;
    private readonly IGetOrderByIdUseCase _getOrderByIdUseCase;

    public OrderController(
        ICreateOrderUseCase createOrderUseCase,
        IPreviewOrderUseCase previewOrderUseCase,
        IInitiatePaymentUseCase initiatePaymentUseCase,
        IGetMyOrdersUseCase getMyOrdersUseCase,
        IGetOrderByIdUseCase getOrderByIdUseCase)
    {
        _createOrderUseCase = createOrderUseCase;
        _previewOrderUseCase = previewOrderUseCase;
        _initiatePaymentUseCase = initiatePaymentUseCase;
        _getMyOrdersUseCase = getMyOrdersUseCase;
        _getOrderByIdUseCase = getOrderByIdUseCase;
    }

    [HttpGet]
    public async Task<IActionResult> GetMyOrders([FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        if (!User.TryGetUserId(out var userId))
        {
            return Unauthorized();
        }
        var result = await _getMyOrdersUseCase.ExecuteAsync(userId, page, pageSize);
        return Ok(result);
    }

    [HttpGet("{orderId:guid}")]
    public async Task<IActionResult> GetOrderById(Guid orderId)
    {
        if (!User.TryGetUserId(out var userId))
        {
            return Unauthorized();
        }
        var result = await _getOrderByIdUseCase.ExecuteAsync(userId, orderId);
        return Ok(result);
    }

    [HttpPost("preview")]
    public async Task<IActionResult> PreviewOrder(CreateOrderDto previewOrder)
    {
        if (!User.TryGetUserId(out var userId))
        {
            return Unauthorized();
        }

        var result = await _previewOrderUseCase.ExecuteAsync(userId, previewOrder);
        return Ok(result);
    }

    [HttpPost]
    public async Task<IActionResult> CreateOrder(CreateOrderDto createOrder)
    {
        if (!User.TryGetUserId(out var userId))
        {
            return Unauthorized();
        }
        var result= await _createOrderUseCase.ExecuteAsync(userId, createOrder);
        return Ok(result);
    }

    [HttpPost("{orderId:guid}/pay")]
    public async Task<IActionResult> Pay(Guid orderId)
    {
        if (!User.TryGetUserId(out var userId))
        {
            return Unauthorized();
        }
        var result = await _initiatePaymentUseCase.ExecuteAsync(userId, orderId);
        return Ok(result);
    }
}