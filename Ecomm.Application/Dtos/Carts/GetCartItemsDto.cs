namespace Ecomm.Application.Dtos.Carts;

public record GetCartItemsDto(IReadOnlyList<CartItemDto> CartItems, decimal TotalPrice);
