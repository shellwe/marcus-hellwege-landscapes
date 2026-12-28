using Landscaper.Api.Data;
using Landscaper.Api.Dtos;
using Landscaper.Api.Models;
using Landscaper.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SixLabors.ImageSharp;

namespace Landscaper.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SettingsController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly R2StorageService _r2StorageService;
    private readonly ImageProcessingService _imageProcessingService;
    private readonly ILogger<SettingsController> _logger;

    public SettingsController(
        AppDbContext context,
        R2StorageService r2StorageService,
        ImageProcessingService imageProcessingService,
        ILogger<SettingsController> logger)
    {
        _context = context;
        _r2StorageService = r2StorageService;
        _imageProcessingService = imageProcessingService;
        _logger = logger;
    }

    [HttpGet]
    public async Task<ActionResult<SiteSettingsDto>> GetSettings()
    {
        var s = await _context.SiteSettings.AsNoTracking()
            .SingleAsync(x => x.Id == SiteSettings.SingletonId);

        return Ok(new SiteSettingsDto(s.HeroHeadline, s.HeroText, s.HeroPhotoId, s.AboutText,
            s.PortraitKey is null ? null : _r2StorageService.GetPublicUrl(s.PortraitKey),
            s.Phone, s.Email, s.Hours, s.Street, s.City, s.State, s.Zip));
    }

    [Authorize]
    [HttpPut]
    public async Task<IActionResult> UpdateSettings(UpdateSiteSettingsRequest request)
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

    [Authorize]
    [HttpPost("portrait")]
    public async Task<ActionResult<PortraitDto>> UploadPortrait(
        [FromForm] double x,
        [FromForm] double y,
        [FromForm] double width,
        [FromForm] double height,
        IFormFile file)
    {
        var crop = new CropArea(x, y, width, height);
        if (!crop.IsValid)
        {
            return BadRequest("The chosen area is outside the photo.");
        }

        byte[] bytes;
        try
        {
            using var stream = file.OpenReadStream();
            bytes = _imageProcessingService.ProcessPortrait(stream, crop);
        }
        catch (ImageFormatException)
        {
            return BadRequest("That file isn't an image format we can read.");
        }

        var settings = await _context.SiteSettings
            .SingleAsync(s => s.Id == SiteSettings.SingletonId);
        var oldKey = settings.PortraitKey;

        // A new name every time, so browsers can't keep showing the old photo.
        var newKey = $"portrait-{Guid.NewGuid():N}.webp";
        await _r2StorageService.UploadAsync(bytes, newKey);

        settings.PortraitKey = newKey;
        try
        {
            await _context.SaveChangesAsync();
        }
        catch
        {
            await TryDeleteAsync(newKey);
            throw;
        }

        if (oldKey is not null) await TryDeleteAsync(oldKey);
        return Ok(new PortraitDto(_r2StorageService.GetPublicUrl(newKey)));
    }

    /// <summary>Goes back to the photo built into the site.</summary>
    [Authorize]
    [HttpDelete("portrait")]
    public async Task<IActionResult> DeletePortrait()
    {
        var settings = await _context.SiteSettings
            .SingleAsync(s => s.Id == SiteSettings.SingletonId);
        var oldKey = settings.PortraitKey;
        if (oldKey is null) return NoContent();

        settings.PortraitKey = null;
        await _context.SaveChangesAsync();
        await TryDeleteAsync(oldKey);
        return NoContent();
    }

    /// <summary>
    /// Only for files the site no longer uses, where a failure costs a little
    /// storage and isn't worth telling the owner his change didn't work.
    /// </summary>
    private async Task TryDeleteAsync(string key)
    {
        try
        {
            await _r2StorageService.DeleteAsync(key);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Could not delete the unused portrait {Key} from R2.", key);
        }
    }

    private static string Clean(string? value) => value?.Trim() ?? string.Empty;
}
