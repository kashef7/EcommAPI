using Ecomm.API.Extensions;
using Ecomm.Application.Dtos.Orders;
using Ecomm.Application.UseCases.Abstraction.Orders;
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

    public OrderController(
        ICreateOrderUseCase createOrderUseCase,
        IPreviewOrderUseCase previewOrderUseCase)
    {
        _createOrderUseCase = createOrderUseCase;
        _previewOrderUseCase = previewOrderUseCase;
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
}