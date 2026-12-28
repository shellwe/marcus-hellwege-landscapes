using Landscaper.Api.Data;
using Landscaper.Api.Dtos;
using Landscaper.Api.Models;
using Landscaper.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Landscaper.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ContactSubmissionsController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly TurnstileService _turnstileService;
    private readonly EmailQueue _emailQueue;
    private readonly IConfiguration _configuration;

    public ContactSubmissionsController(
        AppDbContext context,
        TurnstileService turnstileService,
        EmailQueue emailQueue,
        IConfiguration configuration)
    {
        _context = context;
        _turnstileService = turnstileService;
        _emailQueue = emailQueue;
        _configuration = configuration;
    }
    
    [Authorize]
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ContactSubmissionDto>>> GetAllContactSubmissions()
    {
        var contactSubmissions = await _context.ContactSubmissions
            // Id, not SubmittedAt: SQLite cannot ORDER BY a DateTimeOffset.
            // Ids are monotonic, so descending id is the same newest-first order.
            .OrderByDescending(s => s.Id)
            .Select(s => new ContactSubmissionDto(s.Id, s.Name, s.Email, s.Phone, s.Message, s.SourcePage, s.SubmittedAt))
            .ToListAsync();
        return Ok(contactSubmissions);
    }

    [Authorize]
    [HttpGet("{id:int}")]
    public async Task<ActionResult<ContactSubmissionDto>> GetContactSubmission(int id)
    {
        var contactSubmission = await _context.ContactSubmissions.FindAsync(id);
        
        if (contactSubmission == null)
        {
            return NotFound();
        }
        var contactSubmissionDto = new ContactSubmissionDto(contactSubmission.Id, contactSubmission.Name, contactSubmission.Email, contactSubmission.Phone, contactSubmission.Message, contactSubmission.SourcePage, contactSubmission.SubmittedAt);
        return Ok(contactSubmissionDto);
    }
    
    [HttpPost]
    public async Task<ActionResult<ContactSubmissionDto>> CreateContactSubmission(CreateContactSubmissionRequest request)
    {
        var isHuman = await _turnstileService.IsValidAsync(
            request.TurnstileToken,
            HttpContext.Connection.RemoteIpAddress?.ToString());

        if (!isHuman)
        {
            return BadRequest("Captcha verification failed. Please try again.");
        }

        // Cheap server-side validation. The form checks these too, but the
        // endpoint is public and nothing stops a direct POST.
        if (string.IsNullOrWhiteSpace(request.Name) ||
            string.IsNullOrWhiteSpace(request.Email) ||
            string.IsNullOrWhiteSpace(request.Phone) ||
            string.IsNullOrWhiteSpace(request.Message))
        {
            return BadRequest("Name, email, phone and message are all required.");
        }

        if (request.Name.Length > 200 || request.Email.Length > 200 || request.Phone.Length > 50 || request.Message.Length > 5000)
        {
            return BadRequest("One or more fields are too long.");
        }

        // Any format is fine, but Marcus has to be able to dial it.
        if (request.Phone.Count(char.IsAsciiDigit) < 10)
        {
            return BadRequest("Please include the area code in your phone number.");
        }

        var contactSubmission = new ContactSubmission
        {
            Name = request.Name,
            Email = request.Email,
            Phone = request.Phone.Trim(),
            Message = request.Message,
            SourcePage = string.IsNullOrWhiteSpace(request.SourcePage) ? "/" : request.SourcePage,
            SubmittedAt = DateTimeOffset.UtcNow
        };
        _context.ContactSubmissions.Add(contactSubmission);
        await _context.SaveChangesAsync();

        var notify = _configuration["Email:EnquiriesTo"];
        if (!string.IsNullOrWhiteSpace(notify))
        {
            // Reply-To is the visitor, so the owner can answer with one tap.
            _emailQueue.Enqueue(new EmailMessage(
                notify,
                $"New enquiry from {contactSubmission.Name}",
                $"Phone: {contactSubmission.Phone}\n\n{contactSubmission.Message}\n\n--\n{contactSubmission.Name}\n{contactSubmission.Email}\n" +
                $"Sent from the {contactSubmission.SourcePage} page",
                contactSubmission.Email));
        }

        var contactSubmissionDto = new ContactSubmissionDto(contactSubmission.Id, contactSubmission.Name, contactSubmission.Email, contactSubmission.Phone, contactSubmission.Message, contactSubmission.SourcePage, contactSubmission.SubmittedAt);

        return CreatedAtAction(nameof(GetContactSubmission), new { contactSubmissionDto.Id }, contactSubmissionDto);
    }
    
    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteContactSubmission(int id)
    {
        var contactSubmissionToDelete = await _context.ContactSubmissions.FindAsync(id);
        
        if (contactSubmissionToDelete == null)
            return NotFound();
        
        _context.ContactSubmissions.Remove(contactSubmissionToDelete);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
