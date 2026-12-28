namespace Landscaper.Api.Models;

public class ContactSubmission
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public required string Email { get; set; }
    /// <summary>Null only for messages sent before the form asked for it.</summary>
    public string? Phone { get; set; }
    public required string Message { get; set; }
    public required string SourcePage { get; set; }
    public required DateTimeOffset SubmittedAt { get; set; }

}