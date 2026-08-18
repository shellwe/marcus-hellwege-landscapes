using Landscaper.Api.Data;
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
    public async Task<ActionResult<IEnumerable<ContactSubmission>>> GetAllContactSubmissions()
    {
        var contactSubmissions = await _context.ContactSubmissions
            .OrderBy(c => c.Id)
            .ToListAsync();
        return Ok(contactSubmissions);
    }

    [Authorize]
    [HttpGet("{id:int}")]
    public async Task<ActionResult<ContactSubmission>> GetContactSubmission(int id)
    {
        var contactSubmission = await _context.ContactSubmissions.FindAsync(id);
        
        if (contactSubmission == null)
        {
            return NotFound();
        }
        return Ok(contactSubmission);
    }
    
    [HttpPost]
    public async Task<ActionResult<ContactSubmission>> CreateContactSubmission(ContactSubmission contactSubmission)
    {
        _context.ContactSubmissions.Add(contactSubmission);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetContactSubmission), new { contactSubmission.Id }, contactSubmission);
    }
    
    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<ActionResult<ContactSubmission>> DeleteContactSubmission(int id)
    {
        var contactSubmissionToDelete = await _context.ContactSubmissions.FindAsync(id);
        
        if (contactSubmissionToDelete == null)
            return NotFound();
        
        _context.ContactSubmissions.Remove(contactSubmissionToDelete);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
