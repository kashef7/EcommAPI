using Ecomm.Application.Dtos.Tags;
using Ecomm.Application.Exceptions;
using Ecomm.Application.Repositories.Abstraction;
using Ecomm.Application.UseCases.Abstraction.Tags;
using Ecomm.Domain.Entities.Tags;
using Microsoft.Extensions.Logging;

namespace Ecomm.Application.UseCases.Implementation.Tags;

public class CreateTagUseCase : ICreateTagUseCase
{
    private readonly ITagRepo _tagRepo;
    private readonly ILogger<CreateTagUseCase> _logger;

    public CreateTagUseCase(ITagRepo tagRepo, ILogger<CreateTagUseCase> logger)
    {
        _tagRepo = tagRepo;
        _logger = logger;
    }

    public async Task<TagDto> ExecuteAsync(CreateTagDto dto)
    {
        var tag = new Tag(dto.Name);
        var existing = await _tagRepo.GetByNameAsync(tag.Name);
        if (existing != null)
            throw new TagAlreadyExistsException(tag.Name);

        await _tagRepo.AddAsync(tag);
        await _tagRepo.SaveChangesAsync();

        _logger.LogInformation("Tag {TagId} ({TagName}) created", tag.Id, tag.Name);
        return new TagDto(tag.Id, tag.Name, tag.CreatedAt);
    }
}
