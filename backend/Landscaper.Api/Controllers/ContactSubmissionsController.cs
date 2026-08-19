using Landscaper.Api.Data;
using Landscaper.Api.Dtos;
using Landscaper.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Landscaper.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ContactSubmissionsController : ControllerBase
{
    private readonly AppDbContext _context;

    public ContactSubmissionsController(AppDbContext context)
    {
        _context = context;
    }
    
    [Authorize]
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ContactSubmissionDto>>> GetAllContactSubmissions()
    {
        var contactSubmissions = await _context.ContactSubmissions
            .Select(s => new ContactSubmissionDto(s.Id, s.Name, s.Email, s.Message, s.SourcePage, s.SubmittedAt))
            .OrderBy(s => s.Id)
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
        var contactSubmissionDto = new ContactSubmissionDto(contactSubmission.Id, contactSubmission.Name, contactSubmission.Email, contactSubmission.Message, contactSubmission.SourcePage, contactSubmission.SubmittedAt);
        return Ok(contactSubmissionDto);
    }
    
    [HttpPost]
    public async Task<ActionResult<ContactSubmissionDto>> CreateContactSubmission(CreateContactSubmissionRequest request)
    {
        var contactSubmission = new ContactSubmission
        {
            Name = request.Name,
            Email = request.Email,
            Message = request.Message,
            SourcePage = request.SourcePage,
            SubmittedAt = DateTimeOffset.UtcNow
        };
        _context.ContactSubmissions.Add(contactSubmission);
        await _context.SaveChangesAsync();

        var contactSubmissionDto = new ContactSubmissionDto(contactSubmission.Id, contactSubmission.Name, contactSubmission.Email, contactSubmission.Message, contactSubmission.SourcePage, contactSubmission.SubmittedAt);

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
