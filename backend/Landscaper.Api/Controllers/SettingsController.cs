using Landscaper.Api.Data;
using Landscaper.Api.Dtos;
using Landscaper.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Landscaper.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SettingsController : ControllerBase
{
    private readonly AppDbContext _context;

    public SettingsController(AppDbContext context) => _context = context;

    [HttpGet]
    public async Task<ActionResult<SiteSettingsDto>> GetSettings()
    {
        var s = await _context.SiteSettings.AsNoTracking()
            .SingleAsync(x => x.Id == SiteSettings.SingletonId);

        return Ok(new SiteSettingsDto(s.HeroHeadline, s.HeroText, s.HeroPhotoId, s.AboutText,
            s.Phone, s.Email, s.Hours, s.Street, s.City, s.State, s.Zip));
    }

    [Authorize]
    [HttpPut]
    public async Task<IActionResult> UpdateSettings(SiteSettingsDto request)
    {
        if (request.HeroPhotoId is int photoId &&
            !await _context.Photos.AnyAsync(p => p.Id == photoId))
        {
            return BadRequest("The chosen hero photo no longer exists.");
        }

        var settings = await _context.SiteSettings
            .SingleAsync(x => x.Id == SiteSettings.SingletonId);

        settings.HeroHeadline = request.HeroHeadline.Trim();
        settings.HeroText = Clean(request.HeroText);
        settings.HeroPhotoId = request.HeroPhotoId;
        settings.AboutText = Clean(request.AboutText);
        settings.Phone = request.Phone.Trim();
        settings.Email = Clean(request.Email);
        settings.Hours = Clean(request.Hours);
        settings.Street = Clean(request.Street);
        settings.City = Clean(request.City);
        settings.State = Clean(request.State);
        settings.Zip = Clean(request.Zip);

        await _context.SaveChangesAsync();
        return NoContent();
    }

    private static string Clean(string? value) => value?.Trim() ?? string.Empty;
}
