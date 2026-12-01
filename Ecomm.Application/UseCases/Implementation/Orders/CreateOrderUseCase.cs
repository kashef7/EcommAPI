using Ecomm.Application.Dtos.Orders;
using Ecomm.Application.Exceptions;
using Ecomm.Application.Repositories.Abstraction;
using Ecomm.Application.UseCases.Abstraction.Carts;
using Ecomm.Application.UseCases.Abstraction.Orders;
using Ecomm.Domain.Entities.Orders;
using Microsoft.Extensions.Logging;

namespace Ecomm.Application.UseCases.Implementation.Orders;

public class CreateOrderUseCase : ICreateOrderUseCase
{
    private readonly ICartRepo _cartRepo;
    private readonly IOrderRepo _orderRepo;
    private readonly IUserRepo _userRepo;
    private readonly IValidateCartUseCase _validateCartUseCase;
    private readonly ILogger<CreateOrderUseCase> _logger;

    public CreateOrderUseCase(ICartRepo cartRepo,IUserRepo userRepo,IOrderRepo orderRepo,IValidateCartUseCase validateCartUseCase, ILogger<CreateOrderUseCase> logger)
    {
        _cartRepo = cartRepo;
        _orderRepo = orderRepo;
        _userRepo = userRepo;
        _validateCartUseCase = validateCartUseCase;
        _logger = logger;
    }
    
    public async Task<CreatedOrderDto> ExecuteAsync(Guid userId, CreateOrderDto orderDto)
    {
        var validateCartResult = await _validateCartUseCase.ExecuteAsync(userId);
        if (!validateCartResult.IsValid)
        {
            _logger.LogWarning(
                "Order blocked for user {UserId}: {IssuesCount} cart issue(s)",
                userId, validateCartResult.Issues.Count);
            throw new InvalidCartException(validateCartResult);
        }
        
        var cart = await _cartRepo.GetCartForValidationAsync(userId);
        if (cart is null || cart.Items.Count == 0)
        {
            _logger.LogWarning("Order blocked for user {UserId}: cart is empty", userId);
            throw new EmptyCartException();
        }
        var user = await _userRepo.GetUserByIdAsync(userId);
        if (user == null)
        {
            _logger.LogWarning("User {UserId} not found", userId);
            throw new UserNotFoundException();
        }
        var order = new Order(user, orderDto.Address);
        foreach (var item in cart.Items)
        {
            order.AddItem(item.Variant, item.Quantity);
        }
        await _orderRepo.CreateOrderAsync(order);
        cart.Clear();
        await _orderRepo.SaveChangesAsync();
        _logger.LogInformation("Order {OrderId} created for user {UserId}", order.Id, userId);
        return new CreatedOrderDto(order.Id, order.Address);
    }
}