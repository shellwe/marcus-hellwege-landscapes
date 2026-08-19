namespace Landscaper.Api.Dtos;

public record ContactSubmissionDto(int Id, string Name, string Email, string Message, string SourcePage, DateTimeOffset SubmittedAt);
public record CreateContactSubmissionRequest(string Name, string Email, string Message, string SourcePage, DateTimeOffset SubmittedAt);