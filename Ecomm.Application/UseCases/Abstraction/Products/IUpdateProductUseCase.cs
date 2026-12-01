using Ecomm.Application.Dtos.Products;

namespace Ecomm.Application.UseCases.Abstraction.Products;

public interface IUpdateProductUseCase
{
    Task ExecuteAsync(Guid id, UpdateProductDto productDto);
}
