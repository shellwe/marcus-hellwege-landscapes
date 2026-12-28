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
public class PhotosController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly R2StorageService _r2StorageService;
    private readonly ImageProcessingService _imageProcessingService;

    public PhotosController(AppDbContext context, R2StorageService r2StorageService, ImageProcessingService imageProcessingService)
    {
        _context = context;
        _r2StorageService = r2StorageService;
        _imageProcessingService = imageProcessingService;
    }
    
    [HttpGet]
    public async Task<ActionResult<IEnumerable<PhotoDto>>> GetAllPhotos()
    {
        var photos = await _context.Photos
            // SortOrder restarts in each category, so ties are normal here;
            // Id keeps the order stable between requests.
            .OrderBy(p => p.SortOrder).ThenBy(p => p.Id)
            .Select(p => new PhotoDto(p.Id, p.CategoryId, p.StorageBaseName, p.ThumbnailUrl, p.FullUrl, p.AltText, p.Caption, p.SortOrder, p.SequenceNumber, p.IsFeatured, p.UploadedAt))
            .ToListAsync();
        return Ok(photos);
    }

    [HttpGet("category/{categoryId:int}")]
    public async Task<ActionResult<IEnumerable<PhotoDto>>> GetAllPhotosByCategory(int categoryId)
    {
        var photos = await _context.Photos
            .OrderBy(p => p.SortOrder).ThenBy(p => p.Id)
            .Where(p => p.CategoryId == categoryId)
            .Select(p => new PhotoDto(p.Id, p.CategoryId, p.StorageBaseName, p.ThumbnailUrl, p.FullUrl, p.AltText, p.Caption, p.SortOrder, p.SequenceNumber, p.IsFeatured, p.UploadedAt))
            .ToListAsync();
        return Ok(photos);
    }
    
    [HttpGet("{id:int}")]
    public async Task<ActionResult<PhotoDto>> GetPhoto(int id)
    {
        var photo = await _context.Photos.FindAsync(id);
        
        if (photo == null)
        {
            return NotFound();
        }

        var photoDto = new PhotoDto(photo.Id, photo.CategoryId, photo.StorageBaseName, photo.ThumbnailUrl,
            photo.FullUrl, photo.AltText, photo.Caption, photo.SortOrder, photo.SequenceNumber, photo.IsFeatured, photo.UploadedAt);
        return Ok(photoDto);
    }
    
    [Authorize]
    [HttpPost]
    public async Task<ActionResult<PhotoDto>> CreatePhoto(
        [FromForm] int categoryId,
        [FromForm] string? altText,
        [FromForm] string? caption,
        [FromForm] int sortOrder,
        [FromForm] bool isFeatured,
        [FromForm] IFormFile file,
        CancellationToken ct,
        [FromForm] bool enhance = false)
    {
        var category = await _context.Categories.FindAsync(categoryId);
        if (category == null)
        {
            return NotFound();
        }

        ProcessedImages processed;
        try
        {
            using var stream = file.OpenReadStream();
            processed = await _imageProcessingService.ProcessPhotoAsync(stream, enhance, ct);
        }
        catch (ImageFormatException)
        {
            return BadRequest("That file isn't an image format we can read.");
        }

        // After the processing, which can take a minute: another upload may have
        // taken a number in the meantime.
        var maxSequence = await _context.Photos
            .Where(p => p.CategoryId == categoryId)
            .MaxAsync(p => (int?)p.SequenceNumber) ?? 0;
        var nextSequence = maxSequence + 1;

        // The random suffix makes the key unique for good. Slug + sequence alone
        // isn't: renaming a category frees its slug for a new one to reuse, and
        // deleting the newest photo frees its number, and either would overwrite
        // or collide with the cached copy of an existing file.
        var suffix = Guid.NewGuid().ToString("N")[..8];
        var baseName = $"{category.Slug}-{nextSequence:000}-{suffix}";
        var fullKey = $"{baseName}-full.webp";
        var thumbKey = $"{baseName}-thumb.webp";

        await _r2StorageService.UploadAsync(processed.FullBytes, fullKey);
        await _r2StorageService.UploadAsync(processed.ThumbnailBytes, thumbKey);        
        
        var photo = new Photo
        {
            CategoryId = categoryId,
            StorageBaseName = baseName,
            SequenceNumber = nextSequence,
            ThumbnailUrl = _r2StorageService.GetPublicUrl(thumbKey),
            FullUrl = _r2StorageService.GetPublicUrl(fullKey),
            AltText = altText ?? string.Empty,
            Caption = caption,
            SortOrder = sortOrder,
            IsFeatured = isFeatured,
            UploadedAt = DateTimeOffset.UtcNow
        };
        
        _context.Photos.Add(photo);
        await _context.SaveChangesAsync();

        var photoDto = new PhotoDto(photo.Id, photo.CategoryId, photo.StorageBaseName, photo.ThumbnailUrl, photo.FullUrl, photo.AltText, photo.Caption, photo.SortOrder, photo.SequenceNumber, photo.IsFeatured, photo.UploadedAt);

        return CreatedAtAction(nameof(GetPhoto), new { photo.Id }, photoDto);
    }
    
    /// <summary>
    /// Applies a whole new ordering in one transaction. Send every row in the
    /// collection, not just the ones that moved - the client already knows the
    /// final order, and sending all of it makes the result independent of
    /// whatever the server currently holds.
    /// </summary>
    [Authorize]
    [HttpPut("reorder")]
    public async Task<IActionResult> ReorderPhotos(List<ReorderItem> items)
    {
        if (items.Count == 0)
        {
            return BadRequest("No items supplied.");
        }

        var ids = items.Select(i => i.Id).ToList();
        if (ids.Distinct().Count() != ids.Count)
        {
            return BadRequest("The same id appeared more than once.");
        }

        var rows = await _context.Photos
            .Where(r => ids.Contains(r.Id))
            .ToListAsync();

        // Fail the whole batch rather than reordering a subset: a partial
        // apply would leave the collection in an order the client never asked
        // for and cannot predict.
        if (rows.Count != ids.Count)
        {
            return NotFound("One or more photos no longer exist.");
        }

        var newOrder = items.ToDictionary(i => i.Id, i => i.SortOrder);
        foreach (var row in rows)
        {
            row.SortOrder = newOrder[row.Id];
        }

        await _context.SaveChangesAsync();
        return NoContent();
    }

    [Authorize]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdatePhoto(int id, UpdatePhotoRequest request)
    {
        var photoToUpdate = await _context.Photos.FindAsync(id);
        if (photoToUpdate == null)
            return NotFound();

        photoToUpdate.AltText = request.AltText;
        photoToUpdate.Caption = request.Caption;
        photoToUpdate.SortOrder = request.SortOrder;
        photoToUpdate.IsFeatured = request.IsFeatured;

        await _context.SaveChangesAsync();
        return NoContent();
    }

    [Authorize]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeletePhoto(int id)
    {
        var photoToDelete = await _context.Photos.FindAsync(id);
        
        if (photoToDelete == null)
            return NotFound();
        var fullKey = $"{photoToDelete.StorageBaseName}-full.webp";
        var thumbKey = $"{photoToDelete.StorageBaseName}-thumb.webp";

        await _r2StorageService.DeleteAsync(fullKey);
        await _r2StorageService.DeleteAsync(thumbKey);
        
        _context.Photos.Remove(photoToDelete);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
