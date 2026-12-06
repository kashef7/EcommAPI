using Ecomm.Domain.Entities.Tags;

namespace Ecomm.Application.Repositories.Abstraction;

public interface ITagRepo
{
    Task<IReadOnlyList<Tag>> GetAllAsync();
    Task<Tag?> GetByIdAsync(Guid id);
    Task<Tag?> GetByNameAsync(string name);
    Task AddAsync(Tag tag);
    Task<bool> IsInUseAsync(Guid tagId);
    void Delete(Tag tag);
    Task<IReadOnlyList<Tag>> GetOrCreateTagsAsync(IEnumerable<string> tagNames);
    Task SaveChangesAsync();
}
