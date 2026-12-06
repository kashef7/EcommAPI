namespace Ecomm.Application.UseCases.Abstraction.Orders;

public interface IAdvanceOrderStatusUseCase
{
    Task ExecuteAsync(Guid orderId);
}
