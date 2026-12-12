namespace Landscaper.Api.Dtos;

public record PhotoDto(int Id, int CategoryId, string StorageBaseName, string ThumbnailUrl, string FullUrl, string AltText, string? Caption, int SortOrder, int SequenceNumber, bool IsFeatured, DateTimeOffset UploadedAt);
public record UpdatePhotoRequest(string AltText, string? Caption, int SortOrder, bool IsFeatured);