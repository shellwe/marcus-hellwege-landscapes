using System.Text.Json.Serialization;

namespace Landscaper.Api.Services;

/// <summary>
/// Verifies Cloudflare Turnstile tokens server-side.
///
/// The widget in the browser only produces a token; it proves nothing until
/// the server exchanges it with Cloudflare. Skipping this step would leave the
/// form exactly as open to bots as it was without a captcha, since anyone can
/// POST straight to the endpoint.
/// </summary>
public class TurnstileService
{
    private const string VerifyUrl =
        "https://challenges.cloudflare.com/turnstile/v0/siteverify";

    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;
    private readonly ILogger<TurnstileService> _logger;

    public TurnstileService(
        HttpClient httpClient,
        IConfiguration configuration,
        ILogger<TurnstileService> logger)
    {
        _httpClient = httpClient;
        _configuration = configuration;
        _logger = logger;
    }

    private sealed record VerifyResponse(
        [property: JsonPropertyName("success")] bool Success,
        [property: JsonPropertyName("error-codes")] string[]? ErrorCodes);

    public async Task<bool> IsValidAsync(string? token, string? remoteIp, CancellationToken ct = default)
    {
        var secret = _configuration["Turnstile:SecretKey"];

        if (string.IsNullOrWhiteSpace(secret))
        {
            // Fail closed. A missing secret is a deployment mistake, and
            // treating it as "allow" would silently disable the captcha in
            // exactly the environment where it matters.
            _logger.LogError("Turnstile:SecretKey is not configured; rejecting submission.");
            return false;
        }

        if (string.IsNullOrWhiteSpace(token))
        {
            return false;
        }

        var form = new Dictionary<string, string>
        {
            ["secret"] = secret,
            ["response"] = token,
        };

        // Optional, but it lets Cloudflare factor the client's address into
        // its scoring.
        if (!string.IsNullOrWhiteSpace(remoteIp))
        {
            form["remoteip"] = remoteIp;
        }

        try
        {
            using var response = await _httpClient.PostAsync(
                VerifyUrl, new FormUrlEncodedContent(form), ct);

            var result = await response.Content
                .ReadFromJsonAsync<VerifyResponse>(cancellationToken: ct);

            if (result is null || !result.Success)
            {
                _logger.LogWarning(
                    "Turnstile rejected a submission: {Errors}",
                    result?.ErrorCodes is null ? "no detail" : string.Join(", ", result.ErrorCodes));
                return false;
            }

            return true;
        }
        catch (Exception ex)
        {
            // Cloudflare being unreachable shouldn't hand bots a free pass,
            // but it also shouldn't silently swallow real enquiries without a
            // trace -- hence the error log alongside the rejection.
            _logger.LogError(ex, "Turnstile verification call failed.");
            return false;
        }
    }
}
