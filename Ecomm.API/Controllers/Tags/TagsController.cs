using Ecomm.Application.Dtos.Tags;
using Ecomm.Application.UseCases.Abstraction.Tags;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Ecomm.API.Controllers.Tags;

[ApiController]
[Authorize]
[Route("api/tags")]
public class TagsController : ControllerBase
{
    private readonly IGetAllTagsUseCase _getAllTagsUseCase;
    private readonly ICreateTagUseCase _createTagUseCase;
    private readonly IUpdateTagUseCase _updateTagUseCase;
    private readonly IDeleteTagUseCase _deleteTagUseCase;

    public TagsController(
        IGetAllTagsUseCase getAllTagsUseCase,
        ICreateTagUseCase createTagUseCase,
        IUpdateTagUseCase updateTagUseCase,
        IDeleteTagUseCase deleteTagUseCase)
    {
        _getAllTagsUseCase = getAllTagsUseCase;
        _createTagUseCase = createTagUseCase;
        _updateTagUseCase = updateTagUseCase;
        _deleteTagUseCase = deleteTagUseCase;
    }

    [AllowAnonymous]
    [HttpGet]
    public async Task<IActionResult> GetTags()
    {
        var tags = await _getAllTagsUseCase.ExecuteAsync();
        return Ok(tags);
    }

    [HttpPost]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> CreateTag(CreateTagDto dto)
    {
        var tag = await _createTagUseCase.ExecuteAsync(dto);
        return Created($"/api/tags/{tag.Id}", tag);
    }

    [HttpPatch("{id:guid}")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> RenameTag(Guid id, UpdateTagDto dto)
    {
        await _updateTagUseCase.ExecuteAsync(id, dto);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = "AdminOnly")]
    public async Task<IActionResult> DeleteTag(Guid id)
    {
        await _deleteTagUseCase.ExecuteAsync(id);
        return NoContent();
    }
}
