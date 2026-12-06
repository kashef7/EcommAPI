namespace Ecomm.Application.UseCases.Abstraction.Tags;

public interface IDeleteTagUseCase
{
    Task ExecuteAsync(Guid id);
}
