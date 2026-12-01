using Ecomm.Application.Dtos.Tags;
using Ecomm.Application.Repositories.Abstraction;
using Ecomm.Application.UseCases.Abstraction.Tags;
using Microsoft.Extensions.Logging;

namespace Ecomm.Application.UseCases.Implementation.Tags;

public class GetAllTagsUseCase : IGetAllTagsUseCase
{
    private readonly ITagRepo _tagRepo;
    private readonly ILogger<GetAllTagsUseCase> _logger;

    public GetAllTagsUseCase(ITagRepo tagRepo, ILogger<GetAllTagsUseCase> logger)
    {
        _tagRepo = tagRepo;
        _logger = logger;
    }

    public async Task<IReadOnlyList<TagDto>> ExecuteAsync()
    {
        var tags = await _tagRepo.GetAllAsync();
        return tags
            .Select(t => new TagDto(t.Id, t.Name, t.CreatedAt))
            .ToList();
    }
}
