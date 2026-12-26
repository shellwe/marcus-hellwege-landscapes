using System.Threading.Channels;
using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace Landscaper.Api.Services;

public record EmailMessage(string To, string Subject, string Body, string? ReplyTo = null);

/// <summary>
/// Outgoing mail waits here so nobody waits on it: a visitor's enquiry is saved
/// and answered immediately, whatever state the mail server is in.
/// </summary>
public class EmailQueue
{
    private readonly Channel<EmailMessage> _channel = Channel.CreateBounded<EmailMessage>(
        new BoundedChannelOptions(200) { FullMode = BoundedChannelFullMode.DropOldest });

    public void Enqueue(EmailMessage message) => _channel.Writer.TryWrite(message);

    public IAsyncEnumerable<EmailMessage> ReadAllAsync(CancellationToken ct) =>
        _channel.Reader.ReadAllAsync(ct);
}

/// <summary>
/// Sends queued mail over SMTP. If a message can't be sent it is logged and
/// dropped; enquiries are always in the database, so nothing is truly lost.
/// </summary>
public class EmailSender : BackgroundService
{
    private const int MaxAttempts = 3;

    private readonly EmailQueue _queue;
    private readonly IConfiguration _configuration;
    private readonly ILogger<EmailSender> _logger;

    public EmailSender(EmailQueue queue, IConfiguration configuration, ILogger<EmailSender> logger)
    {
        _queue = queue;
        _configuration = configuration;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        await foreach (var message in _queue.ReadAllAsync(ct))
        {
            for (var attempt = 1; attempt <= MaxAttempts; attempt++)
            {
                try
                {
                    await SendAsync(message, ct);
                    break;
                }
                catch (Exception ex) when (ex is not OperationCanceledException || !ct.IsCancellationRequested)
                {
                    _logger.LogError(ex, "Sending \"{Subject}\" failed (attempt {Attempt} of {Max}).",
                        message.Subject, attempt, MaxAttempts);
                    if (attempt < MaxAttempts)
                    {
                        await Task.Delay(TimeSpan.FromSeconds(20 * attempt), ct);
                    }
                }
            }
        }
    }

    private async Task SendAsync(EmailMessage message, CancellationToken ct)
    {
        var from = _configuration["Email:From"];
        if (string.IsNullOrWhiteSpace(from))
        {
            _logger.LogWarning("Email:From is not configured; not sending \"{Subject}\".", message.Subject);
            return;
        }

        var mime = new MimeMessage();
        mime.From.Add(new MailboxAddress("Marcus Hellwege Landscapes website", from));
        mime.To.Add(MailboxAddress.Parse(message.To));
        // Typed by a visitor, so it may not parse. That must not stop the email.
        if (MailboxAddress.TryParse(message.ReplyTo, out var replyTo))
        {
            mime.ReplyTo.Add(replyTo);
        }
        mime.Subject = message.Subject.ReplaceLineEndings(" ");
        mime.Body = new TextPart("plain") { Text = message.Body };

        using var client = new SmtpClient { Timeout = 30_000 };
        // Email:RequireTls is only ever turned off to test against a local server.
        var security = _configuration.GetValue("Email:RequireTls", true)
            ? SecureSocketOptions.StartTls
            : SecureSocketOptions.None;
        await client.ConnectAsync(
            _configuration["Email:SmtpHost"] ?? "smtp.gmail.com",
            _configuration.GetValue("Email:SmtpPort", 587), security, ct);

        var password = _configuration["Email:Password"];
        if (!string.IsNullOrEmpty(password))
        {
            await client.AuthenticateAsync(_configuration["Email:Username"] ?? from, password, ct);
        }

        await client.SendAsync(new SendRequest(mime), ct);
        await client.DisconnectAsync(true, ct);
    }
}
