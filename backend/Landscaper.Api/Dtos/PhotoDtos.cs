namespace Landscaper.Api.Dtos;

public record PhotoDto(int Id, int CategoryId, string StorageBaseName, string ThumbnailUrl, string FullUrl, string AltText, int SortOrder, bool IsFeatured, DateTimeOffset UploadedAt);
public record CreatePhotoRequest(int CategoryId, string StorageBaseName, string ThumbnailUrl, string FullUrl, string AltText, int SortOrder, bool IsFeatured);
public record UpdatePhotoRequest(string AltText);
