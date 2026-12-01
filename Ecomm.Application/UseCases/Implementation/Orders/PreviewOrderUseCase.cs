using Ecomm.Application.Dtos.Orders;
using Ecomm.Application.Exceptions;
using Ecomm.Application.Repositories.Abstraction;
using Ecomm.Application.UseCases.Abstraction.Orders;
using Ecomm.Domain.Exceptions;
using Microsoft.Extensions.Logging;

namespace Ecomm.Application.UseCases.Implementation.Orders;

public class PreviewOrderUseCase : IPreviewOrderUseCase
{
    private readonly ICartRepo _cartRepo;
    private readonly ILogger<PreviewOrderUseCase> _logger;

    public PreviewOrderUseCase(ICartRepo cartRepo, ILogger<PreviewOrderUseCase> logger)
    {
        _cartRepo = cartRepo;
        _logger = logger;
    }

    public async Task<OrderPreviewDto> ExecuteAsync(Guid userId, CreateOrderDto orderDto)
    {
        if (string.IsNullOrWhiteSpace(orderDto.Address))
            throw new DomainException("Order address cannot be empty.");

        var cart = await _cartRepo.GetCartDisplayAsync(userId);
        if (cart.CartItems.Count == 0)
        {
            _logger.LogWarning("Order preview blocked for user {UserId}: cart is empty", userId);
            throw new EmptyCartException();
        }

        var items = cart.CartItems
            .Select(i => new OrderPreviewItemDto(
                i.ProductName,
                i.VariantLabel,
                i.ImageUrl,
                i.UnitPrice,
                i.Quantity,
                i.LineTotal))
            .ToList();

        return new OrderPreviewDto(orderDto.Address, items, cart.TotalPrice);
    }
}
