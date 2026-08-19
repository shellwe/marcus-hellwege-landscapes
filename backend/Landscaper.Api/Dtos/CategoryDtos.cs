namespace Landscaper.Api.Dtos;

public record CategoryDto(int Id, string Title, string Slug, string ParagraphText, int SortOrder, bool IsVisible);
public record CreateCategoryRequest(string Title, string Slug, string ParagraphText, int SortOrder, bool IsVisible);
public record UpdateCategoryRequest(string Title, string Slug, string ParagraphText, int SortOrder, bool IsVisible);
