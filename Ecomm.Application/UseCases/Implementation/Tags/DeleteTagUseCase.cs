using Ecomm.Application.Exceptions;
using Ecomm.Application.Repositories.Abstraction;
using Ecomm.Application.UseCases.Abstraction.Tags;
using Microsoft.Extensions.Logging;

namespace Ecomm.Application.UseCases.Implementation.Tags;

public class DeleteTagUseCase : IDeleteTagUseCase
{
    private readonly ITagRepo _tagRepo;
    private readonly ILogger<DeleteTagUseCase> _logger;

    public DeleteTagUseCase(ITagRepo tagRepo, ILogger<DeleteTagUseCase> logger)
    {
        _tagRepo = tagRepo;
        _logger = logger;
    }

    public async Task ExecuteAsync(Guid id)
    {
        var tag = await _tagRepo.GetByIdAsync(id);
        if (tag == null)
            throw new TagNotFoundException(id);

        var isInUse = await _tagRepo.IsInUseAsync(id);
        if (isInUse)
            throw new TagInUseException(id);

        _tagRepo.Delete(tag);
        await _tagRepo.SaveChangesAsync();

        _logger.LogInformation("Tag {TagId} deleted", id);
    }
}
