namespace Landscaper.Api.Dtos;

public record ContactSubmissionDto(int Id, string Name, string Email, string? Phone, string Message, string SourcePage, DateTimeOffset SubmittedAt);
/// <summary>
/// SubmittedAt is deliberately absent: the server stamps it, so a client
/// cannot backdate or forward-date an enquiry. TurnstileToken is the captcha
/// result the widget produces in the browser, verified server-side before
/// anything is stored.
/// </summary>
public record CreateContactSubmissionRequest(
    string Name,
    string Email,
    string Phone,
    string Message,
    string SourcePage,
    string TurnstileToken);