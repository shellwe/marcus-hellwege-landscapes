namespace Landscaper.Api.Models;

public class Category
{
    public int Id { get; set; }
    public required string Title { get; set; }
    public required string Slug { get; set; }
    public string ParagraphText { get; set; }  = string.Empty;
    public int SortOrder { get; set; }
    public bool IsVisible { get; set; }
    public ICollection<Photo> Photos { get; set; } = new List<Photo>();
}