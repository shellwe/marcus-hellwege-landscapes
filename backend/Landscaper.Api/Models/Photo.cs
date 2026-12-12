namespace Landscaper.Api.Models;

public class Photo
{
    public int Id { get; set; }
    public int CategoryId { get; set; }
    public required string StorageBaseName { get; set; }
    public required string ThumbnailUrl { get; set; }
    public required string FullUrl { get; set; }
    public required string AltText { get; set; }
    public string? Caption { get; set; }
    public int SortOrder { get; set; }
    public int SequenceNumber { get; set; }
    public bool IsFeatured { get; set; }
    public required DateTimeOffset UploadedAt { get; set; }
}