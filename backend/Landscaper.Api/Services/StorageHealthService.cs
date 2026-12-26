using Landscaper.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace Landscaper.Api.Services;

/// <summary>
/// Checks once a day that photos can be loaded and emails the developer when
/// that changes: once when it breaks, weekly while it stays broken, and once
/// when it recovers. Also sends a short "still working" note on the 1st of each
/// month, so an expired mail password can't silence the alerts unnoticed.
/// </summary>
public class StorageHealthService : BackgroundService
{
    private const int Attempts = 3;
    private static readonly TimeSpan ReminderInterval = TimeSpan.FromDays(7);

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly EmailQueue _emailQueue;
    private readonly IConfiguration _configuration;
    private readonly ILogger<StorageHealthService> _logger;

    private DateTimeOffset? _downSince;
    private DateTimeOffset _lastAlert;

    public StorageHealthService(
        IServiceScopeFactory scopeFactory,
        IHttpClientFactory httpClientFactory,
        EmailQueue emailQueue,
        IConfiguration configuration,
        ILogger<StorageHealthService> logger)
    {
        _scopeFactory = scopeFactory;
        _httpClientFactory = httpClientFactory;
        _emailQueue = emailQueue;
        _configuration = configuration;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        var interval = _configuration.GetValue("Alerts:CheckInterval", TimeSpan.FromDays(1));

        // Let the app finish starting before the first check.
        await Task.Delay(TimeSpan.FromSeconds(10), ct);

        using var timer = new PeriodicTimer(interval);
        do
        {
            try
            {
                await RunOnceAsync(ct);
            }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                // An exception escaping here would stop the whole API.
                _logger.LogError(ex, "The storage health check itself failed.");
            }
        }
        while (await timer.WaitForNextTickAsync(ct));
    }

    private async Task RunOnceAsync(CancellationToken ct)
    {
        var problem = await FindProblemWithRetriesAsync(ct);
        var now = DateTimeOffset.UtcNow;

        if (problem is not null)
        {
            _logger.LogError("Photo storage check failed: {Problem}", problem);
            var isNew = _downSince is null;
            _downSince ??= now;
            if (isNew || now - _lastAlert >= ReminderInterval)
            {
                _lastAlert = now;
                Alert(isNew ? "Photos are not loading" : "Photos are still not loading",
                    $"The daily photo storage check is failing.\n\n{problem}\n\n" +
                    $"First noticed: {_downSince:yyyy-MM-dd HH:mm} UTC.\n\n" +
                    "Until this is fixed, visitors see the fallback home page and the galleries are hidden. " +
                    "You will get a weekly reminder while it lasts.");
            }
            return;
        }

        _logger.LogInformation("Photo storage check passed.");
        if (_downSince is not null)
        {
            Alert("Photos are loading again",
                $"Photo storage has recovered. It was first noticed down at {_downSince:yyyy-MM-dd HH:mm} UTC.");
            _downSince = null;
        }
        else if (now.Day == 1)
        {
            Alert("Monthly check: everything is working",
                "Photo storage is fine. This note is sent once a month to prove that alerts can still reach you.");
        }
    }

    private async Task<string?> FindProblemWithRetriesAsync(CancellationToken ct)
    {
        var retryDelay = _configuration.GetValue("Alerts:RetryDelay", TimeSpan.FromMinutes(5));
        for (var attempt = 1; ; attempt++)
        {
            var problem = await FindProblemAsync(ct);
            if (problem is null || attempt == Attempts) return problem;
            await Task.Delay(retryDelay, ct);
        }
    }

    /// <summary>
    /// Returns null when healthy. Requests real photos at their public address,
    /// because that is what visitors use; the storage account can be fine while
    /// the address in front of it is broken.
    /// </summary>
    private async Task<string?> FindProblemAsync(CancellationToken ct)
    {
        using var scope = _scopeFactory.CreateScope();
        var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var urls = await context.Photos
            .OrderByDescending(p => p.Id)
            .Select(p => p.ThumbnailUrl)
            .Take(3)
            .ToListAsync(ct);

        if (urls.Count == 0) return null;

        var client = _httpClientFactory.CreateClient();
        client.Timeout = TimeSpan.FromSeconds(20);

        var failures = new List<string>();
        foreach (var url in urls)
        {
            try
            {
                using var response = await client.GetAsync(url, HttpCompletionOption.ResponseHeadersRead, ct);
                // One reachable photo means storage is up. A single missing file
                // is not an outage.
                if (response.IsSuccessStatusCode) return null;
                failures.Add($"{url} returned {(int)response.StatusCode}");
            }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                failures.Add($"{url} failed: {ex.Message}");
            }
        }

        return string.Join("\n", failures);
    }

    private void Alert(string subject, string body)
    {
        var to = _configuration["Alerts:Email"];
        if (string.IsNullOrWhiteSpace(to))
        {
            _logger.LogWarning("Alerts:Email is not configured; not sending \"{Subject}\".", subject);
            return;
        }
        _emailQueue.Enqueue(new EmailMessage(to, subject, body));
    }
}
