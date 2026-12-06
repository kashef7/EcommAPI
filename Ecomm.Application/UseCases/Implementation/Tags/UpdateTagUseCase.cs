using Ecomm.Application.Dtos.Tags;
using Ecomm.Application.Exceptions;
using Ecomm.Application.Repositories.Abstraction;
using Ecomm.Application.UseCases.Abstraction.Tags;
using Microsoft.Extensions.Logging;

namespace Ecomm.Application.UseCases.Implementation.Tags;

public class UpdateTagUseCase : IUpdateTagUseCase
{
    private readonly ITagRepo _tagRepo;
    private readonly ILogger<UpdateTagUseCase> _logger;

    public UpdateTagUseCase(ITagRepo tagRepo, ILogger<UpdateTagUseCase> logger)
    {
        _tagRepo = tagRepo;
        _logger = logger;
    }

    public async Task ExecuteAsync(Guid id, UpdateTagDto dto)
    {
        var tag = await _tagRepo.GetByIdAsync(id);
        if (tag == null)
            throw new TagNotFoundException(id);

        var existing = await _tagRepo.GetByNameAsync(dto.Name);
        if (existing != null && existing.Id != id)
            throw new TagAlreadyExistsException(existing.Name);

        tag.Rename(dto.Name);
        await _tagRepo.SaveChangesAsync();

        _logger.LogInformation("Tag {TagId} renamed to {TagName}", id, tag.Name);
    }
}
